/* listing 代碼回覆：保留原魚名、無原名時用 official_name、無效代碼重新問。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop } = require("./client");
const h = require("./ai-reply-helpers");
const { raw, seedCatalog, resetCatalog } = require("./market-catalog-helpers");

const ROWS = [
  raw({ "品種代碼": 1511, "魚貨名稱": "金龍、石鱸" }),
  raw({ "品種代碼": 2511, "魚貨名稱": "金龍、石鱸" })
];

function draft(overrides) {
  return Object.assign({
    client_request_id: "pub_x",
    fish_species: "石鱸",
    species_code: null,
    quantity: 2,
    condition: "放血冰鎮",
    photo_url: "/uploads/a.jpg",
    price: 3000,
    price_per_taijin: null
  }, overrides || {});
}

function listingContext(draftValue) {
  return { mode: "listing", draft: draftValue, last_cards: [] };
}

test.before(start);
test.after(resetCatalog);
test.after(stop);
test.beforeEach(async function () {
  await resetCatalog();
  await seedCatalog(ROWS);
  h.reset({ LLM_ENABLED: "true", GEMINI_API_KEY: "test-key" });
});

test("已有魚名時回覆候選代碼，保留原字串並設定代碼", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "1511");
  h.useJson({
    reply_text: "好的，已選 1511。",
    draft_changes: { fish_species: "金龍、石鱸" },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined, listingContext(draft()));
  const changes = result.body.data.listing.draft_changes;
  assert.equal(changes.species_code, 1511);
  assert.equal("fish_species" in changes, false);
});

test("沒有魚名時只回覆代碼，用候選 official_name 建立草稿", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "2511");
  h.useJson({
    reply_text: "好的。",
    draft_changes: {},
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined,
    listingContext(draft({ fish_species: "" })));
  const changes = result.body.data.listing.draft_changes;
  assert.equal(changes.fish_species, "金龍、石鱸");
  assert.equal(changes.species_code, 2511);
});

test("代碼不在目前候選時不改草稿，重新請釣客選擇", async function () {
  const room = await h.createRoom();
  const message = await h.sendUser(room.id, "9999 這隻");
  h.useJson({
    reply_text: "好的。",
    draft_changes: { fish_species: "金龍、石鱸" },
    next_action: "ask"
  });

  const result = await h.reply(room.id, message.id, undefined, listingContext(draft()));
  const listing = result.body.data.listing;
  assert.deepEqual(listing.draft_changes, {});
  assert.match(listing.reply_text, /請重新選擇/);
  assert.match(listing.reply_text, /1511/);
  assert.match(listing.reply_text, /2511/);
  assert.match(listing.reply_text, /也可直接回覆代碼/);
});
