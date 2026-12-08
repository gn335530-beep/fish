/* 助手中樞：掛載面板、載入助手房、事件分流與輪詢。 */

import { state, update, subscribe, totalUnread } from "./store.js";
import * as api from "./api.js";
import { mountPanel } from "./views/panel.js";
import { renderAssistant, renderLogin } from "./views/assistant.js";
import { renderInbox } from "./views/inbox.js";
import { ASSISTANT_TITLE } from "./views/assistant-title.js";
import { escapeHtml } from "./views/html.js";
import { startPolling, pollNow, refreshRooms } from "./poll.js";
import { initFlow, ensureRoom, submitText, submitPhoto } from "./flow.js";
import { initListingActions } from "./listing-actions.js";
import { initActions, handleAction, openAssistantWithPrompt, startListingAssistant } from "./actions.js";
import { clearUnread, openRoom, latestAssistant } from "./rooms.js";
import { ensureCatalog } from "./ai/species-catalog.js";
import { clearSession } from "./session.js";

const panel = mountPanel({
  onSubmit: handleSubmit,
  onAction: handleAction,
  onOpen: handleOpen,
  onPhoto: submitPhoto,
  onVoiceError: function (message) { notify(new Error(message)); },
  onRender: render
});

initFlow({
  render: render,
  scrollEnd: function () { panel.scrollToEnd(true); },
  scrollToBatch: function (seq) { panel.scrollToStart(seq); },
  notify: notify
});

initActions({
  panel: panel,
  render: render,
  notify: notify
});

initListingActions({ render: render, notify: notify });

function bodyWith(html) {
  if (!state.notice) return html;
  return '<div class="fm-notice">' + escapeHtml(state.notice) + '</div>' + html;
}

/* 切房或換視圖這類大事要立刻補畫，即使欄位還有焦點。 */
function criticalSignature() {
  const room = state.room || {};
  return [
    state.user ? state.user.id : "",
    state.view,
    room.id || ""
  ].join("|");
}

let lastCriticalKey = "";

function render() {
  const criticalKey = criticalSignature();
  const force = criticalKey !== lastCriticalKey;
  lastCriticalKey = criticalKey;
  const bodySettings = force ? { force: true } : {};

  panel.setHeader(ASSISTANT_TITLE, "", "", "");
  panel.setBadge(state.user ? totalUnread() : 0);
  panel.setFooter(state.view !== "inbox" && !!state.user && !!state.room);

  if (state.view === "inbox") {
    panel.setBody(bodyWith(renderInbox()), bodySettings);
    return;
  }
  if (!state.user) {
    panel.setBody(bodyWith(renderLogin()), bodySettings);
    return;
  }
  panel.setBody(bodyWith(renderAssistant()), bodySettings);
  panel.scrollToEnd();
}

function notify(error) {
  update({ notice: error && error.message ? error.message : "操作失敗，請再試一次" });
  render();
  window.setTimeout(function () {
    update({ notice: "" });
    render();
  }, 4000);
}

async function handleOpen() {
  if (!state.user) {
    render();
    return;
  }
  try {
    if (!state.room) {
      await refreshRooms();
      const room = latestAssistant(state.conversations);
      if (room) await openRoom(room);
    }
    await pollNow();
    if (state.room) {
      await api.markRead(state.room.id);
      update({ conversations: clearUnread(state.conversations, state.room.id) });
    }
    render();
  } catch (error) {
    notify(error);
  }
}

function handleSubmit(text) {
  submitText(text);
}

async function boot() {
  subscribe(render);
  render();
  if (!api.isLoggedIn()) return;

  await ensureCatalog();
  try {
    const user = await api.fetchMe();
    update({ user: user });
    await ensureRoom();
    await api.markRead(state.room.id);
    startPolling();
    render();
  } catch (error) {
    if (error && (error.status === 401 || error.status === 403)) {
      api.logout();
      clearSession(panel);
      return;
    }
    notify(error);
  }
}

window.FISHMATCH_BUILD = "v9";
if (window.console && console.info) {
  console.info("[FishMatch] build v9 · API " + (window.HaisenAPI ? window.HaisenAPI.BASE : "未載入"));
}

window.FishMatchBot = {
  open: function () { panel.open(); },
  openWithPrompt: openAssistantWithPrompt,
  close: function () { panel.close(); },
  toggle: function () { panel.toggle(); },
  refresh: function () { return pollNow(); },
  startListing: startListingAssistant,
  logout: function () { clearSession(panel); }
};

boot();
