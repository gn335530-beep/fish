/* 在地直回（API）：天氣／海況／潮汐不呼叫模型，缺資料與 LLM 關閉仍可查。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const { findById, patch } = require("../lib/store");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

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

test("海況直回完整資料、不呼叫 provider，並附 tool_results.local", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useJson({ intent: "CHAT", slots: {}, reply_text: "不該使用", sources: [], tool_results: {} });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.intent, "CHAT");
  assert.deepEqual(data.slots, {});
  assert.equal(data.error_code, null);
  assert.equal(data.retryable, false);
  assert.equal(h.calls.length, 0);
  assert.equal(data.reply_text, [
    "臺灣北部海面海況：",
    "浪高：1.5 公尺",
    "浪向：西南",
    "浪週期：6 秒",
    "海溫：27°C",
    "風速陣風：風速 12 公里／小時（3 級），陣風 20 公里／小時（4 級）",
    "該海域天氣：多雲",
    "當日滿潮：09:12、21:30",
    "當日乾潮：03:05、15:20"
  ].join("\n"));
  const local = data.tool_results.local;
  assert.equal(local.mode, "sea");
  assert.equal(local.sea_area, "臺灣北部海面");
  assert.equal(local.tide.today.high[0].time, "09:12");
});

test("只問潮汐也直回海況包與滿乾潮，不呼叫 provider", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天潮汐幾點？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 0);
  assert.equal(data.tool_results.local.mode, "sea");
  assert.match(data.reply_text, /當日滿潮：09:12、21:30/);
  assert.match(data.reply_text, /當日乾潮：03:05、15:20/);
});

test("天氣直回含觀測氣溫與觀測時間，不呼叫 provider", async function () {
  c.fakeForecast();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 0);
  assert.match(data.reply_text, /^高雄市天氣：\n/);
  assert.match(data.reply_text, /目前氣溫：27°C（觀測時間：\d{4}-\d{2}-\d{2} \d{2}:\d{2}）/);
  assert.match(data.reply_text, /天氣現象：多雲/);
  assert.match(data.reply_text, /今日高低溫：31–26°C/);
  assert.match(data.reply_text, /降雨機率：40%/);
  assert.match(data.reply_text, /風速風向：西南風，8 公里／小時（2 級）/);
  assert.equal(data.tool_results.local.mode, "weather");
  assert.equal(data.tool_results.local.marine, undefined);
  assert.equal(data.tool_results.local.tide, undefined);
});

test("沒有縣市時先反問，不呼叫模型或上游", async function () {
  await patch("users", 2, { city: "" });
  const state = c.fakeForecast();
  const room = await h.createRoom(tokens.buyer);

  for (const text of ["今天天氣如何？", "今天海況如何？", "今天潮汐如何？"]) {
    const message = await h.sendUser(room.id, text);
    const data = (await h.reply(room.id, message.id)).body.data;
    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.equal(data.reply_text, "你所在的縣市是哪裡？", text);
  }
  assert.equal(h.calls.length, 0);
  assert.equal(state.urls.length, 0);
});

test("內陸縣市問海況時反問海域，不呼叫模型或上游", async function () {
  await patch("users", 2, { city: "台北市" });
  const upstream = c.fakeOpenMeteo();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "你想問哪個海域？");
  assert.equal(h.calls.length, 0);
  assert.equal(upstream.urls.length, 0);
});

test("訊息中的明確縣市與海域優先，不呼叫 provider", async function () {
  c.fakeOpenMeteo();
  let room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "高雄天氣如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.tool_results.local.city, "高雄市");
  assert.match(data.reply_text, /^高雄市天氣：/);

  message = await h.sendUser(room.id, "臺灣海峽南部浪況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.tool_results.local.sea_area, "臺灣海峽南部");
  assert.match(data.reply_text, /^臺灣海峽南部海況：/);
  assert.equal(h.calls.length, 0);
});

test("LLM 關閉或缺少金鑰時，天氣與海況仍直回", async function () {
  h.reset({ LLM_ENABLED: false, CWA_API_KEY: "test-key" });
  c.fakeForecast();
  c.fakeOpenMeteo();
  c.fakeTide();
  let room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "高雄天氣如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /^高雄市天氣：/);

  h.reset({ GEMINI_API_KEY: null });
  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.equal(h.calls.length, 0);
});

test("LLM 關閉時，非天氣／海況／潮汐問題維持靜默 fallback", async function () {
  h.reset({ LLM_ENABLED: false });
  h.useJson({ intent: "CHAT", slots: {}, reply_text: "不該使用", sources: [], tool_results: {} });
  const room = await h.createRoom(tokens.buyer);

  for (const text of ["東京天氣如何？", "來源", "我要賣魚，今天天氣如何？"]) {
    const message = await h.sendUser(room.id, text);
    const data = (await h.reply(room.id, message.id)).body.data;
    assert.equal(data.handled, false, text + " " + JSON.stringify(data));
    assert.equal(data.error_code, "LLM_DISABLED", text);
  }
  assert.equal(h.calls.length, 0);
});

test("要求來源時直回附後端工具來源", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？有來源嗎？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.sources.length, 3);
  assert.ok(data.sources.some(function (row) { return /Open-Meteo 海況/.test(row.title); }));
  assert.ok(data.sources.some(function (row) { return /潮汐/.test(row.title); }));
  assert.equal(h.calls.length, 0);
  assert.doesNotMatch(data.reply_text, /https?:\/\//);
});
