/* 對話行情卡顯示名稱：候選回覆、純代碼與名稱＋代碼。 */

import test from "node:test";
import assert from "node:assert/strict";
import {
  service, apiError, quote, setMarket, resetFixture, marketCalls, cardOf
} from "./market-chat-fixtures.js";

const handleText = service.handleText;

test.beforeEach(resetFixture);

test("候選別名回覆顯示使用的別名，不把整句當魚名", async function () {
  setMarket(apiError({
    code: "AMBIGUOUS_SPECIES",
    message: "魚種名稱對到多個代碼",
    candidates: [
      { species_code: 2191, official_name: "龍尖、青嘴", aliases: ["青嘴仔", "青嘴"] },
      { species_code: 2192, official_name: "龍尖、青嘴", aliases: ["龍占"] }
    ]
  }, 409));

  const asked = await handleText(null, "青嘴多少錢", { city: "高雄市" });
  assert.equal(asked.context.market_pending.candidates.length, 2);

  setMarket(quote({ species_code: 2191, official_name: "龍尖、青嘴" }));
  const picked = await handleText(asked.context, "我要青嘴仔", { city: "高雄市" });
  const card = cardOf(picked);
  assert.equal(card.species_code, 2191);
  assert.equal(card.species_name, "青嘴仔");
  assert.equal(card.official_name, "龍尖、青嘴");
  assert.match(decodeURIComponent(marketCalls().pop()), /code=2191/);
});

test("候選代碼與名稱同句時以名稱為顯示名稱", async function () {
  setMarket(apiError({
    code: "AMBIGUOUS_SPECIES",
    message: "魚種名稱對到多個代碼",
    candidates: [
      { species_code: 2201, official_name: "石斑魚" },
      { species_code: 2202, official_name: "龍膽石斑" }
    ]
  }, 409));

  const asked = await handleText(null, "石斑多少錢", { city: "高雄市" });
  assert.equal(asked.context.market_pending.candidates.length, 2);

  setMarket(quote({ species_code: 2202, official_name: "龍膽石斑" }));
  const picked = await handleText(asked.context, "2202 龍膽石斑", { city: "高雄市" });
  const card = cardOf(picked);
  assert.equal(card.species_code, 2202);
  assert.equal(card.species_name, "龍膽石斑");
});

test("純代碼查詢顯示官方名稱", async function () {
  setMarket(quote({ species_code: 2191, official_name: "龍尖、青嘴" }));
  const result = await handleText(null, "2191 多少錢", { city: "高雄市" });
  const card = cardOf(result);
  assert.equal(card.species_code, 2191);
  assert.equal(card.species_name, "龍尖、青嘴");
  assert.match(decodeURIComponent(marketCalls().pop()), /code=2191/);
});

test("名稱與代碼同句時顯示釣客說的魚名", async function () {
  setMarket(quote({ species_code: 2191, official_name: "龍尖、青嘴" }));
  const result = await handleText(null, "青嘴 2191 多少錢", { city: "高雄市" });
  const card = cardOf(result);
  assert.equal(card.species_code, 2191);
  assert.equal(card.species_name, "青嘴");
});
