/* 上架行情卡：非價格欄位齊了先查行情，未知魚種不呼叫 API，查無不擋定價。 */

import test from "node:test";
import assert from "node:assert/strict";
import {
  service, setMarket, resetFixture, marketCalls, textOf, cardOf, quote
} from "./listing-market-fixtures.js";

test.beforeEach(resetFixture);

test("非價格欄位齊了先送行情卡，再問售價", async function () {
  const started = await service.handleText(
    null,
    "我要賣花枝 3公斤 2尾 放血冰鎮",
    { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" }
  );
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  const card = cardOf(result);
  assert.ok(card, "應有行情卡");
  assert.equal(result.context.draft.species_code, 2166);
  assert.equal(card.species_code, 2166);
  assert.equal(card.species_name, "花枝");
  assert.equal(card.official_name, "花枝");
  assert.equal(card.price_per_taijin, 200);
  assert.equal(card.weight_kg, null);
  assert.equal(card.weight_taijin, null);
  assert.equal(card.estimated_total, null);
  assert.equal(card.history.length, 7);
  assert.equal(card.history_30.length, 30);
  assert.equal(card.high, 209);
  assert.equal(card.low, 203);
  assert.equal(card.high_30, 209);
  assert.equal(card.low_30, 180);
  assert.equal(card.scope, "city");
  assert.equal(card.region, "高雄市");
  assert.equal(card.trade_date, "2026-10-22");
  assert.equal(card.source, "農業部漁產品交易行情");
  assert.match(textOf(result), /整批要賣多少錢/);
  const urls = marketCalls().map(function (path) { return decodeURIComponent(path); });
  assert.equal(urls.length, 1);
  assert.match(urls[0], /include=history/);
  assert.match(urls[0], /days=30/);
});

test("已提供售價時行情卡後直接顯示草稿，不重問價格", async function () {
  const started = await service.handleText(
    null,
    "我要賣花枝 2尾 放血冰鎮 整批 1000 每台斤 200",
    { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" }
  );
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  assert.ok(cardOf(result));
  assert.doesNotMatch(textOf(result), /多少錢|整批要賣多少錢/);
  assert.ok(result.replies.some(function (reply) {
    return reply.card && reply.card.type === "draft";
  }));
});

test("補完照片後只出一次行情卡", async function () {
  const started = await service.handleText(
    null,
    "我要賣花枝 2尾 放血冰鎮 整批 1000 每台斤 200",
    { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" }
  );
  const photographed = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  assert.doesNotMatch(textOf(photographed), /多少錢/);
  assert.ok(photographed.replies.some(function (reply) {
    return reply.card && reply.card.type === "draft";
  }));
  assert.equal(photographed.context.market_quoted, true);
  assert.equal(photographed.replies.filter(function (reply) {
    return reply.card && reply.card.type === "market_quote";
  }).length, 1);
});

test("上架土魠魚時草稿保存 fish_species 與官方代碼", async function () {
  const started = await service.handleText(
    null,
    "我要賣土魠魚 3公斤 2尾 放血冰鎮",
    { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" }
  );
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", {
    city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z"
  });
  assert.equal(result.context.draft.fish_species, "土魠魚");
  assert.equal(result.context.draft.species_code, 2141);
  assert.equal(cardOf(result).species_code, 2141);
  assert.equal(cardOf(result).species_name, "土魠魚");
  assert.equal(cardOf(result).official_name, "土魠");
});

test("查無代碼仍顯示暫無行情並可繼續定價", async function () {
  const started = await service.handleText(
    null,
    "我要賣鮭魚 3公斤 2尾 放血冰鎮",
    { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" }
  );
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  assert.equal(result.context.draft.species_code, null);
  assert.match(textOf(result), /暫無行情/);
  assert.match(textOf(result), /整批要賣多少錢/);
  assert.equal(cardOf(result), null);
});

test("魚種對到多個代碼時先讓使用者選擇，選定後才查行情", async function () {
  const started = await service.handleText(
    null,
    "我要賣石斑 3公斤 2尾 放血冰鎮",
    { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" }
  );
  const asked = await service.handlePhoto(started.context, "/uploads/a.jpg", {
    city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z"
  });
  assert.match(textOf(asked), /搜尋到多種石斑，請問是哪一種石斑？請選擇：/);
  assert.match(textOf(asked), /龍膽石斑/);
  assert.doesNotMatch(textOf(asked), /2201|2202/);
  assert.equal(asked.context.draft.species_code, null);
  assert.equal(cardOf(asked), null);

  const picked = await service.handleText(asked.context, "龍膽石斑", {
    city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z"
  });
  assert.equal(picked.context.draft.fish_species, "石斑");
  assert.equal(picked.context.draft.species_code, 2202);
  assert.equal(picked.context.listing_pending, null);
  assert.equal(cardOf(picked).species_code, 2202);
  assert.equal(cardOf(picked).species_name, "石斑");
  assert.equal(cardOf(picked).official_name, "龍膽石斑");
});

test("上架候選官方名稱相同時附代碼，可用代碼選定", async function () {
  const user = { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" };
  const started = await service.handleText(null, "我要賣石鱸 2尾 放血冰鎮", user);
  const asked = await service.handlePhoto(started.context, "/uploads/a.jpg", user);
  const text = textOf(asked);
  assert.match(text, /1511/);
  assert.match(text, /2511/);
  assert.match(text, /也可直接回覆代碼/);
  assert.equal(asked.context.draft.species_code, null);
  assert.equal(cardOf(asked), null);

  const picked = await service.handleText(asked.context, "1511", user);
  assert.equal(picked.context.draft.fish_species, "石鱸");
  assert.equal(picked.context.draft.species_code, 1511);
  assert.equal(cardOf(picked).species_code, 1511);
  assert.equal(cardOf(picked).species_name, "石鱸");
  assert.equal(cardOf(picked).official_name, "金龍、石鱸");
});

test("查無行情時回暫無行情，不編造數字", async function () {
  setMarket({ found: false, reason: "NO_TRADE_DATA" });
  const started = await service.handleText(null, "我要賣花枝 3公斤 2尾 放血冰鎮", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  assert.match(textOf(result), /暫無行情/);
  assert.doesNotMatch(textOf(result), /沒有今天的/);
  assert.doesNotMatch(textOf(result), /\d|元／/);
  assert.match(textOf(result), /整批要賣多少錢/);
});

test("上游失敗時回暫無行情，仍可繼續定價", async function () {
  setMarket({ found: false, reason: "UPSTREAM_UNAVAILABLE" });
  const started = await service.handleText(null, "我要賣花枝 3公斤 2尾 放血冰鎮", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  assert.match(textOf(result), /暫無行情/);
  assert.doesNotMatch(textOf(result), /暫時無法取得/);
  assert.match(textOf(result), /整批要賣多少錢/);
});

test("保留未知的 context 欄位，法規確認狀態不被清掉", async function () {
  const context = {
    mode: "idle",
    draft: null,
    last_cards: [],
    pending_sale_text: "我要賣花枝",
    awaiting_consent: true
  };
  const result = await service.handleText(context, "我要賣花枝 3公斤 2尾 放血冰鎮", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  assert.equal(result.context.pending_sale_text, "我要賣花枝");
  assert.equal(result.context.awaiting_consent, true);
});

test("行情回應缺少 history 時仍顯示卡片，不編造走勢", async function () {
  setMarket(quote({ history: [] }));
  const started = await service.handleText(null, "我要賣花枝 3公斤 2尾 放血冰鎮", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  const result = await service.handlePhoto(started.context, "/uploads/a.jpg", { city: "高雄市", seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  const card = cardOf(result);
  assert.equal(card.history.length, 0);
  assert.equal(card.high, null);
  assert.equal(card.low, null);
});
