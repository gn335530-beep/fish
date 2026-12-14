/* 天氣直回：中央氣象署預報與觀測、明確縣市、缺值、失敗與缺金鑰。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const { findById, patch } = require("../lib/store");
const cwaForecast = require("../lib/conditions/cwa-forecast");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

let buyerCity = "";

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  cwaForecast.resetFetcher();
  regionStore.clear();
  buyerCity = (await findById("users", 2)).city;
});
test.afterEach(async function () {
  await patch("users", 2, { city: buyerCity || "新北市" });
  cwaForecast.resetFetcher();
  regionStore.clear();
});

test("縣市天氣直接回覆，含觀測氣溫、今日高低溫、降雨與風，不呼叫模型", async function () {
  const upstream = c.fakeForecast();
  h.useJson({ intent: "CHAT", slots: {}, reply_text: "不該使用", sources: [], tool_results: {} });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.intent, "CHAT");
  assert.equal(h.calls.length, 0);
  assert.match(data.reply_text, /^高雄市天氣：/);
  assert.match(data.reply_text, /目前氣溫：27°C（觀測時間：\d{4}-\d{2}-\d{2} \d{2}:\d{2}）/);
  assert.match(data.reply_text, /今日高低溫：31–26°C/);
  assert.match(data.reply_text, /降雨機率：40%/);
  assert.doesNotMatch(data.reply_text, /浪|海況|潮汐|滿潮|乾潮/);

  const local = data.tool_results.local;
  assert.equal(local.mode, "weather");
  assert.equal(local.city, "高雄市");
  assert.equal(local.weather.current_temperature_c, 27);
  assert.equal(local.weather.current_weather_text, "多雲");
  assert.equal(local.weather.today.high_c, 31);
  assert.equal(local.weather.today.low_c, 26);
  assert.equal(local.weather.today.rain_probability, 40);
  assert.equal(local.weather.today.wind_direction_text, "東南");
  assert.equal(local.weather.today.wind_scale, 3);
  assert.equal(local.weather.days.length, 7);
  assert.equal(local.weather.marine, undefined);
  assert.equal(local.observation.temperature_c, 27);
  assert.match(local.observation.station_name, /高雄市/);
  assert.equal(local.observation_error, null);

  assert.equal(upstream.urls.length, 1);
  assert.match(upstream.urls[0], /F-D0047-091/);
  assert.match(upstream.urls[0], /LocationName=%E9%AB%98%E9%9B%84%E5%B8%82/);
  assert.equal(upstream.observation.urls.length, 1);
  assert.match(upstream.observation.urls[0], /O-A0001-001/);
});

test("目前氣溫欄位為 null 時，直回標示目前氣溫暫無資料且只出現一次", async function () {
  c.fakeForecast({ observation: { error: c.timeoutError() } });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal((data.reply_text.match(/目前氣溫暫無資料/g) || []).length, 1);
  assert.doesNotMatch(data.reply_text, /目前氣溫：目前氣溫/);
  assert.equal(data.tool_results.local.weather.current_temperature_c, null);
  assert.equal(data.tool_results.local.observation, null);
  assert.equal(data.tool_results.local.observation_error, "UPSTREAM_TIMEOUT");
});

test("訊息中的明確縣市優先於設定縣市，並以中央氣象署的臺北市名稱查詢", async function () {
  const upstream = c.fakeForecast({ city: "臺北市" });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "台北今天天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.city, "台北市");
  assert.ok(data.tool_results.local.weather);
  assert.match(data.reply_text, /^台北市天氣：/);
  assert.match(upstream.urls[0], /LocationName=%E8%87%BA%E5%8C%97%E5%B8%82/);
});

test("沒有縣市時天氣問題先反問，不呼叫 CWA 或模型", async function () {
  await patch("users", 2, { city: "" });
  const state = c.fakeForecast();
  h.useJson({ intent: "CHAT", slots: {}, reply_text: "不該呼叫", sources: [], tool_results: {} });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "你所在的縣市是哪裡？");
  assert.equal(h.calls.length, 0);
  assert.equal(state.urls.length, 0);
  assert.equal(state.observation.urls.length, 0);
});

test("預報逾時、5xx 或格式錯誤時說查不到，不呼叫 Open-Meteo", async function () {
  const openMeteo = require("../lib/conditions/open-meteo");
  for (const options of [
    { error: c.timeoutError() },
    { error: Object.assign(new Error("bad"), { reason: "UPSTREAM_UNAVAILABLE" }) },
    { payload: { records: {} } }
  ]) {
    h.reset({ CWA_API_KEY: "test-key" });
    const sea = { urls: [] };
    openMeteo.setFetcher(async function (url) {
      sea.urls.push(url);
      throw new Error("Open-Meteo must not be called");
    });
    const state = c.fakeForecast(options);
    const room = await h.createRoom(tokens.buyer);
    const message = await h.sendUser(room.id, "高雄天氣如何？");
    const data = (await h.reply(room.id, message.id)).body.data;

    assert.equal(data.handled, true, JSON.stringify(data));
    assert.equal(data.reply_text, "查不到即時天氣，請稍後再試。");
    assert.doesNotMatch(data.reply_text, /\d/);
    assert.equal(state.urls.length, 1);
    assert.equal(sea.urls.length, 0);
    assert.equal(h.calls.length, 0);
  }
  openMeteo.resetFetcher();
});

test("缺少 CWA_API_KEY 時說查不到，不呼叫任何氣象端點", async function () {
  h.reset();
  const openMeteo = require("../lib/conditions/open-meteo");
  const state = c.fakeForecast();
  const sea = { urls: [] };
  openMeteo.setFetcher(async function (url) {
    sea.urls.push(url);
    throw new Error("Open-Meteo must not be called");
  });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄天氣如何？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "查不到即時天氣，請稍後再試。");
  assert.equal(state.urls.length, 0);
  assert.equal(state.observation.urls.length, 0);
  assert.equal(sea.urls.length, 0);
  openMeteo.resetFetcher();
});
