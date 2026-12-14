/* listing 階段與草稿編輯：魚種改變重設行情、完整草稿仍強制草稿卡。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop } = require("./client");
const h = require("./ai-reply-helpers");
const { raw, seedCatalog, resetCatalog } = require("./market-catalog-helpers");

const ROWS = [
  raw({ "品種代碼": 2101, "魚貨名稱": "鬼頭刀" }),
  raw({ "品種代碼": 2201, "魚貨名稱": "石斑魚" })
];

function draft(overrides) {
  return Object.assign({
    client_request_id: "pub_x",
    fish_species: "鬼頭刀",
    species_code: 2101,
    quantity: 2,
    condition: "放血冰鎮",
    photo_url: "/uploads/a.jpg",
    price: 3000,
    price_per_taijin: null
  }, overrides || {});
}

function listingContext(draftValue, overrides) {
  return Object.assign({
    mode: "listing",
    draft: draftValue,
    last_cards: [],
    market_quoted: true
  }, overrides || {});
}

test.before(start);
test.after(resetCatalog);
test.after(stop);
test.beforeEach(async function () {
  await resetCatalog();
  await seedCatalog(ROWS);
  h.reset({ LLM_ENABLED: "true", GEMINI_API_KEY: "test-key" });
});

test("魚種改變時即使價格已填，也先重新顯示行情卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "石斑魚");
  h.useJson({
    reply_text: "好的，魚種改成石斑魚。",
    draft_changes: { fish_species: "石斑魚" },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft(), { market_quoted: true }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "show_market_card");
  assert.equal(listing.draft_changes.species_code, 2201);
});

test("全部欄位完成時，被丟棄的縮短提議不阻止草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "放血冰鎮然後去鰓");
  h.useJson({
    reply_text: "要不要改成「放血冰鎮去鰓」？",
    condition_proposal: "放血冰鎮去鰓",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft(), { condition_ask_count: 0 }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "show_draft_card");
  assert.equal(listing.condition_proposal, null);
  assert.match(listing.reply_text, /確認上架/);
});

test("重述同一個魚種時不重設行情卡，直接顯示草稿卡", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "鬼頭刀 3尾");
  h.useJson({
    reply_text: "好的，已更新尾數。",
    draft_changes: { fish_species: "鬼頭刀", quantity: 3 },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft(), { market_quoted: true }));
  assert.equal(result.body.data.listing.next_action, "show_draft_card");
});

test("行情卡未顯示時，被丟棄的縮短提議仍先進行情階段", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "放血冰鎮然後去鰓");
  h.useJson({
    reply_text: "要不要改成「放血冰鎮去鰓」？",
    condition_proposal: "放血冰鎮去鰓",
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ price: null }), { market_quoted: false }));
  const listing = result.body.data.listing;
  assert.equal(listing.next_action, "show_market_card");
  assert.equal(listing.condition_proposal, null);
  assert.match(listing.reply_text, /請問整批要賣多少錢/);
});
