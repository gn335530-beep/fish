/* 工具結果卡片：CHAT 行情卡與 WEB 資料來源卡。 */

import test from "node:test";
import assert from "node:assert/strict";
import { USER_CITY, setupAiTest } from "./ai-fixtures.js";

let aiReply = null;
let marketReplyData = null;

const ai = await setupAiTest({
  user: USER_CITY,
  handle: async function (path) {
    if (path === "/api/ai/reply") return { data: aiReply };
    if (path.indexOf("/api/market/prices") === 0) return { data: marketReplyData };
    throw new Error("unexpected path: " + path);
  }
});

const store = ai.store;
const flow = ai.flow;
const assistantView = await import("../assets/js/demo/views/assistant.js");

function marketToolResult() {
  return {
    found: true,
    species_code: 2201,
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
}

test.beforeEach(function () {
  ai.reset();
  aiReply = { handled: false };
  marketReplyData = null;
});

test("CHAT 有行情工具結果時，文字後附既有行情卡", async function () {
  aiReply = {
    handled: true,
    intent: "CHAT",
    reply_text: "石斑魚今天有行情。",
    slots: {},
    sources: [],
    tool_results: {
      market: marketToolResult()
    }
  };

  await flow.submitText("石斑跟黑鯛哪個比較貴");
  const html = assistantView.renderAssistant();
  assert.match(html, /行情卡/);
  assert.match(html, />石斑魚<\/b>/);
  assert.match(html, /60/);
});

test("CHAT 行情卡顯示模型抽出的查詢魚名，官方全名放在 title", async function () {
  const market = Object.assign(marketToolResult(), {
    species_code: 2191,
    official_name: "龍尖、青嘴"
  });
  aiReply = {
    handled: true,
    intent: "CHAT",
    reply_text: "青嘴和龍尖是同一種魚。",
    slots: { fish_species: "青嘴", species_code: 2191 },
    sources: [],
    tool_results: { market: market }
  };

  await flow.submitText("青嘴跟龍尖是同一種魚嗎");
  const html = assistantView.renderAssistant();
  assert.match(html, /行情卡/);
  assert.match(html, />青嘴<\/b>/);
  assert.match(html, /title="官方名稱：龍尖、青嘴"/);
});

test("CHAT 數字 slot 不當魚名，卡片顯示官方名稱", async function () {
  const market = Object.assign(marketToolResult(), {
    species_code: 2191,
    official_name: "龍尖、青嘴"
  });
  aiReply = {
    handled: true,
    intent: "CHAT",
    reply_text: "青嘴今天有行情。",
    slots: { fish_species: "2191" },
    sources: [],
    tool_results: { market: market }
  };

  await flow.submitText("2191 是哪一種魚");
  const html = assistantView.renderAssistant();
  assert.match(html, /行情卡/);
  assert.match(html, />龍尖、青嘴<\/b>/);
  assert.doesNotMatch(html, />2191<\/b>/);
});

test("MARKET 回合有代碼 slot 但沒有名稱 slot 時，卡片仍顯示使用者說的魚名", async function () {
  marketReplyData = Object.assign(marketToolResult(), {
    species_code: 2191,
    official_name: "龍尖、青嘴"
  });
  aiReply = {
    handled: true,
    intent: "MARKET",
    reply_text: "",
    slots: { species_code: 2191 },
    sources: [],
    tool_results: {}
  };

  await flow.submitText("青嘴 2191 多少錢");
  const html = assistantView.renderAssistant();
  assert.match(html, />青嘴<\/b>/);
  assert.match(html, /title="官方名稱：龍尖、青嘴"/);
});

test("CHAT 回答不產生資料來源卡", async function () {
  aiReply = {
    handled: true,
    intent: "CHAT",
    reply_text: "吳郭魚肉質細緻。",
    slots: {},
    sources: [],
    tool_results: {}
  };

  await flow.submitText("吳郭魚口感如何");
  const html = assistantView.renderAssistant();
  assert.doesNotMatch(html, /資料來源/);
});

test("WEB 回合有行情工具結果時仍附行情卡", async function () {
  aiReply = {
    handled: true,
    intent: "WEB",
    reply_text: "石斑魚今天有行情。",
    slots: { fish_species: "石斑" },
    sources: [{ title: "中央氣象署", url: "https://www.cwa.gov.tw/a" }],
    tool_results: { market: marketToolResult() }
  };

  await flow.submitText("今天天氣如何，順便說石斑");
  const html = assistantView.renderAssistant();
  assert.match(html, /行情卡/);
  assert.match(html, />石斑<\/b>/);
  assert.match(html, /資料來源/);
});

test("WEB 回覆寫入資料來源卡，最多三個連結", async function () {
  aiReply = {
    handled: true,
    intent: "WEB",
    reply_text: "今天多雲短暫雨。",
    slots: {},
    sources: [
      { title: "中央氣象署", url: "https://www.cwa.gov.tw/a" },
      { title: "惡意", url: "javascript:alert(1)" },
      { title: "新聞", url: "https://example.com/b" },
      { title: "第二新聞", url: "https://example.com/c" },
      { title: "多餘來源", url: "https://example.com/d" }
    ],
    tool_results: {}
  };

  await flow.submitText("今天天氣如何");
  const html = assistantView.renderAssistant();
  assert.match(html, /資料來源/);
  assert.match(html, /中央氣象署/);
  assert.doesNotMatch(html, /javascript:/);
  assert.doesNotMatch(html, /多餘來源/);
  assert.equal((html.match(/<a /g) || []).length, 3);
});
