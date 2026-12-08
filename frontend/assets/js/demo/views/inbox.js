/* 收件匣：助手房清單；可新增助手房，刪除任何房間。 */

import { state } from "../store.js";
import { roomLabel } from "../rooms.js";
import { escapeHtml, timeOf, initials, NO_ASSISTANT_TEXT } from "./html.js";

function deleteButton(room) {
  if (!room.deletable) return "";
  const label = "刪除" + roomLabel();
  return '<button type="button" class="fm-inbox__del" data-action="delete-room" data-room="' +
    escapeHtml(room.id) + '" aria-label="' + label + '" title="' + label + '">✕</button>';
}

function item(room) {
  const unread = Number(room.unread_count) || 0;
  const last = room.last_message;
  const preview = last ? (last.text || (last.type === "image" ? "（圖片）" : "（卡片）")) : "尚無訊息";
  return '<div class="fm-inbox__item' + (state.room && state.room.id === room.id ? " on" : "") + '">' +
    '<button type="button" class="fm-inbox__open" data-action="room" data-room="' + escapeHtml(room.id) + '">' +
    '<span class="fm-inbox__avatar">' + escapeHtml(initials("魚")) + '</span>' +
    '<span class="fm-inbox__body">' +
    '<span class="fm-inbox__top"><b>小幫手</b>' +
    '<em>' + escapeHtml(timeOf(room.last_message_at || room.created_at)) + '</em></span>' +
    '<span class="fm-inbox__sub">AI 對話</span>' +
    '<span class="fm-inbox__preview">' + escapeHtml(preview) + '</span>' +
    '</span>' +
    (unread > 0 ? '<span class="fm-inbox__dot">' + unread + '</span>' : '') +
    '</button>' +
    deleteButton(room) +
    '</div>';
}

function emptyBox(message) {
  return '<div class="fm-empty"><p>' + escapeHtml(message) + '</p>' +
    '<button type="button" class="fm-chip" data-action="new-assistant">新增 AI 對話</button></div>';
}

export function renderInbox() {
  const head = '<div class="fm-inbox__head"><b>收件匣</b>' +
    '<span class="fm-inbox__acts">' +
    '<button type="button" class="fm-link" data-action="new-assistant">新增 AI 對話</button>' +
    '<button type="button" class="fm-link" data-action="back">返回對話</button></span></div>';

  const rooms = state.conversations || [];
  if (!rooms.length) return head + emptyBox(NO_ASSISTANT_TEXT);
  return head + '<div class="fm-inbox">' + rooms.map(item).join("") + '</div>';
}
