/* 卡片訊息型別：草稿、商品與行情各自使用對應的 fm-msg class。 */

import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = { HaisenAPI: { BASE: "http://api.test" } };

const { update } = await import("../assets/js/demo/store.js");
const messages = await import("../assets/js/demo/views/messages.js");

function render(card) {
  update({
    user: { id: 1 },
    room: { id: "conv_1", type: "assistant", peer: null },
    messages: [{
      id: "msg_1",
      seq: 1,
      sender_id: "ai",
      type: "card",
      card: card,
      created_at: "2026-12-01T09:24:00.000Z"
    }]
  });
  return messages.renderMessages();
}

test("草稿卡訊息使用 fm-msg--draft，卡片本身就是訊息內容", function () {
  const html = render({
    type: "draft",
    draft: {
      fish_species: "花枝",
      quantity: 2,
      condition: "放血冰鎮",
      price: 1000,
      price_per_taijin: 200
    }
  });

  assert.match(html, /fm-msg--other fm-msg--draft/);
  assert.match(html, /fm-card--draft/);
  assert.match(html, /尚未上架/);
});

test("商品卡訊息仍使用 fm-msg--product", function () {
  const html = render({
    type: "product",
    product_id: "prd_1",
    fish_species: "花枝",
    quantity: 2,
    condition: "放血冰鎮",
    region: "高雄市",
    price: 1000,
    available: 2,
    photo_url: "images/squid.jpg"
  });

  assert.match(html, /fm-msg--other fm-msg--product/);
  assert.match(html, /fm-card--product/);
});

test("行情卡訊息仍使用 fm-msg--market", function () {
  const html = render({
    type: "market_quote",
    species_code: 2166,
    official_name: "花枝",
    species_name: "花枝",
    scope: "city",
    region: "高雄市",
    trade_date: "2026-10-22",
    price_per_taijin: 200,
    history: [],
    history_30: []
  });

  assert.match(html, /fm-msg--other fm-msg--market/);
  assert.match(html, /fm-card--market/);
});
