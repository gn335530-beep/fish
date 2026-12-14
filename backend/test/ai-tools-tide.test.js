/* 潮汐直回：CWA 資料、滿乾潮時間、缺金鑰／無資料／逾時與天氣邊界。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const places = require("../lib/conditions/places");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset();
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});
test.afterEach(async function () {
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});

test("每個海域都有代表潮位站", function () {
  ["臺灣北部海面", "臺灣海峽北部", "臺灣海峽南部", "臺灣東北部海面",
    "臺灣東部海面", "臺灣東南部海面", "澎湖海面", "金門海面", "馬祖海面", "巴士海峽"]
    .forEach(function (area) {
      const station = places.tideStationForSea(area);
      assert.ok(station && station.location, area + " 缺少潮位站");
    });
  assert.equal(places.tideStationForSea("臺灣海峽南部").location, "高雄市鼓山區");
});

test("海況直回加入當日滿乾潮，並使用對應潮位站", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  const sea = c.fakeOpenMeteo();
  const tide = c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 0);
  assert.match(data.reply_text, /當日滿潮：09:12、21:30/);
  assert.match(data.reply_text, /當日乾潮：03:05、15:20/);
  const local = data.tool_results.local;
  assert.equal(local.tide.today.high.length, 2);
  assert.equal(local.tide.today.high[0].time, "09:12");
  assert.equal(local.tide.today.low[0].time, "03:05");
  assert.equal(local.tide.tomorrow.high[0].time, "10:20");
  assert.equal(local.errors.tide, null);
  assert.equal(sea.urls.length, 2);
  assert.equal(tide.urls.length, 1);
  const decoded = decodeURIComponent(tide.urls[0]);
  assert.match(decoded, /F-A0021-001/);
  assert.match(decoded, /Authorization=test-key/);
  assert.match(decoded, /locationName=基隆市中正區/);
});

test("缺少 CWA_API_KEY 時不呼叫潮汐，海況仍可直回且標記潮汐暫無資料", async function () {
  const tide = c.fakeTide();
  c.fakeOpenMeteo();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天海況如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.tide, null);
  assert.equal(data.tool_results.local.errors.tide, "NOT_CONFIGURED");
  assert.equal(data.tool_results.local.marine.wave_height_m, 1.5);
  assert.equal(tide.urls.length, 0);
  assert.equal((data.reply_text.match(/潮汐暫無資料/g) || []).length, 1);
});

test("潮汐無資料或逾時時標記原因，不編造時間", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  let tide = c.fakeTide({ payload: { records: { TideForecasts: [] } } });
  let room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "今天海況如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.tide, null);
  assert.equal(data.tool_results.local.errors.tide, "NO_DATA");
  assert.equal((data.reply_text.match(/潮汐暫無資料/g) || []).length, 1);
  assert.equal(tide.urls.length, 2);

  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  tide = c.fakeTide({ error: c.timeoutError() });
  room = await h.createRoom(tokens.buyer);
  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.tide, null);
  assert.equal(data.tool_results.local.errors.tide, "UPSTREAM_TIMEOUT");
  assert.equal((data.reply_text.match(/潮汐暫無資料/g) || []).length, 1);
});

test("只問潮汐也直回海況包並取得滿乾潮，不呼叫模型", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天潮汐幾點？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.equal(data.tool_results.local.tide.today.high[0].time, "09:12");
  assert.ok(data.tool_results.local.marine);
  assert.ok(data.tool_results.local.weather);
  assert.match(data.reply_text, /當日滿潮：09:12、21:30/);
  assert.equal(h.calls.length, 0);
});

test("天氣問題不查潮汐，也不回傳 tide 欄位", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  const openMeteoState = c.fakeOpenMeteo();
  const forecast = c.fakeForecast();
  const tide = c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天天氣如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.tide, undefined);
  assert.equal(openMeteoState.urls.length, 0);
  assert.equal(forecast.urls.length, 1);
  assert.equal(tide.urls.length, 0);
});
