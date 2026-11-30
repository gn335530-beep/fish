/* 訊息氣泡：助手房與交易房共用同一套呈現。 */

import { state } from "../store.js";
import { escapeHtml, timeOf, resolveImage } from "./html.js";
import { renderCard } from "./cards.js";

const CARD_MESSAGE_CLASSES = Object.freeze({
  market_quote: "fm-msg--market",
  product: "fm-msg--product",
  draft: "fm-msg--draft",
  deal: "fm-msg--deal",
  deal_cancelled: "fm-msg--deal",
  sources: "fm-msg--sources"
});

function cardMessageClass(message) {
  if (message.type !== "card" || !message.card) return "";
  return CARD_MESSAGE_CLASSES[message.card.type] || "";
}

export function renderMessageBubble(message, options) {
  const opts = options || {};
  if (message.type === "system") {
    return '<div class="fm-msg fm-msg--system" data-seq="' + escapeHtml(message.seq) + '"><span>' + escapeHtml(message.text) + '</span></div>';
  }

  const mine = opts.mine != null
    ? !!opts.mine
    : !!(state.user && String(message.sender_id) === String(state.user.id));
  const isAi = message.sender_id === "ai";
  const isSystem = String(message.sender_id) === "system";
  const cardClass = cardMessageClass(message);
  const speaker = isSystem ? "系統" : (isAi ? "小幫手" : (mine ? "我" : (state.room && state.room.peer ? state.room.peer.display_name : "對方")));
  let content;
  if (message.type === "card") {
    content = renderCard(message.card, message.id,
      opts.publishing != null ? opts.publishing : state.publishing);
  } else if (message.type === "image") {
    content = '<img class="fm-msg__image" src="' + escapeHtml(resolveImage(message.image_url)) + '" alt="訊息圖片">';
  } else {
    content = '<span class="fm-msg__text">' + escapeHtml(message.text) + '</span>';
  }

  return '<div class="fm-msg ' + (mine ? "fm-msg--me" : "fm-msg--other") +
    (cardClass ? " " + cardClass : "") +
    '" data-seq="' + escapeHtml(message.seq) + '">' +
    '<div class="fm-msg__meta">' + escapeHtml(speaker) + ' · ' + escapeHtml(timeOf(message.created_at)) + '</div>' +
    '<div class="fm-msg__bubble">' + content + '</div>' +
    '</div>';
}

export function renderMessages() {
  if (!state.messages.length) return "";
  return '<div class="fm-chat">' + state.messages.map(function (message) {
    return renderMessageBubble(message);
  }).join("") + '</div>';
}

/* 等待 AI 回覆的過渡氣泡；不會寫入訊息，也不會被輪詢去重。 */
export function renderTyping() {
  return '<div class="fm-chat fm-typing" aria-live="polite">' +
    '<div class="fm-msg fm-msg--other">' +
    '<div class="fm-msg__meta">小幫手</div>' +
    '<div class="fm-msg__bubble">小幫手正在輸入…</div>' +
    '</div></div>';
}
