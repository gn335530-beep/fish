/* 未來天氣：今天／現在直回；明天／後天／這週走模型 7 日預報，失敗不冒充今日。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

async function ask(text) {
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, text);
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

test("今天與現在天氣仍走直回，不呼叫模型", async function () {
  c.fakeForecast();

  for (const text of ["高雄今天天氣如何？", "高雄現在天氣如何？"]) {
    const data = await ask(text);
    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.equal(data.tool_results.local.mode, "weather", text);
    assert.match(data.reply_text, /^高雄市天氣：/, text);
    assert.match(data.reply_text, /目前氣溫：27°C/, text);
    assert.equal(h.calls.length, 0, text);
  }
});

test("明天天氣呼叫模型並使用 7 日預報的隔日資料", async function () {
  c.fakeForecast();
  h.useJson(c.finalOutput("明天有雨，氣溫 30–25°C。"));

  const data = await ask("高雄明天天氣如何？");

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 1);
  assert.equal(data.tool_results.local.mode, "weather");
  assert.equal(data.tool_results.local.weather.days.length, 7);
  assert.equal(data.tool_results.local.weather.days[1].high_c, 30);
  assert.equal(data.tool_results.local.weather.days[1].low_c, 25);
  assert.match(data.reply_text, /明天有雨/);
  assert.match(data.reply_text, /30–25°C/);
});

test("後天與這週天氣也走模型，不套用只含今日的直回格式", async function () {
  for (const text of ["高雄後天天氣如何？", "高雄這週天氣如何？"]) {
    h.reset({ CWA_API_KEY: "test-key" });
    c.fakeForecast();
    h.useJson(c.finalOutput("這週先雨後晴，出門記得帶傘。"));

    const data = await ask(text);

    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.equal(h.calls.length, 1, text);
    assert.equal(data.tool_results.local.mode, "weather", text);
    assert.equal(data.tool_results.local.weather.days.length, 7, text);
    assert.doesNotMatch(data.reply_text, /目前氣溫|今日高低溫/, text);
  }
});

test("未來天氣模型失敗時不拿今日高低溫冒充", async function () {
  const forecast = c.fakeForecast();
  h.useError(h.providerError({ code: "LLM_TIMEOUT", message: "timeout" }));

  const data = await ask("高雄明天天氣如何？");

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.intent, "CHAT");
  assert.equal(data.error_code, null);
  assert.equal(data.reply_text, "查不到即時天氣，請稍後再試。");
  assert.doesNotMatch(data.reply_text, /31|26|目前氣溫|今日高低溫|降雨機率/);
  assert.equal(h.calls.length, 1);
  assert.equal(forecast.urls.length, 1, "不重新查上游");
});

test("未來天氣 429 保留重試，不改用今日後備", async function () {
  c.fakeForecast();
  h.useError(h.providerError({ status: 429, message: "quota" }));

  const data = await ask("高雄明天天氣如何？");

  assert.equal(data.handled, false, JSON.stringify(data));
  assert.equal(data.error_code, "LLM_RATE_LIMITED");
  assert.equal(data.retryable, true);
  assert.equal(data.reply_text, null);
  assert.equal(h.calls.length, 1);
});

test("LLM 關閉時未來天氣回查不到，不用今日直回冒充", async function () {
  h.reset({ LLM_ENABLED: false, CWA_API_KEY: "test-key" });
  const forecast = c.fakeForecast();

  const data = await ask("高雄明天天氣如何？");

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "查不到即時天氣，請稍後再試。");
  assert.equal(data.error_code, null);
  assert.equal(h.calls.length, 0);
  assert.equal(forecast.urls.length, 0);
});

test("明天海況維持原本直回行為", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useJson(c.finalOutput("不該使用"));

  const data = await ask("明天海況如何？");

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.match(data.reply_text, /^臺灣北部海面海況：/);
  assert.equal(h.calls.length, 0);
});
