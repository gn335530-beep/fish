/* 預填工具：預設開啟；釣魚建議先預填工具，純天氣／海況改為直回不呼叫模型。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

const ADVICE = "以目前浪高 1.5 公尺與陣風 4 級來看，整體偏適合。";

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

test("預設開啟：釣魚建議直接執行工具，只呼叫模型一次", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  const forecast = c.fakeForecast();
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useJson(c.finalOutput(ADVICE));

  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天適合釣魚嗎？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.equal(data.tool_results.local.city, "新北市");
  assert.ok(data.tool_results.local.weather);
  assert.ok(data.tool_results.local.tide);
  assert.equal(h.calls.length, 1, "只應有一次模型呼叫（省掉工具決策回合）");
  assert.match(data.reply_text, /偏適合/);
  assert.equal(forecast.urls.length, 0);
});

test("純天氣與海況直回不呼叫模型，也不經過預填", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeForecast();
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useJson(c.finalOutput("不該使用"));

  let room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "高雄天氣如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "weather");
  assert.match(data.reply_text, /^高雄市天氣：/);

  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.equal(h.calls.length, 0);
});

test("關閉時釣魚建議維持兩次呼叫（模型先決定工具）", async function () {
  h.reset({ CWA_API_KEY: "test-key", LLM_PREFILL_TOOL: "false" });
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useSequence([
    { tool_calls: [c.conditionsCall("sea")] },
    c.finalChat(ADVICE)
  ]);

  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天適合釣魚嗎？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 2, "關閉時仍是工具決策＋回覆兩次呼叫");
  assert.equal(data.tool_results.local.mode, "sea");
});
