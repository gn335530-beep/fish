/* 面板動作分流：卡片按鈕、房間切換、首頁 CTA 與個人頁上架。 */

import { state, update } from "./store.js";
import * as api from "./api.js";
import { refreshRooms } from "./poll.js";
import {
  openRoom, ASSISTANT_VIEW, createAssistantRoom, deleteConversation, latestAssistant
} from "./rooms.js";
import { submitText, retryReply, publishDraft } from "./flow.js";
import {
  editDraft, cancelListing, dismissCancelListing, confirmCancelListing
} from "./listing-actions.js";

let panel = null;
let render = function () {};
let notify = function () {};

export function initActions(options) {
  panel = options.panel;
  render = options.render;
  notify = options.notify;
}

async function openLatestAssistant() {
  if (!state.user) update({ user: await api.fetchMe() });
  await refreshRooms();
  const room = latestAssistant(state.conversations);
  if (room) await openRoom(room);
  else await createAssistantRoom();
  panel.open();
  render();
}

/* 首頁 CTA：切到最近的助手房（沒有就建立），開啟面板並帶入範例問題。 */
export async function openAssistantWithPrompt(prompt) {
  if (!api.isLoggedIn()) {
    panel.open();
    render();
    return;
  }
  try {
    await openLatestAssistant();
    panel.setInput(prompt);
  } catch (error) {
    notify(error);
  }
}

/* 個人頁「上架」：開啟助手並直接送出販賣意圖，讓使用者從上架模式開始。 */
export async function startListingAssistant() {
  if (!api.isLoggedIn()) {
    window.location.href = "login.html";
    return;
  }
  try {
    await openLatestAssistant();
    update({ view: ASSISTANT_VIEW, listingOrigin: "profile" });
    render();
    await submitText("我要賣魚");
  } catch (error) {
    notify(error);
  }
}

async function switchRoom(roomId) {
  const room = (state.conversations || []).find(function (item) { return item.id === roomId; });
  if (!room) return;
  await openRoom(room);
  render();
}

export async function handleAction(action, data) {
  if (action === "close" || action === "minimize") {
    panel.close();
    return;
  }
  if (action === "photo") return panel.openFilePicker();
  if (action === "market-days") {
    const days = Number(data.days) === 30 ? 30 : 7;
    update({ marketDays: Object.assign({}, state.marketDays, { [data.message]: days }) });
    render();
    return;
  }
  if (action === "ai-retry") {
    retryReply().catch(notify);
    return;
  }
  if (action === "publish") {
    publishDraft();
    return;
  }
  if (action === "edit-draft") {
    editDraft();
    return;
  }
  if (action === "cancel-listing") {
    cancelListing();
    return;
  }
  if (action === "cancel-listing-confirm") {
    confirmCancelListing();
    return;
  }
  if (action === "cancel-listing-dismiss") {
    dismissCancelListing();
    return;
  }
  if (action === "inbox") {
    try {
      await refreshRooms();
      update({ view: "inbox" });
      render();
    } catch (error) {
      notify(error);
    }
    return;
  }
  if (action === "back") {
    update({ view: ASSISTANT_VIEW });
    render();
    return;
  }
  if (action === "room") {
    try {
      await switchRoom(data.room);
    } catch (error) {
      notify(error);
    }
    return;
  }
  if (action === "new-assistant") {
    try {
      await createAssistantRoom();
      update({ view: ASSISTANT_VIEW });
      render();
    } catch (error) {
      notify(error);
    }
    return;
  }
  if (action === "delete-room") {
    const view = state.view;
    try {
      const removed = await deleteConversation(data.room);
      if (!removed) return;
      if (view === "inbox") update({ view: "inbox" });
      render();
    } catch (error) {
      notify(error);
    }
    return;
  }
  if (action === "hint") {
    submitText(data.value);
  }
}
