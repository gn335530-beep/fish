/* listing 矛盾重問：回覆與草稿矛盾時回饋重問一次、守門失敗重問、無矛盾與逾時不重問。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop } = require("./client");
const h = require("./ai-reply-helpers");
const { llmError } = require("../lib/ai/error");

function draft() {
  return {
    client_request_id: "pub_x",
    fish_species: "鬼頭刀",
    species_code: 2101,
    quantity: 2,
    condition: "",
    photo_url: "/uploads/a.jpg",
    price: 3000,
    price_per_taijin: null
  };
}

function listingContext() {
  return { mode: "listing", draft: draft(), last_cards: [] };
}

function out(obj) {
  return { text: JSON.stringify(obj) };
}

const BAD = {
  reply_text: "「去鱗四鰓」這處理方式稍微有點長（4字）",
  corrections: [],
  draft_changes: {},
  protected_names: [],
  condition_proposal: null,
  condition_ask: true,
  next_action: "ask"
};

const GOOD = {
  reply_text: "好的，處理方式改為「去鱗去鰓」。",
  corrections: [{ field: "condition", original: "去鱗四鰓", corrected: "去鱗去鰓" }],
  draft_changes: { condition: "去鱗去鰓" },
  protected_names: [],
  condition_proposal: null,
  condition_ask: false,
  next_action: "ask"
};

const SIMPLE = {
  reply_text: "好的，處理方式已記錄。",
  corrections: [],
  draft_changes: { condition: "去鱗去鰓" },
  protected_names: [],
  condition_proposal: null,
  condition_ask: false,
  next_action: "ask"
};

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset({ LLM_ENABLED: "true", GEMINI_API_KEY: "test-key" });
});

test("回覆與草稿矛盾時重問一次並套用第二次結果", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "去鱗四鰓");
  h.useSequence([out(BAD), out(GOOD)]);
  const result = await h.reply(room.id, message.id, undefined, listingContext());
  assert.equal(result.body.data.handled, true);
  assert.equal(result.body.data.listing.draft_changes.condition, "去鱗去鰓");
  assert.equal(h.calls.length, 2);
  assert.match(h.calls[1].system, /平台驗證回饋/);
  assert.match(h.calls[1].system, /去鱗四鰓/);
});

test("兩次都矛盾時回 LLM_GUARD_REJECTED", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "去鱗四鰓");
  h.useSequence([out(BAD), out(BAD)]);
  const result = await h.reply(room.id, message.id, undefined, listingContext());
  assert.equal(result.body.data.handled, false);
  assert.equal(result.body.data.error_code, "LLM_GUARD_REJECTED");
  assert.equal(h.calls.length, 2);
});

test("無矛盾時不重問", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "去鱗去鰓");
  h.useSequence([out(SIMPLE)]);
  const result = await h.reply(room.id, message.id, undefined, listingContext());
  assert.equal(result.body.data.handled, true);
  assert.equal(result.body.data.listing.draft_changes.condition, "去鱗去鰓");
  assert.equal(h.calls.length, 1);
});

test("逾時不重問", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "去鱗四鰓");
  h.useError(llmError("LLM_TIMEOUT"));
  const result = await h.reply(room.id, message.id, undefined, listingContext());
  assert.equal(result.body.data.handled, false);
  assert.equal(result.body.data.error_code, "LLM_TIMEOUT");
  assert.equal(h.calls.length, 1);
});

test("守門驗證失敗時重問一次並套用第二次結果", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "去鱗四鰓");
  const badNumber = Object.assign({}, SIMPLE, { draft_changes: { quantity: 5 } });
  h.useSequence([out(badNumber), out(GOOD)]);
  const result = await h.reply(room.id, message.id, undefined, listingContext());
  assert.equal(result.body.data.handled, true);
  assert.equal(result.body.data.listing.draft_changes.condition, "去鱗去鰓");
  assert.equal(h.calls.length, 2);
  assert.match(h.calls[1].system, /平台驗證回饋/);
});
