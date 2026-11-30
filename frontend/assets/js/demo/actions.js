/* 面板動作分流：卡片按鈕、房間切換與洽談購買。 */

import { state, update } from "./store.js";
import * as api from "./api.js";
import { refreshRooms } from "./poll.js";
import {
  openRoom, viewOf, createAssistantRoom, deleteConversation, latestAssistant
} from "./rooms.js";
import { initDealActions, handleDealAction } from "./deal-actions.js";
import { initDealReplies } from "./deal-replies.js";
import { initDealReviews } from "./deal-reviews.js";
import {
  submitText, retryReply, publishDraft, explainProduct, beginDeal
} from "./flow.js";
import {
  editDraft, cancelListing, dismissCancelListing, confirmCancelListing,
  acceptSellerConsent, declineSellerConsent
} from "./listing-actions.js";

let panel = null;
let render = function () {};
let notify = function () {};

export function initActions(options) {
  panel = options.panel;
  render = options.render;
  notify = options.notify;
  initDealActions(options);
  initDealReplies(options);
  initDealReviews(options);
}

/* 商品卡的「洽談購買」入口；未登入先導去登入頁，預設數量 1。 */
export async function startDeal(productId, quantity) {
  if (!api.isLoggedIn()) {
    window.location.href = "login.html";
    return;
  }
  await beginDeal(productId, Number(quantity) > 0 ? Number(quantity) : 1);
  panel.open();
}

/* 從個人資訊按「聊聊」：目前使用者是買家、被看的人是釣客。 */
export async function startProfileRoom(sellerId) {
  if (!api.isLoggedIn()) {
    window.location.href = "login.html";
    return;
  }
  try {
    const result = await api.initiateRoom(sellerId);
    await refreshRooms();
    const room = (state.conversations || []).find(function (item) {
      return item.id === result.conversation.id;
    }) || result.conversation;
    await openRoom(room);
    update({ view: viewOf(room) });
    panel.open();
    render();
  } catch (error) {
    notify(error);
  }
}

/* 首頁 CTA：切到最近的助手房（沒有就建立），開啟面板並帶入範例問題。 */
export async function openAssistantWithPrompt(prompt) {
  if (!api.isLoggedIn()) {
    panel.open();
    render();
    return;
  }
  try {
    if (!state.user) update({ user: await api.fetchMe() });
    await refreshRooms();
    const room = latestAssistant(state.conversations);
    if (room) await openRoom(room);
    else await createAssistantRoom();
    panel.open();
    render();
    panel.setInput(prompt);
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
  if (await handleDealAction(action, data)) return;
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
  if (action === "legal-accept") {
    acceptSellerConsent();
    return;
  }
  if (action === "legal-decline") {
    declineSellerConsent();
    return;
  }
  if (action === "ask-product") {
    explainProduct(data.product);
    return;
  }
  if (action === "start-deal") {
    startDeal(data.product);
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
    update({ view: viewOf(state.room) });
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
      update({ view: "assistant" });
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
