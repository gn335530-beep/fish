/* LLM 關閉時的縣市／海域追問：回答只暫存於目前助手房，之後仍可直回。 */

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
  h.reset({ LLM_ENABLED: false, CWA_API_KEY: "test-key" });
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
  buyerCity = (await findById("users", 2)).city;
  await patch("users", 2, { city: "" });
});
test.afterEach(async function () {
  await patch("users", 2, { city: buyerCity || "新北市" });
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});

test("LLM 關閉時回答縣市得到已記住，再問天氣仍直回且不寫回個人設定", async function () {
  const forecast = c.fakeForecast();
  const room = await h.createRoom(tokens.buyer);

  let message = await h.sendUser(room.id, "今天天氣如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "你所在的縣市是哪裡？");

  message = await h.sendUser(room.id, "高雄市");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /已記住你在高雄市/);
  assert.equal(data.error_code, null);
  assert.equal((await findById("users", 2)).city, "");
  assert.equal(regionStore.cityOf(room.id), "高雄市");

  message = await h.sendUser(room.id, "今天天氣如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /^高雄市天氣：/);
  assert.equal(data.tool_results.local.city, "高雄市");
  assert.equal(h.calls.length, 0);
  assert.equal(forecast.urls.length, 1);
});

test("LLM 關閉時回答海域得到已記住，再問海況仍直回", async function () {
  await patch("users", 2, { city: "台北市" });
  const upstream = c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);

  let message = await h.sendUser(room.id, "今天海況如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "你想問哪個海域？");
  assert.equal(upstream.urls.length, 0);

  message = await h.sendUser(room.id, "北部海面");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /已記住/);
  assert.match(data.reply_text, /臺灣北部海面/);
  assert.equal(data.error_code, null);
  assert.equal((await findById("users", 2)).city, "台北市");

  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.sea_area, "臺灣北部海面");
  assert.match(data.reply_text, /^臺灣北部海面海況：/);
  assert.equal(h.calls.length, 0);
  assert.ok(upstream.urls.length > 0);
});

test("缺少金鑰時回答縣市也得到確認，不呼叫模型", async function () {
  h.reset({ GEMINI_API_KEY: null, CWA_API_KEY: "test-key" });
  c.fakeForecast();
  const room = await h.createRoom(tokens.buyer);

  let message = await h.sendUser(room.id, "今天天氣如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.reply_text, "你所在的縣市是哪裡？", JSON.stringify(data));

  message = await h.sendUser(room.id, "高雄市");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /已記住你在高雄市/);
  assert.equal(data.error_code, null);
  assert.equal(h.calls.length, 0);
});

test("等待縣市回答不會讓平台問題變成可直回", async function () {
  const room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "今天天氣如何？");
  await h.reply(room.id, message.id);

  message = await h.sendUser(room.id, "我要賣魚");
  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, false, JSON.stringify(data));
  assert.equal(data.error_code, "LLM_DISABLED");
  assert.equal(h.calls.length, 0);
});

test("沒有等待回答時，只送縣市維持靜默 fallback", async function () {
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄市");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, false, JSON.stringify(data));
  assert.equal(data.error_code, "LLM_DISABLED");
  assert.equal(h.calls.length, 0);
});
