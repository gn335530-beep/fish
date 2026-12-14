/* listing 模式：模型驅動的上架草稿變更與回覆契約。
   只回草稿變更與下一個動作，不寫資料庫、不發布商品；驗證與防護由 listing-result 把關。 */

const toolLoop = require("./tool-loop");
const tools = require("./tools");
const { mapError, failure } = require("./result");
const { historyFor, contextSummary } = require("./history");
const { logReply } = require("./log");
const { remainingMs } = require("../deadline");
const { LISTING_PROMPT } = require("./listing-prompt");
const { parseListingOutput } = require("./listing-validate");
const draftHelpers = require("./listing-draft");
const flow = require("./listing-flow");
const species = require("./listing-species");
const { buildResult } = require("./listing-result");
const { audit, issueFromError, feedback } = require("./listing-audit");
const { llmError } = require("./error");

function isListingContext(context) {
  return !!context && context.mode === "listing" && !!context.draft;
}

function logListing(baseLog, started, errorCode, report, extra) {
  logReply(Object.assign({}, baseLog, {
    intent: "SELL",
    tokens: report.usage,
    duration_ms: Date.now() - started,
    error_code: errorCode,
    tools: report.toolRuns,
    extra: extra
  }));
}

/* 模型上下文附上目前草稿魚種的精確候選，讓模型不用猜。 */
async function buildInput(options, config, deadline) {
  const context = contextSummary(options.context);
  const draft = options.context.draft || {};
  const marketQuoted = options.context.market_quoted === true;
  context.missing_fields = draftHelpers.missingFields(draft);
  context.market_quoted = marketQuoted;
  context.stage = flow.stageOf(draft, marketQuoted);
  if (draft.fish_species) {
    const budget = Math.min(remainingMs(deadline), 3000);
    const found = await species.lookup(draft.fish_species, budget);
    context.species_lookup = {
      name: draft.fish_species,
      available: found.available,
      candidates: found.candidates
    };
  }
  return {
    model: config.model,
    timeoutMs: remainingMs(deadline),
    system: LISTING_PROMPT,
    context: context,
    messages: await historyFor(options.conversation.id, options.message)
  };
}

/* 回覆與草稿矛盾時，把「事實＋行動」回饋給模型重問；剩餘時間不足就跳過重問。 */
const MIN_RETRY_MS = 1500;

async function reply(options, config, baseLog, started) {
  const report = { toolRuns: [], usage: { input: 0, output: 0, total: 0 } };
  const deadline = started + config.timeoutMs;
  let repairAttempts = 0;
  let repairReason = null;

  try {
    const input = await buildInput(options, config, deadline);
    for (let attempt = 1; attempt <= 2; attempt++) {
      const loop = await toolLoop.run(input, {
        timeoutMs: remainingMs(deadline),
        searchTimeoutMs: remainingMs(deadline),
        toolDefs: tools.listingDefinitions(),
        toolCtx: { timeoutMs: remainingMs(deadline) }
      }, report);
      const parsed = parseListingOutput(loop.raw.text);

      let result = null;
      let issues = [];
      try {
        result = await buildResult(parsed, options.context, options.message.text, config);
        issues = audit(result.listing, options.context, options.message.text);
      } catch (error) {
        if (error && error.code === "LLM_GUARD_REJECTED") {
          issues = issueFromError(error);
        } else {
          throw error;
        }
      }

      if (!issues.length) {
        logListing(baseLog, started, null, report, {
          model_action: parsed.next_action || null,
          repair_attempts: repairAttempts,
          repair_reason: repairReason
        });
        return result;
      }

      repairReason = repairReason || (issues[0] && issues[0].fact) || null;
      if (attempt === 2) break;
      if (remainingMs(deadline) < MIN_RETRY_MS) break;

      input.system += feedback(issues);
      repairAttempts += 1;
    }

    throw llmError("LLM_GUARD_REJECTED", { message: repairReason || "回覆與草稿不一致" });
  } catch (error) {
    const mapped = mapError(error);
    logListing(baseLog, started, mapped.code, report, {
      repair_attempts: repairAttempts,
      repair_reason: mapped.code === "LLM_GUARD_REJECTED" ? repairReason : null
    });
    return failure(mapped.code, mapped.retryable);
  }
}

module.exports = {
  isListingContext: isListingContext,
  reply: reply
};
