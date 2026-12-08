/* 種子資料：乾淨的使用者、上架商品與助手房。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { normalizeRegion } = require("../lib/regions");

const seed = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "db.seed.json"), "utf8")
);

test("種子使用者名稱不含買方或釣客角色", function () {
  for (const user of seed.users) {
    assert.doesNotMatch(user.display_name, /買家|釣客/, user.id);
  }
});

test("每位種子使用者都有合法縣市", function () {
  assert.ok(seed.users.length > 0);
  for (const user of seed.users) {
    assert.ok(user.city, "使用者 " + user.id + " 缺少縣市");
    assert.equal(normalizeRegion(user.city), user.city,
      "使用者 " + user.id + " 縣市不合法或未正規化：" + user.city);
  }
});

test("種子使用者沒有失效的評分、驗證與成交欄位", function () {
  const legacy = [
    "is_verified", "rating_score", "review_count", "completed_deals",
    "no_show_count", "is_blacklisted", "seller_terms_accepted_at"
  ];
  for (const user of seed.users) {
    legacy.forEach(function (field) {
      assert.equal(Object.prototype.hasOwnProperty.call(user, field), false,
        "使用者 " + user.id + " 仍有 " + field);
    });
  }
});

test("種子商品沒有已售或保留欄位", function () {
  for (const product of seed.products) {
    assert.equal("sold_quantity" in product, false, product.id);
    assert.equal("reserved_quantity" in product, false, product.id);
    assert.equal("market_reference_price" in product, false, product.id);
    assert.ok(product.listed_at, product.id + " 缺少 listed_at");
    assert.equal(Object.prototype.hasOwnProperty.call(product, "delisted_at"), true, product.id);
  }
});

test("種子只有助手房，沒有 product、交易、評價或法規卡", function () {
  assert.equal("deals" in seed, false);
  assert.equal("reviews" in seed, false);
  assert.ok(seed.conversations.length > 0);
  for (const room of seed.conversations) {
    assert.equal(room.type, "assistant", room.id);
    assert.equal("buyer_id" in room, false);
    assert.equal("seller_id" in room, false);
  }
  const cardTypes = seed.messages.map(function (message) {
    return message.card && message.card.type;
  }).filter(Boolean);
  ["product", "deal", "deal_cancelled", "review", "legal_consent"].forEach(function (type) {
    assert.equal(cardTypes.indexOf(type), -1, type);
  });
  for (const message of seed.messages) {
    assert.doesNotMatch(message.text || "", /\?/, message.id);
  }
});
