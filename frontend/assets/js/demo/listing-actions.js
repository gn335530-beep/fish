/* 草稿修改與取消上架的對話動作。 */

import { state, update } from "./store.js";
import * as ai from "./ai/service.js";
import { deleteConversation, createAssistantRoom, ASSISTANT_VIEW } from "./rooms.js";
import { runReplies } from "./flow.js";

let ui = {
  render: function () {},
  notify: function () {}
};

export function initListingActions(options) {
  ui = Object.assign(ui, options || {});
}

export async function editDraft() {
  if (!state.room) return;
  try {
    await runReplies(ai.askDraftEdit(state.room.context));
  } catch (error) {
    ui.notify(error);
  }
}

export async function cancelListing() {
  if (!state.room) return;
  try {
    await runReplies(ai.requestCancel(state.room.context));
  } catch (error) {
    ui.notify(error);
  }
}

export async function dismissCancelListing() {
  if (!state.room) return;
  try {
    await runReplies(ai.dismissCancel(state.room.context));
  } catch (error) {
    ui.notify(error);
  }
}

export async function confirmCancelListing() {
  if (!state.room) return;
  try {
    await deleteConversation(state.room.id, { confirm: false });
  } catch (error) {
    ui.notify(error);
    return;
  }
  try {
    await createAssistantRoom();
    update({ view: ASSISTANT_VIEW });
    ui.render();
    if (window.toast) window.toast("已取消上架");
  } catch (error) {
    ui.render();
    ui.notify(error);
  }
}
