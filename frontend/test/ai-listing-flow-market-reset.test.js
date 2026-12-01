/* 上架魚種改變：重設行情狀態並在同一輪重新顯示新魚種行情卡。 */

import test from "node:test";
import assert from "node:assert/strict";
import { USER_CITY, setupAiTest } from "./ai-fixtures.js";

const MARKET = {
  found: true,
  species_code: 2201,
  species_name: "石斑魚",
  official_name: "石斑魚",
  scope: "city",
  region: "高雄市",
  trade_date: "2026-10-22",
  price_per_kg: 100,
  price_per_taijin: 60,
  is_aquaculture: false,
  source: "農業部漁產品交易行情",
  source_url: "https://example.com/market",
  fetched_at: "2026-10-22T00:00:00.000Z",
  quality: "official",
  history: []
};

let aiReply = null;
const marketPaths = [];

const ai = await setupAiTest({
  user: USER_CITY,
  handle: async function (path) {
    if (path === "/api/ai/reply") return { data: aiReply };
    if (path.indexOf("/api/market/prices") === 0 || path.indexOf("/api/market/quote") === 0) {
      marketPaths.push(path);
      return { data: MARKET };
    }
    throw new Error("unexpected path: " + path);
  }
});

const store = ai.store;
const flow = ai.flow;

const DRAFT = {
  fish_species: "鬼頭刀",
  species_code: 2101,
  quantity: 2,
  condition: "放血冰鎮",
  photo_url: "/uploads/a.jpg",
  price: 3000,
  price_per_taijin: null
};

function listingReply(overrides) {
  return {
    handled: true,
    intent: "SELL",
    slots: {},
    listing: Object.assign({
      reply_text: null,
      corrections: [],
      draft_changes: {},
      correction_history: [],
      protected_names: [],
      condition_proposal: null,
      next_action: "ask"
    }, overrides || {}),
    reply_text: null,
    sources: [],
    tool_results: {}
  };
}

test.beforeEach(function () {
  ai.reset();
  aiReply = { handled: false };
  marketPaths.length = 0;
});

test("魚種改變時重設 market_quoted 並顯示新魚種行情卡", async function () {
  aiReply = listingReply({
    reply_text: "好的，魚種改成石斑魚。\n請問整批要賣多少錢？（也可以一併說每台斤價格）",
    draft_changes: { fish_species: "石斑魚", species_code: 2201 },
    next_action: "show_market_card"
  });
  store.update({
    room: {
      id: "conv_1",
      type: "assistant",
      context: { mode: "listing", draft: DRAFT, last_cards: [], market_quoted: true }
    }
  });

  await flow.submitText("石斑魚");

  assert.equal(marketPaths.length, 1);
  assert.match(marketPaths[0], /code=2201/);
  const card = store.state.messages.find(function (message) {
    return message.sender_id === "ai" && message.card && message.card.type === "market_quote";
  });
  assert.ok(card);
  assert.equal(card.card.species_code, 2201);
  assert.equal(store.state.room.context.market_quoted, true);
});

test("重述同一個魚種時不重設行情卡，也不重查行情", async function () {
  aiReply = listingReply({
    reply_text: "好的，已更新尾數。",
    draft_changes: { fish_species: "鬼頭刀", quantity: 3 }
  });
  store.update({
    room: {
      id: "conv_1",
      type: "assistant",
      context: { mode: "listing", draft: DRAFT, last_cards: [], market_quoted: true }
    }
  });

  await flow.submitText("鬼頭刀 3尾");

  assert.deepEqual(marketPaths, []);
  assert.equal(store.state.room.context.market_quoted, true);
});

test("已顯示過行情卡時不再重複查行情或顯示卡片", async function () {
  aiReply = listingReply({ reply_text: "目前行情如下。", next_action: "show_market_card" });
  store.update({
    room: {
      id: "conv_1",
      type: "assistant",
      context: { mode: "listing", draft: DRAFT, last_cards: [], market_quoted: true }
    }
  });

  await flow.submitText("2尾");

  assert.deepEqual(marketPaths, []);
  assert.equal(store.state.messages.some(function (message) {
    return message.sender_id === "ai" && message.card && message.card.type === "market_quote";
  }), false);
  assert.equal(store.state.room.context.market_quoted, true);
});
