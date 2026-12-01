/* 模型驅動的上架回覆：套用草稿變更、記錄修正歷史、行情卡順序與基本模式。 */

import { mergeDraft, draftReady } from "./draft.js";
import { withDraft } from "./listing.js";
import { handleText } from "./service.js";
import { quoteForDraft } from "./listing-market.js";
import { DRAFT_CONFIRM } from "./prompts.js";

export const BASIC_MODE_NOTICE = "AI 暫時無法協助，已切換基本模式；你仍可完成上架。";

/* 這些錯誤碼表示模型不可用，要切換基本模式；驗證失敗（LLM_GUARD_REJECTED）
   與旗標關閉（LLM_DISABLED）不在此列，維持規則模式。 */
const BASIC_MODE_ERRORS = [
  "LLM_TIMEOUT", "LLM_RATE_LIMITED", "LLM_NOT_CONFIGURED",
  "LLM_UPSTREAM_ERROR", "LLM_INVALID_OUTPUT"
];

export function isBasicModeError(llm) {
  return !!(llm && llm.handled !== true && BASIC_MODE_ERRORS.indexOf(llm.error_code) !== -1);
}

/* 模型失敗時：寫入 basic_mode、顯示一次提示，其餘照規則引擎。 */
export async function enterBasicMode(ctx, userText, user) {
  const result = await handleText(Object.assign({}, ctx, { basic_mode: true }), userText, user);
  return {
    context: Object.assign({}, result.context, { basic_mode: true }),
    replies: [{ text: BASIC_MODE_NOTICE }].concat(result.replies || [])
  };
}

/* 套用模型回傳的草稿變更與修正紀錄；卡片顯示時機已由後端驗證。 */
export async function applyListingReply(ctx, listing, user) {
  const changes = listing.draft_changes || {};
  const draft = mergeDraft(ctx.draft, changes);
  let next = withDraft(ctx, draft, extraContext(ctx, listing, changes));
  const replies = [];

  /* 行情階段：卡片或「暫無行情」先出現，模型文字（價格問題）排在後面。 */
  if (listing.next_action === "show_market_card" && !next.market_quoted) {
    const quote = await quoteForDraft(draft, user);
    if (quote.ambiguous) {
      return {
        context: Object.assign({}, next, { market_quoted: false }),
        replies: [{
          text: "搜尋到多種" + (draft.fish_species || "") + "，請先告訴我是哪一種。"
        }]
      };
    }
    if (quote.card) replies.push({ card: quote.card });
    else if (quote.text && !String(listing.reply_text || "").includes("暫無行情")) {
      replies.push({ text: quote.text });
    }
    addReplyText(replies, listing.reply_text);
    next = Object.assign({}, next, { market_quoted: true });
    if (draftReady(draft)) addDraftConfirm(replies, draft);
    return { context: next, replies: replies };
  }

  addReplyText(replies, listing.reply_text);
  if (listing.next_action === "show_draft_card") addDraftCard(replies, draft);
  return { context: next, replies: replies };
}

function addReplyText(replies, text) {
  if (text) replies.push({ text: text });
}

function extraContext(ctx, listing, changes) {
  const extra = {
    correction_history: listing.correction_history || [],
    protected_names: listing.protected_names || [],
    condition_proposal: listing.condition_proposal || null,
    condition_ask_count: Number.isInteger(listing.condition_ask_count) ? listing.condition_ask_count : 0
  };
  /* 魚種真的換了才讓舊行情失效；只重述同一個魚種不重設。 */
  if (Object.prototype.hasOwnProperty.call(changes, "fish_species") &&
    String(changes.fish_species) !== String((ctx.draft && ctx.draft.fish_species) || "")) {
    extra.market_quoted = false;
  }
  return extra;
}

/* 提前給價時，行情卡後直接接確認文字與草稿卡，不重問價格。 */
function addDraftConfirm(replies, draft) {
  replies.push({ text: DRAFT_CONFIRM });
  addDraftCard(replies, draft);
}

function addDraftCard(replies, draft) {
  replies.push({ card: { type: "draft", draft: draft, hide_edit: true } });
}
