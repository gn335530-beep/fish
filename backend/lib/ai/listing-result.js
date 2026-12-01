/* listing 結果：套用模型草稿變更、後端代碼回覆契約與回覆文字。 */

const { validateDraftChanges, validateCorrections, guardRejected } =
  require("./listing-validate");
const draftHelpers = require("./listing-draft");
const flow = require("./listing-flow");
const species = require("./listing-species");
const condition = require("./listing-condition");
const codeReply = require("./listing-code-reply");

function appendHistory(existing, corrections) {
  const base = Array.isArray(existing) ? existing.slice() : [];
  const now = new Date().toISOString();
  corrections.forEach(function (correction) {
    base.push({
      field: correction.field,
      original: correction.original,
      corrected: correction.corrected,
      time: now
    });
  });
  return base;
}

function mergeProtectedNames(existing, added) {
  const merged = Array.isArray(existing) ? existing.slice() : [];
  (added || []).forEach(function (name) {
    if (typeof name === "string" && name && merged.indexOf(name) === -1) merged.push(name);
  });
  return merged;
}

/* 套用魚種或處理方式修正；不合法就丟棄整輪，避免訊息說改了、草稿沒改。 */
async function applyCorrections(changes, corrections, draft, userText, protectedNames, timeoutMs) {
  const applied = Object.assign({}, changes);
  let speciesCorrection = null;
  let conditionCorrection = null;
  corrections.forEach(function (correction) {
    if (correction.field === "fish_species") speciesCorrection = correction;
    if (correction.field === "condition") conditionCorrection = correction;
  });

  if (speciesCorrection) {
    const promoted = await species.validateCorrection(speciesCorrection, draft, protectedNames, timeoutMs);
    applied.fish_species = promoted.fish_species;
    applied.species_code = promoted.species_code;
  }
  if (conditionCorrection) {
    applied.condition = condition.validateCorrection(conditionCorrection, draft, userText);
  }

  /* 非修正的新魚種：只有唯一候選才帶入官方代碼。 */
  if (applied.fish_species && !speciesCorrection) {
    const found = await species.lookup(applied.fish_species, timeoutMs);
    const code = species.singleCode(found);
    if (code != null) applied.species_code = code;
  }
  return applied;
}

/* 處理方式變更驗證：套用待同意縮短版時必須是釣客同意的說法。 */
function validateConditionChange(applied, ctx, userText) {
  if (!Object.prototype.hasOwnProperty.call(applied, "condition")) return;
  const value = applied.condition;
  if (value === ctx.condition_proposal) {
    if (!condition.isAgreement(userText)) throw guardRejected("套用縮短版前必須取得釣客明確同意");
    return;
  }
  if (!condition.validCondition(value)) throw guardRejected("處理方式超過 10 字或只有數字／單位");
}

function priorAskCount(ctx) {
  const value = ctx && ctx.condition_ask_count;
  return Number.isInteger(value) && value > 0 ? value : 0;
}

const EDIT_HINT = "想修改直接告訴我。";

/* 草稿卡出現時，助手文字一定要有「想修改直接告訴我」；卡片本身不加。 */
function withEditHint(replyText) {
  const text = String(replyText || "").trim();
  if (text.indexOf("想修改直接告訴我") !== -1) return text;
  return text ? text + "\n" + EDIT_HINT : EDIT_HINT;
}

/* 代碼回覆優先於模型變更：有效代碼保留原魚名；無效代碼清空本輪變更。 */
function applyCodeReply(applied, reply, draft, code) {
  if (!code) return { applied: applied, reply: reply };
  if (code.invalid) {
    return { applied: {}, reply: code.invalid.message, invalid: true };
  }
  const next = Object.assign({}, applied);
  delete next.fish_species;
  next.species_code = code.selected.species_code;
  if (!String((draft && draft.fish_species) || "").trim()) {
    next.fish_species = code.selected.fish_species;
  }
  return { applied: next, reply: reply };
}

async function buildResult(parsed, ctx, userText, config) {
  const draft = ctx.draft || {};
  const protectedNames = mergeProtectedNames(ctx.protected_names, parsed.protected_names);
  const changes = validateDraftChanges(parsed.draft_changes, userText);
  const code = await codeReply.resolve(userText, draft, config.timeoutMs);
  const corrections = validateCorrections(parsed.corrections).filter(function (item) {
    return !(code && item.field === "fish_species");
  });
  const rawApplied = await applyCorrections(changes, corrections, draft, userText, protectedNames, config.timeoutMs);
  const reply = applyCodeReply(rawApplied, parsed.reply_text, draft, code);
  const applied = reply.applied;
  validateConditionChange(applied, ctx, userText);

  const conditionWritten = Object.prototype.hasOwnProperty.call(applied, "condition");
  let askCount = priorAskCount(ctx);
  if (parsed.condition_ask === true) askCount += 1;
  if (conditionWritten) askCount = 0;

  /* 提議縮短版只在回問兩次後接受；未達兩次就丟棄，下一步仍由階段決定。 */
  let proposal = null;
  if (parsed.condition_proposal != null) {
    if (!condition.validCondition(parsed.condition_proposal)) throw guardRejected("condition_proposal 必須是合法的 10 字內版本");
    if (askCount >= 2) proposal = parsed.condition_proposal;
  } else if (!conditionWritten) {
    proposal = ctx.condition_proposal || null;
  }

  const effective = draftHelpers.effectiveDraft(draft, applied);
  /* 魚種真的改變時舊行情失效，同一輪就要先補新行情卡。 */
  const speciesChanged = Object.prototype.hasOwnProperty.call(applied, "fish_species") &&
    String(applied.fish_species) !== String(draft.fish_species || "");
  const stage = flow.stageOf(effective, ctx.market_quoted === true && !speciesChanged);
  const nextAction = reply.invalid ? "ask" : flow.nextAction(stage);
  const replyText = reply.invalid
    ? reply.reply
    : flow.composeReply(stage, reply.reply, effective);
  const finalText = nextAction === "show_draft_card" ? withEditHint(replyText) : replyText;

  return {
    handled: true,
    intent: "SELL",
    slots: {},
    listing: {
      reply_text: finalText || null,
      corrections: corrections,
      draft_changes: applied,
      correction_history: appendHistory(ctx.correction_history, corrections),
      protected_names: protectedNames,
      condition_proposal: proposal,
      condition_ask_count: askCount,
      next_action: nextAction
    },
    reply_text: null,
    sources: [],
    tool_results: {},
    error_code: null,
    retryable: false
  };
}

module.exports = {
  buildResult: buildResult
};
