/* 首頁結構：助手區與今日漁獲兩格、單一 h1、四個分頁與真實卡面示範。 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../pages/index.html", import.meta.url), "utf8");
const homeDir = new URL("../assets/js/pages/", import.meta.url);

function fileLines(name) {
  return fs.readFileSync(new URL(name, homeDir), "utf8").split(/\r?\n/).length;
}

function textOf(value) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

test("首頁低於 200 行，只有助手區與今日漁獲兩格", function () {
  assert.ok(html.split(/\r?\n/).length < 200);
  assert.equal((html.match(/<section\b/g) || []).length, 2);
  assert.ok(html.indexOf('id="assistant"') < html.indexOf('id="today-catch"'));
});

test("首頁只有一個 h1，文字是 AI 上架小幫手", function () {
  const headings = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
  assert.equal(headings.length, 1);
  assert.equal(textOf(headings[0]), "AI 上架小幫手");
});

test("首頁沒有 hero、平台時間軸或評價示範，也不再載入評價樣式", function () {
  assert.doesNotMatch(html, /class="hero/);
  assert.doesNotMatch(html, /class="timeline|class="tl__/);
  assert.doesNotMatch(html, /review-demo/);
  assert.doesNotMatch(html, /reviews\.css/);
});

test("四個分頁順序正確，預設上架工具為選取狀態", function () {
  const modes = (html.match(/data-mode="[^"]+"/g) || []).map(function (attr) {
    return attr.slice('data-mode="'.length, -1);
  });
  assert.deepEqual(modes, ["listing", "find", "market", "weather"]);
  assert.match(html, /id="ha-tab-listing"[^>]*aria-selected="true"[^>]*data-mode="listing"/);
  assert.equal((html.match(/aria-selected="true"/g) || []).length, 1);
  assert.match(html, /aria-labelledby="ha-tab-listing"/);
  assert.equal((html.match(/aria-controls="ha-panel"/g) || []).length, 4);
});

test("示範面板標題、範例標示與 CTA 存在", function () {
  assert.match(html, /id="ha-panel"[^>]*role="tabpanel"/);
  assert.match(html, /<div class="ha-chat__title"><b>AI 上架小幫手<\/b><span id="ha-status">上架工具<\/span><\/div>/);
  assert.match(html, /class="ha-chat__tag">範例</);
  assert.match(html, /id="ha-cta"/);
  assert.match(html, />用這個問題開始/);
});

test("首頁助手模組與內容資料都低於 200 行", function () {
  assert.ok(fileLines("home-assistant.js") < 200);
  assert.ok(fileLines("home-assistant-content.js") < 200);
});

test("示範使用真正的訊息氣泡與商品、草稿、行情卡 renderer", async function () {
  globalThis.window = { HaisenAPI: { BASE: "http://api.test" } };
  const content = await import("../assets/js/pages/home-assistant-content.js");

  assert.equal(content.DEFAULT_MODE, "listing");
  assert.deepEqual(Object.keys(content.MODES), ["listing", "find", "market", "weather"]);

  const listing = content.MODES.listing.html();
  assert.match(listing, /fm-msg--me/);
  assert.match(listing, /fm-msg--other/);
  assert.match(listing, /fm-card--draft/);
  assert.match(listing, /尚未上架/);
  assert.match(listing, /確認上架/);
  assert.match(listing, /資料都齊了，請確認內容後按『確認上架』。/);

  const find = content.MODES.find.html();
  assert.match(find, /澎湖縣找到 1 個商品。/);
  assert.match(find, /fm-card--product/);

  const market = content.MODES.market.html();
  assert.match(market, /fm-card--market/);
  assert.equal((market.match(/fm-msg__text/g) || []).length, 1);

  const weather = content.MODES.weather.html();
  ["天氣", "海況", "潮汐", "釣魚建議"].forEach(function (label) {
    assert.match(weather, new RegExp(label));
  });
  assert.doesNotMatch(weather, /fm-card/);

  ["listing", "find", "market", "weather"].forEach(function (mode) {
    assert.ok(content.MODES[mode].prompt, mode + " 應有 CTA 範例問題");
  });
});
