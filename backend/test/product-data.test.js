/* 既有資料修正：移除示意行情，舊「冷凍」商品與其上架訊息改成「放血冰鎮」。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop } = require("./client");

test.before(start);
test.after(stop);

const { all, setAll } = require("../lib/store");
const { normalizeProductData } = require("../lib/product-data");

async function fixture() {
  await setAll("products", [{
    id: "prd_migrate",
    seller_id: 4,
    title: "花枝（3kg / 2尾 / 冷凍）",
    fish_species: "花枝",
    species_id: "cuttlefish",
    weight_kg: 3,
    quantity: 2,
    sold_quantity: 0,
    condition: "冷凍",
    price: 300,
    market_reference_price: 1800,
    market_snapshot: { scope: "city", region: "高雄市", price_per_taijin: 200 }
  }, {
    id: "prd_keep",
    seller_id: 1,
    title: "石斑（2kg / 1尾 / 活體）",
    fish_species: "石斑",
    species_id: "grouper",
    weight_kg: 2,
    quantity: 1,
    condition: "活體",
    price: 1000,
    market_reference_price: 2000,
    market_snapshot: null
  }]);

  await setAll("messages", [{
    id: "msg_draft",
    conversation_id: "conv_1",
    text: "",
    card: { type: "draft", draft: { fish_species: "花枝", condition: "冷凍" } }
  }, {
    id: "msg_listed",
    conversation_id: "conv_1",
    text: "已上架：花枝（3kg / 2尾 / 冷凍）",
    card: null
  }, {
    id: "msg_reply",
    conversation_id: "conv_1",
    text: "冷凍",
    card: null
  }, {
    id: "msg_prompt",
    conversation_id: "conv_1",
    text: "目前的處理方式是？活體、放血冰鎮、三去處理或冷凍。",
    card: null
  }, {
    id: "msg_unrelated",
    conversation_id: "conv_2",
    text: "冷凍",
    card: null
  }, {
    id: "msg_unrelated_draft",
    conversation_id: "conv_3",
    text: "",
    card: { type: "draft", draft: { fish_species: "花枝", weight_kg: 3, quantity: 2, condition: "冷凍" } }
  }]);
}

test("舊冷凍商品、草稿卡與上架訊息一起更新", async function () {
  await fixture();
  await normalizeProductData();

  const product = (await all("products")).find(function (row) { return row.id === "prd_migrate"; });
  assert.equal(product.condition, "放血冰鎮");
  assert.equal(product.title, "花枝（2尾 / 放血冰鎮）");
  assert.equal("market_reference_price" in product, false);
  assert.equal("market_snapshot" in product, false);
  assert.equal("species_id" in product, false);
  assert.equal("species_latin" in product, false);
  assert.equal(product.species_code, null);
  assert.equal(product.fish_species, "花枝");

  const keep = (await all("products")).find(function (row) { return row.id === "prd_keep"; });
  assert.equal(keep.condition, "活體");
  assert.equal(keep.title, "石斑（2kg / 1尾 / 活體）");
  assert.equal("market_reference_price" in keep, false);
  assert.equal("market_snapshot" in keep, false);

  const messages = {};
  (await all("messages")).forEach(function (message) { messages[message.id] = message; });
  assert.equal(messages.msg_draft.card.draft.condition, "放血冰鎮");
  assert.equal(messages.msg_listed.text, "已上架：花枝（2尾 / 放血冰鎮）");
  assert.equal(messages.msg_reply.text, "放血冰鎮");
  assert.match(messages.msg_prompt.text, /三去處理或冷凍/);
  assert.equal(messages.msg_unrelated.text, "冷凍");
  assert.equal(messages.msg_unrelated_draft.card.draft.condition, "冷凍");
});

test("舊 product 卡不再單獨作為對話線索，也不更新卡片", async function () {
  await setAll("products", [{
    id: "prd_card_link",
    title: "花枝（3kg / 2尾 / 冷凍）",
    fish_species: "花枝",
    condition: "冷凍",
    weight_kg: 3,
    quantity: 2,
    price: 300,
    created_at: "2026-10-01T00:00:00.000Z"
  }]);
  await setAll("messages", [{
    id: "msg_product_only",
    conversation_id: "conv_card",
    text: "",
    card: { type: "product", product_id: "prd_card_link", title: "花枝（3kg / 2尾 / 冷凍）", condition: "冷凍" }
  }, {
    id: "msg_draft_only",
    conversation_id: "conv_card",
    text: "",
    card: { type: "draft", draft: { fish_species: "花枝", weight_kg: 3, quantity: 2, condition: "冷凍" } }
  }, {
    id: "msg_text_only",
    conversation_id: "conv_card",
    text: "冷凍",
    card: null
  }]);

  await normalizeProductData();

  const messages = {};
  (await all("messages")).forEach(function (message) { messages[message.id] = message; });
  assert.equal(messages.msg_draft_only.card.draft.condition, "冷凍");
  assert.equal(messages.msg_text_only.text, "冷凍");
  assert.equal(messages.msg_product_only.card.condition, "冷凍");
  assert.equal(messages.msg_product_only.card.title, "花枝（3kg / 2尾 / 冷凍）");
});

test("沒有冷凍商品時只移除示意行情，不硬造資料", async function () {
  await setAll("products", [{
    id: "prd_only",
    title: "石斑（2kg / 1尾 / 活體）",
    fish_species: "石斑",
    condition: "活體",
    weight_kg: 2,
    quantity: 1,
    price: 1000,
    market_reference_price: 2000
  }]);
  await setAll("messages", []);
  await normalizeProductData();

  const product = (await all("products"))[0];
  assert.equal(product.condition, "活體");
  assert.equal(product.title, "石斑（2kg / 1尾 / 活體）");
  assert.equal("market_reference_price" in product, false);
  assert.equal((await all("messages")).length, 0);
});

test("修正後才建立的冷凍商品不會被改寫", async function () {
  await setAll("products", [{
    id: "prd_new",
    title: "花枝（3kg / 2尾 / 冷凍）",
    fish_species: "花枝",
    condition: "冷凍",
    weight_kg: 3,
    quantity: 2,
    price: 300,
    created_at: "2026-10-28T00:00:00.000Z",
    market_reference_price: 1800
  }]);
  await setAll("messages", []);
  await normalizeProductData();

  const product = (await all("products"))[0];
  assert.equal(product.condition, "冷凍");
  assert.equal(product.title, "花枝（3kg / 2尾 / 冷凍）");
  assert.equal("market_reference_price" in product, false);
});
