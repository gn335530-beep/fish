/* listing 收集階段：缺非價格欄位時先問缺欄位，不問價、不提不存在的按鈕。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop } = require("./client");
const h = require("./ai-reply-helpers");
const { raw, seedCatalog, resetCatalog } = require("./market-catalog-helpers");

const ROWS = [raw({ "品種代碼": 2101, "魚貨名稱": "鬼頭刀" })];

function draft(overrides) {
  return Object.assign({
    client_request_id: "pub_x",
    fish_species: "鬼頭刀",
    species_code: 2101,
    quantity: 2,
    condition: "放血冰鎮",
    photo_url: "",
    price: null,
    price_per_taijin: null
  }, overrides || {});
}

function listingContext(draftValue, overrides) {
  return Object.assign({ mode: "listing", draft: draftValue, last_cards: [] }, overrides || {});
}

test.before(start);
test.after(resetCatalog);
test.after(stop);
test.beforeEach(async function () {
  await resetCatalog();
  await seedCatalog(ROWS);
  h.reset({ LLM_ENABLED: "true", GEMINI_API_KEY: "test-key" });
});

test("照片缺漏時，模型回價格已記錄仍要追問照片", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "整批300");
  h.useJson({
    reply_text: "價格已記錄。",
    draft_changes: { price: 300 },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 300 })));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "ask");
  assert.match(listing.reply_text, /照片/);
  assert.doesNotMatch(listing.reply_text, /整批要賣多少錢/);
  assert.doesNotMatch(listing.reply_text, /上架按鈕/);
});

test("照片缺漏時，模型的按鈕指示要移除並改問照片", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "上架了嗎？");
  h.useJson({
    reply_text: "我不能幫你上架喔！請按畫面上的上架按鈕。",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 300 }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "ask");
  assert.match(listing.reply_text, /照片/);
  assert.doesNotMatch(listing.reply_text, /按|上架按鈕|我不能幫你上架/);
});

test("照片缺漏時，模型問價要改成追問照片", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "好的");
  h.useJson({
    reply_text: "請問要賣多少錢？",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "ask");
  assert.match(listing.reply_text, /照片/);
  assert.doesNotMatch(listing.reply_text, /多少錢|賣多少/);
});

test("照片缺漏時，模型描述上傳流程不算已問照片，仍要補問", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "好的");
  h.useJson({
    reply_text: "等照片上傳後就能繼續。",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "ask");
  assert.match(listing.reply_text, /請提供一張商品照片/);
});

test("其他非價格欄位缺漏時，追問第一個缺的欄位且不重問已填欄位", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "好的");
  h.useJson({
    reply_text: "好的。",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ quantity: null })));
  const listing = result.body.data.listing;
  assert.match(listing.reply_text, /幾尾/);
  assert.doesNotMatch(listing.reply_text, /處理方式是/);
});

test("模型 context 包含階段、行情卡狀態與缺少欄位", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "2尾");
  h.useJson({ reply_text: "好的。", draft_changes: { quantity: 2 }, next_action: "ask" });

  await h.reply(room.id, message.id, undefined,
    listingContext(draft({ quantity: null, photo_url: "" }), { market_quoted: false }));
  const context = h.calls[0].context;
  assert.equal(context.stage, "collect");
  assert.equal(context.market_quoted, false);
  assert.deepEqual(context.missing_fields, ["quantity", "photo_url", "price"]);
});

test("prompt 描述完整四階段且照片在價格前", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "2尾");
  h.useJson({ reply_text: "好的。", draft_changes: { quantity: 2 }, next_action: "ask" });

  await h.reply(room.id, message.id, undefined, listingContext(draft()));
  const system = h.calls[0].system;
  assert.match(system, /收集/);
  assert.match(system, /行情卡/);
  assert.match(system, /整批要賣多少錢/);
  assert.match(system, /草稿卡/);
  assert.ok(system.indexOf("照片") < system.indexOf("整批要賣多少錢"));
});
