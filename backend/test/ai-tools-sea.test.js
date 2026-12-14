/* 海況直回：縣市→海域、明確海域、內陸反問、部分資料與天氣邊界。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const { findById, patch } = require("../lib/store");
const openMeteo = require("../lib/conditions/open-meteo");
const places = require("../lib/conditions/places");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

let buyerCity = "";

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset();
  openMeteo.resetFetcher();
  regionStore.clear();
  buyerCity = (await findById("users", 2)).city;
});
test.afterEach(async function () {
  await patch("users", 2, { city: buyerCity || "新北市" });
  openMeteo.resetFetcher();
  regionStore.clear();
});

test("海域別名取最長匹配，避免東北部被當成北部", function () {
  assert.equal(places.seaAreaInText("東北部海面浪況"), "臺灣東北部海面");
  assert.equal(places.seaAreaInText("東南部海面浪況"), "臺灣東南部海面");
  assert.equal(places.seaAreaInText("北部海面浪況"), "臺灣北部海面");
});

test("normalizeSeaArea 不認識的海域名稱回空字串，不擲錯", function () {
  assert.equal(places.normalizeSeaArea("高雄外海"), "");
  assert.equal(places.normalizeSeaArea("臺灣海峽"), "");
  assert.equal(places.normalizeSeaArea("亂寫的海域"), "");
  assert.equal(places.normalizeSeaArea(""), "");
  assert.equal(places.normalizeSeaArea("北部海面"), "臺灣北部海面");
});

test("海況直回縣市主要海域，含浪況、風、天氣與潮汐", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  const upstream = c.fakeOpenMeteo();
  const tide = c.fakeTide();
  h.useJson({ intent: "CHAT", slots: {}, reply_text: "不該使用", sources: [], tool_results: {} });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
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
  assert.equal(local.city, "新北市");
  assert.equal(local.sea_area, "臺灣北部海面");
  assert.equal(local.marine.wave_height_m, 1.5);
  assert.equal(local.marine.wave_direction_text, "西南");
  assert.equal(local.marine.wave_period_s, 6);
  assert.equal(local.marine.sea_temperature_c, 27);
  assert.equal(local.weather.current_wind_scale, 3);
  assert.equal(local.weather.current_wind_gust_scale, 4);
  assert.equal(local.weather.today.rain_probability, 40);
  assert.equal(local.weather.days.length, 7);
  assert.equal(upstream.urls.length, 2);
  assert.match(upstream.urls[0], /marine-api\.open-meteo\.com/);
  assert.match(upstream.urls[1], /api\.open-meteo\.com\/v1\/forecast/);
  assert.equal(tide.urls.length, 1);
});

test("訊息中的明確海域優先，沒有縣市也能直回海況", async function () {
  h.reset();
  await patch("users", 2, { city: "" });
  const upstream = c.fakeOpenMeteo();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "臺灣海峽南部浪況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 0);
  assert.equal(data.tool_results.local.sea_area, "臺灣海峽南部");
  assert.equal(data.tool_results.local.city, null);
  assert.match(data.reply_text, /^臺灣海峽南部海況：/);
  assert.match(upstream.urls[0], /latitude=22\.8/);
  assert.match(upstream.urls[0], /longitude=119\.8/);
});

test("內陸縣市或無法對應海域時先反問，不呼叫模型或 Open-Meteo", async function () {
  await patch("users", 2, { city: "台北市" });
  const upstream = c.fakeOpenMeteo();
  h.useJson({ intent: "CHAT", slots: {}, reply_text: "不該呼叫", sources: [], tool_results: {} });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "你想問哪個海域？");
  assert.equal(h.calls.length, 0);
  assert.equal(upstream.urls.length, 0);
});

test("部分資料缺失時只說缺少項目；兩邊都失敗時明確說查不到", async function () {
  h.reset();
  c.fakeOpenMeteo({ marineError: c.timeoutError() });
  let room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "今天海況如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /海況暫無資料/);
  assert.match(data.reply_text, /該海域天氣：多雲/);
  assert.match(data.reply_text, /潮汐暫無資料/);
  assert.doesNotMatch(data.reply_text, /浪高/);
  assert.equal(data.tool_results.local.marine, null);
  assert.equal(data.tool_results.local.weather.current_weather_text, "多雲");
  assert.equal(data.tool_results.local.errors.marine, "UPSTREAM_TIMEOUT");

  h.reset();
  c.fakeOpenMeteo({ weatherError: c.timeoutError() });
  room = await h.createRoom(tokens.buyer);
  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /天氣暫無資料/);
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.equal(data.tool_results.local.weather, null);
  assert.equal(data.tool_results.local.marine.wave_height_m, 1.5);

  h.reset();
  const state = c.fakeOpenMeteo({ marineError: c.timeoutError(), weatherError: c.timeoutError() });
  room = await h.createRoom(tokens.buyer);
  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "查不到海況與天氣，請稍後再試。\n潮汐暫無資料");
  assert.equal(state.urls.length, 2);
});

test("天氣問題仍只回天氣，不回海況或潮汐", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  const sea = c.fakeOpenMeteo();
  const forecast = c.fakeForecast();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "weather");
  assert.equal(data.tool_results.local.marine, undefined);
  assert.equal(data.tool_results.local.tide, undefined);
  assert.equal(sea.urls.length, 0);
  assert.equal(forecast.urls.length, 1);
  assert.doesNotMatch(data.reply_text, /浪|海況|潮汐/);
});
