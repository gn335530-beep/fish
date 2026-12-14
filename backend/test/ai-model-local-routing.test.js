/* 口語海況：海上情況、海象、浪大／浪高／浪小都走在地直回；口語天氣仍由模型判斷。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const { findById, patch } = require("../lib/store");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

const PHRASES = ["今天海上情況如何？", "海象如何？", "浪大嗎？", "浪高嗎？", "浪小嗎？"];

let buyerCity = "";

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
  buyerCity = (await findById("users", 2)).city;
});
test.afterEach(async function () {
  await patch("users", 2, { city: buyerCity || "新北市" });
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});

test("五種口語海況都直回完整海況，不呼叫模型", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  for (const text of PHRASES) {
    const room = await h.createRoom(tokens.buyer);
    const message = await h.sendUser(room.id, text);
    const data = (await h.reply(room.id, message.id)).body.data;

    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.equal(data.tool_results.local.mode, "sea", text);
    assert.match(data.reply_text, /^臺灣北部海面海況：/, text);
    assert.match(data.reply_text, /浪高：1\.5 公尺/, text);
    assert.match(data.reply_text, /當日滿潮：09:12、21:30/, text);
    assert.equal(h.calls.length, 0, text);
  }
});

test("口語海況沒有縣市時先反問縣市，不呼叫模型或上游", async function () {
  await patch("users", 2, { city: "" });
  const upstream = c.fakeOpenMeteo();
  for (const text of PHRASES) {
    const room = await h.createRoom(tokens.buyer);
    const message = await h.sendUser(room.id, text);
    const data = (await h.reply(room.id, message.id)).body.data;

    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.equal(data.reply_text, "你所在的縣市是哪裡？", text);
  }
  assert.equal(h.calls.length, 0);
  assert.equal(upstream.urls.length, 0);
});

test("口語海況在內陸縣市時反問海域，不呼叫模型或上游", async function () {
  await patch("users", 2, { city: "台北市" });
  const upstream = c.fakeOpenMeteo();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "浪大嗎？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "你想問哪個海域？");
  assert.equal(h.calls.length, 0);
  assert.equal(upstream.urls.length, 0);
});

test("口語海況訊息中的明確縣市優先", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄海上情況如何？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.city, "高雄市");
  assert.equal(data.tool_results.local.sea_area, "臺灣海峽南部");
  assert.match(data.reply_text, /^臺灣海峽南部海況：/);
  assert.equal(h.calls.length, 0);
});

test("口語海況訊息中的明確海域優先", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "臺灣海峽南部浪大嗎？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.sea_area, "臺灣海峽南部");
  assert.match(data.reply_text, /^臺灣海峽南部海況：/);
  assert.equal(h.calls.length, 0);
});

test("口語天氣仍由模型自行呼叫在地工具並用設定縣市", async function () {
  c.fakeForecast();
  h.useSequence([
    { tool_calls: [c.conditionsCall("weather")] },
    c.finalChat("新北市今天多雲，現在 27°C。\n今天 26–31°C，降雨機率 40%，東南風 3 級。")
  ]);
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天外面狀況如何？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "weather");
  assert.equal(data.tool_results.local.city, "新北市");
  assert.doesNotMatch(data.reply_text, /浪|海況|潮汐/);
  assert.equal(h.calls.length, 2);
});
