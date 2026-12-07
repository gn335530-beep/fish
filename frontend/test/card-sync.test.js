/* 卡片同步：協議卡跟著目前訂單狀態顯示。 */

import test from "node:test";
import assert from "node:assert/strict";
import { PENDING, ROOM, dealCard } from "./deal-sync-helpers.js";

const { update } = await import("../assets/js/demo/store.js");
const messages = await import("../assets/js/demo/views/messages.js");

test("舊的協議卡跟著目前訂單顯示已確認且沒有操作", function () {
  update({
    user: { id: 1 },
    room: Object.assign({}, ROOM, { order: null }),
    deal: Object.assign({}, PENDING, { deal_status: "CONFIRMED" }),
    messages: [dealCard("pending")]
  });

  const html = messages.renderMessages();

  assert.match(html, /已確認/);
  assert.doesNotMatch(html, /等待確認/);
  assert.doesNotMatch(html, /deal-agree|deal-reject|deal-cancel/);
});

test("逾時的協議卡跟著訂單顯示已逾時，不是已取消", function () {
  update({
    user: { id: 1 },
    room: Object.assign({}, ROOM, { order: null }),
    deal: Object.assign({}, PENDING, { deal_status: "CANCELLED", cancel_reason: "LOCK_EXPIRED" }),
    messages: [dealCard("pending")]
  });

  const html = messages.renderMessages();

  assert.match(html, /已逾時/);
  assert.doesNotMatch(html, /已取消/);
  assert.doesNotMatch(html, /deal-agree|deal-reject|deal-cancel/);
});

test("較早的協議卡維持歷史狀態，不跟著新狀態走", function () {
  const older = dealCard("rejected");
  older.id = "msg_old";
  older.seq = 1;
  const newer = dealCard("confirmed");
  newer.id = "msg_new";
  newer.seq = 2;
  update({
    user: { id: 1 },
    room: ROOM,
    deal: Object.assign({}, PENDING, { deal_status: "CONFIRMED" }),
    messages: [older, newer]
  });

  const html = messages.renderMessages();

  assert.match(html, /已退回/);
  assert.match(html, /已確認/);
});

test("訊息節點帶 seq，供批次滾動定位", function () {
  update({
    user: { id: 1 },
    room: Object.assign({}, ROOM, { order: null }),
    deal: null,
    messages: [{
      id: "msg_9",
      seq: 9,
      sender_id: "ai",
      type: "text",
      text: "訊息",
      created_at: "2026-10-27T10:00:00.000Z"
    }]
  });

  assert.match(messages.renderMessages(), /data-seq="9"/);
});
