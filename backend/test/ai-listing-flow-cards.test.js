/* listing 行情與草稿階段：行情卡先行、整批售價、欄位齊全強制草稿卡。 */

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
    photo_url: "/uploads/a.jpg",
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

test("非價格欄位齊、行情卡未顯示時，模型問價仍先進行情階段", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "好的");
  h.useJson({
    reply_text: "請問整批要賣多少錢？（也可以一併說每台斤價格）",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: false }));
  assert.equal(result.body.data.listing.next_action, "show_market_card");
});

test("行情卡已顯示、價格為空時，模型回 ask 要問整批售價", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "好的");
  h.useJson({ reply_text: "好的。", next_action: "ask" });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "ask");
  assert.match(listing.reply_text, /請問整批要賣多少錢？（也可以一併說每台斤價格）/);
});

test("行情卡未顯示時，模型要求草稿卡仍先進行情階段", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "好的");
  h.useJson({ reply_text: "資料都齊了。", next_action: "show_draft_card" });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 300 }), { market_quoted: false }));
  assert.equal(result.body.data.listing.next_action, "show_market_card");
});

test("提前給價且行情卡未顯示時，保留價格並先出行情卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "整批3000");
  h.useJson({
    reply_text: "好的，整批 3000 元。",
    draft_changes: { price: 3000 },
    next_action: "show_draft_card"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: false }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "show_market_card");
  assert.equal(listing.draft_changes.price, 3000);
});

test("價格填入且行情卡已顯示時，模型回 ask 仍要顯示草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "整批3000");
  h.useJson({
    reply_text: "價格已記錄。",
    draft_changes: { price: 3000 },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "show_draft_card");
  assert.match(listing.reply_text, /確認上架/);
});

test("全部欄位完成、行情卡已顯示時，模型回 none 仍顯示草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "上架了嗎？");
  h.useJson({ reply_text: "還在進行中。", next_action: "none" });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 3000 }), { market_quoted: true }));
  assert.equal(result.body.data.listing.next_action, "show_draft_card");
});

test("已顯示行情卡時，模型要求行情卡改為顯示草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "上架了嗎？");
  h.useJson({ reply_text: "目前行情如下。", next_action: "show_market_card" });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 3000 }), { market_quoted: true }));
  assert.equal(result.body.data.listing.next_action, "show_draft_card");
});

test("欄位未完成時，模型要求草稿卡改為追問缺欄位", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "上架了嗎？");
  h.useJson({
    reply_text: "請按畫面上的上架按鈕。",
    next_action: "show_draft_card"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 3000, photo_url: "" }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "ask");
  assert.match(listing.reply_text, /照片/);
  assert.doesNotMatch(listing.reply_text, /上架按鈕/);
});

test("價格階段的裸數字寫入整批售價並顯示草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "3000");
  h.useJson({
    reply_text: "價格已記錄。",
    draft_changes: { price: 3000 },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "show_draft_card");
  assert.equal(listing.draft_changes.price, 3000);
  assert.equal("price_per_taijin" in listing.draft_changes, false);
  assert.match(h.calls[0].system, /裸數字/);
  assert.match(h.calls[0].system, /price_per_taijin/);
  assert.match(h.calls[0].system, /「每台斤」「每斤」/);
});

test("listing system prompt 明示開頭或句尾意圖前綴要剝除", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "活體");
  h.useJson({
    reply_text: "好的，處理方式是活體。",
    draft_changes: { condition: "活體" },
    next_action: "ask"
  });

  await h.reply(room.id, message.id, undefined,
    listingContext(draft({ condition: "" })));
  assert.match(h.calls[0].system, /開頭或句尾/);
  assert.match(h.calls[0].system, /「我要」「我想要」「我想」/);
  assert.match(h.calls[0].system, /fish_species/);
});

test("2026-12-01 卡住的對話補上照片後可走到行情卡與草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "我上傳照片了");
  h.useJson({ reply_text: "照片收到。", next_action: "ask" });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: 300 }), { market_quoted: false }));
  assert.equal(result.body.data.listing.next_action, "show_market_card");

  h.useJson({ reply_text: "資料都齊了。", next_action: "ask" });
  const message2 = await h.sendUser(room.id, "上架了嗎？");
  const done = await h.reply(room.id, message2.id, undefined,
    listingContext(draft({ price: 300 }), { market_quoted: true }));
  assert.equal(done.body.data.listing.next_action, "show_draft_card");
});
