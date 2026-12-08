/* 3 秒輪詢：對話清單與當前房間的增量訊息。分頁隱藏時暫停。 */

import * as api from "./api.js";
import { state, update, appendMessages } from "./store.js";

const INTERVAL = 3000;

let timer = null;
let running = false;

export async function refreshRooms() {
  const conversations = await api.listConversations();
  /* 資料沒變就不通知，避免每 3 秒重畫正在輸入的畫面。 */
  if (JSON.stringify(conversations) === JSON.stringify(state.conversations || [])) {
    return conversations;
  }
  update({ conversations: conversations });
  return conversations;
}

async function refreshMessages() {
  if (!state.room) return [];
  const messages = await api.listMessages(state.room.id, state.lastSeq);
  appendMessages(messages);
  return messages;
}

async function tick() {
  if (running || !state.user) return;
  running = true;
  const openRoomId = state.room ? state.room.id : null;
  try {
    const conversations = await refreshRooms();
    /* 房間被刪除後，離開已不存在的房間，避免後續訊息請求一直 404。 */
    if (openRoomId && state.room && state.room.id === openRoomId &&
      !(conversations || []).some(function (room) {
        return room.id === openRoomId;
      })) {
      const notice = "這間對話已被刪除";
      update({
        room: null,
        messages: [],
        lastSeq: 0,
        view: "inbox",
        notice: notice
      });
      if (window.setTimeout) {
        window.setTimeout(function () {
          if (state.notice === notice) update({ notice: "" });
        }, 4000);
      }
      return;
    }
    if (state.room && state.view !== "inbox") await refreshMessages();
  } catch (error) {
    update({ notice: error && error.message ? error.message : "" });
  } finally {
    running = false;
  }
}

export function startPolling() {
  stopPolling();
  timer = window.setInterval(function () {
    if (!document.hidden) tick();
  }, INTERVAL);
}

export function stopPolling() {
  if (timer) window.clearInterval(timer);
  timer = null;
}

export function pollNow() {
  return tick();
}
