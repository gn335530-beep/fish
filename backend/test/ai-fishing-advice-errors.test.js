/* 釣魚建議錯誤邊界：429 保留重試；LLM 關閉後備的內部 log 保留原因。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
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

async function ask() {
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天適合釣魚嗎？");
  return (await h.reply(room.id, message.id)).body.data;
}

test("模型 429 時保留 retryable，不改成資料後備", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  c.fakeTide();
  const error = new Error("quota");
  error.status = 429;
  h.useError(error);

  const data = await ask();
  assert.equal(data.handled, false, JSON.stringify(data));
  assert.equal(data.error_code, "LLM_RATE_LIMITED");
  assert.equal(data.retryable, true);
  assert.equal(h.calls.length, 1);
});

test("關閉預填時模型逾時仍回海況資料後備", async function () {
  h.reset({ CWA_API_KEY: "test-key", LLM_PREFILL_TOOL: "false" });
  const upstream = c.fakeOpenMeteo();
  const tide = c.fakeTide();
  h.useError(h.providerError({ code: "LLM_TIMEOUT", message: "timeout" }));

  const data = await ask();

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.match(data.reply_text, /這輪無法產生釣魚建議/);
  assert.ok(data.tool_results.local.tide);
  assert.equal(h.calls.length, 1, "後備不重新呼叫模型");
  assert.equal(upstream.urls.length, 2, "後備不重新查上游");
  assert.equal(tide.urls.length, 1);
});

test("LLM 關閉後備的內部 log 保留 LLM_DISABLED", async function () {
  h.reset({ LLM_ENABLED: false, CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  c.fakeTide();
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
  assert.ok(data.reply_text.indexOf("這輪無法產生釣魚建議") !== -1);
  const line = logs.find(function (entry) { return entry.indexOf("ai_reply") !== -1; });
  assert.ok(line, "應有 ai_reply log");
  assert.match(line, /"error_code":"LLM_DISABLED"/);
});
