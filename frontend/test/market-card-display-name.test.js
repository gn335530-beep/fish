/* 行情卡顯示名稱：缺少名稱時的 fallback。 */

import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = { HaisenAPI: { BASE: "http://api.test" } };

const { renderCard } = await import("../assets/js/demo/views/cards.js");

test("沒有 species_name 與 official_name 時顯示魚種未提供", function () {
  const html = renderCard({
    type: "market_quote",
    price_per_taijin: 200,
    history: [],
    history_30: []
  }, "msg_1");
  assert.match(html, />魚種未提供<\/b>/);
  assert.match(html, /title="魚種未提供"/);
});
