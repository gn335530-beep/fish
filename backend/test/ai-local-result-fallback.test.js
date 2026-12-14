/* 在地工具成功後模型失敗：用同一輪結果直回；429 維持重試，不重查上游。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

function localThenError(error) {
  return h.useSequence([
    { tool_calls: [c.conditionsCall("weather", { city: "高雄市" })] },
    error
  ]);
}

async function ask(text) {
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, text || "高雄外面狀況如何？");
  return (await h.reply(room.id, message.id)).body.data;
}

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});
test.afterEach(async function () {
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});

test("在地工具成功後模型逾時，用同輪天氣結果直回且不重查上游", async function () {
  const forecast = c.fakeForecast();
  localThenError(h.providerError({ code: "LLM_TIMEOUT", message: "timeout" }));
  const logs = [];
  const original = console.info;
  console.info = function () { logs.push(Array.prototype.join.call(arguments, " ")); };
  let data;
  try {
    data = await ask();
  } finally {
    console.info = original;
  }

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.intent, "CHAT");
  assert.equal(data.error_code, null);
  assert.equal(data.retryable, false);
  assert.equal(data.tool_results.local.mode, "weather");
  assert.match(data.reply_text, /^高雄市天氣：/);
  assert.match(data.reply_text, /目前氣溫：27°C/);
  assert.equal(h.calls.length, 2);
  assert.equal(forecast.urls.length, 1, "後備不重新查上游");
  const line = logs.find(function (entry) { return entry.indexOf("ai_reply") !== -1; });
  assert.ok(line, "應有 ai_reply log");
  assert.match(line, /"error_code":"LLM_TIMEOUT"/);
});

test("在地工具成功後模型 429 維持可重試，不改用資料後備", async function () {
  const forecast = c.fakeForecast();
  localThenError(h.providerError({ status: 429, message: "quota" }));
  const data = await ask();

  assert.equal(data.handled, false, JSON.stringify(data));
  assert.equal(data.error_code, "LLM_RATE_LIMITED");
  assert.equal(data.retryable, true);
  assert.deepEqual(data.tool_results, {});
  assert.equal(h.calls.length, 2);
  assert.equal(forecast.urls.length, 1);
});
