/* 上架回覆順序：行情卡先於價格、market_quoted 更新、提前給價直接接草稿卡。 */

import test from "node:test";
import assert from "node:assert/strict";
import { USER_CITY, setupAiTest } from "./ai-fixtures.js";

const MARKET = {
  found: true,
  species_code: 2101,
  species_name: "鬼頭刀",
  official_name: "鬼頭刀",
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
let marketReply = MARKET;
let marketError = null;
const marketPaths = [];

const ai = await setupAiTest({
  user: USER_CITY,
  handle: async function (path) {
    if (path === "/api/ai/reply") return { data: aiReply };
    if (path.indexOf("/api/market/prices") === 0 || path.indexOf("/api/market/quote") === 0) {
      marketPaths.push(path);
      if (marketError) throw marketError;
      return { data: marketReply };
    }
    throw new Error("unexpected path: " + path);
  }
});

const store = ai.store;
const flow = ai.flow;
const assistantView = await import("../assets/js/demo/views/assistant.js");
const { DRAFT_CONFIRM } = await import("../assets/js/demo/ai/prompts.js");

function draft(overrides) {
  return Object.assign({
    fish_species: "鬼頭刀",
    species_code: 2101,
    quantity: 2,
    condition: "放血冰鎮",
    photo_url: "/uploads/a.jpg",
    price: null,
    price_per_taijin: null
  }, overrides || {});
}

function listingContext(draftValue, extra) {
  return Object.assign({ mode: "listing", draft: draftValue, last_cards: [], market_quoted: false }, extra || {});
}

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

function setRoom(context) {
  store.update({ room: { id: "conv_1", type: "assistant", context: context } });
}

function aiMessages() {
  return store.state.messages.filter(function (message) {
    return message.sender_id === "ai";
  });
}

test.beforeEach(function () {
  ai.reset();
  aiReply = { handled: false };
  marketReply = MARKET;
  marketError = null;
  marketPaths.length = 0;
});

test("行情卡排在價格問題之前，顯示後 market_quoted 為 true", async function () {
  aiReply = listingReply({
    reply_text: "請問整批要賣多少錢？（也可以一併說每台斤價格）",
    next_action: "show_market_card"
  });
  setRoom(listingContext(draft()));

  await flow.submitText("2尾");

  const messages = aiMessages();
  assert.equal(messages.length, 2);
  assert.equal(messages[0].card && messages[0].card.type, "market_quote");
  assert.match(messages[1].text, /整批要賣多少錢/);
  assert.equal(store.state.room.context.market_quoted, true);
});

test("查無行情時先顯示暫無行情再問價，仍算完成行情階段", async function () {
  marketReply = { found: false, reason: "NO_TRADE_DATA" };
  aiReply = listingReply({
    reply_text: "請問整批要賣多少錢？（也可以一併說每台斤價格）",
    next_action: "show_market_card"
  });
  setRoom(listingContext(draft()));

  await flow.submitText("2尾");

  const messages = aiMessages();
  assert.equal(messages[0].type, "text");
  assert.match(messages[0].text, /暫無行情/);
  assert.match(messages[1].text, /整批要賣多少錢/);
  assert.equal(store.state.room.context.market_quoted, true);
});

test("行情查詢失敗時先顯示暫無行情再問價，仍算完成行情階段", async function () {
  marketError = new Error("upstream down");
  aiReply = listingReply({
    reply_text: "請問整批要賣多少錢？（也可以一併說每台斤價格）",
    next_action: "show_market_card"
  });
  setRoom(listingContext(draft()));

  await flow.submitText("2尾");

  const messages = aiMessages();
  assert.match(messages[0].text, /暫無行情/);
  assert.match(messages[1].text, /整批要賣多少錢/);
  assert.equal(store.state.room.context.market_quoted, true);
});

test("提前給價且行情卡未顯示時，卡後直接出草稿卡且不重問價格", async function () {
  aiReply = listingReply({ reply_text: "好的，整批 3000 元。", next_action: "show_market_card" });
  setRoom(listingContext(draft({ price: 3000 })));

  await flow.submitText("整批3000");

  const messages = aiMessages();
  const types = messages.map(function (message) {
    return message.card ? message.card.type : "text";
  });
  assert.deepEqual(types, ["market_quote", "text", "text", "draft"]);
  assert.equal(messages[2].text, DRAFT_CONFIRM);
  assert.doesNotMatch(messages[1].text, /多少錢/);
  assert.equal(store.state.room.context.market_quoted, true);
});

test("全部欄位完成且行情卡已顯示時，草稿卡含確認上架", async function () {
  aiReply = listingReply({
    reply_text: "價格已記錄。\n資料都齊了，請確認內容後按「確認上架」。",
    next_action: "show_draft_card"
  });
  setRoom(listingContext(draft({ price: 3000 }), { market_quoted: true }));

  await flow.submitText("整批3000");

  assert.match(assistantView.renderAssistant(), /確認上架/);
  assert.match(assistantView.renderAssistant(), /取消上架/);
});

test("只改尾數時不重設行情卡狀態", async function () {
  aiReply = listingReply({ reply_text: "好的，已更新尾數。", draft_changes: { quantity: 3 } });
  setRoom(listingContext(draft({ price: 3000 }), { market_quoted: true }));

  await flow.submitText("3尾");

  assert.equal(store.state.room.context.market_quoted, true);
});
