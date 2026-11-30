/* 行情卡顯示名稱：缺少名稱時的 fallback。 */

import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = { HaisenAPI: { BASE: "http://api.test" } };

const { renderCard } = await import("../assets/js/demo/views/cards.js");

function card(overrides) {
  return Object.assign({
    type: "market_quote",
    price_per_taijin: 200,
    history: [],
    history_30: []
  }, overrides || {});
}

test("沒有 species_name 與 official_name 時顯示魚種未提供", function () {
  const html = renderCard(card(), "msg_1");
  assert.match(html, />魚種未提供<\/b>/);
  assert.match(html, /title="魚種未提供"/);
});

test("魚種顯示查詢名稱，完整魚名放在 title", function () {
  const html = renderCard(card({ species_name: "青嘴", official_name: "龍尖、青嘴" }), "msg_1");
  assert.match(html, />青嘴<\/b>/);
  assert.match(html, /title="官方名稱：龍尖、青嘴"/);

  const longName = renderCard(card({
    species_name: "珍珠龍膽/龍虎斑",
    official_name: "珍珠龍膽/龍虎斑"
  }), "msg_1");
  assert.match(longName, /title="珍珠龍膽\/龍虎斑"/);
});
