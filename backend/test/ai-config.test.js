/* 期限與輸出設定：一般 15 秒、釣魚建議 12 秒、在地工具 6 秒、預填預設開啟。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const { llmConfig } = require("../lib/ai/config");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

const KEYS = [
  "LLM_ENABLED", "GEMINI_API_KEY", "LLM_MODEL", "LLM_TIMEOUT_MS", "LLM_ADVICE_TIMEOUT_MS",
  "LOCAL_TIMEOUT_MS", "LLM_SEARCH_TIMEOUT_MS", "LLM_PREFILL_TOOL", "LLM_WEB_SEARCH",
  "TAVILY_API_KEY", "CWA_API_KEY"
];

function clearEnv() {
  KEYS.forEach(function (key) { delete process.env[key]; });
}

test.before(start);
test.beforeEach(clearEnv);
test.afterEach(clearEnv);
test.after(stop);

test("期限與預填預設值可用環境變數覆寫", function () {
  const defaults = llmConfig();
  assert.equal(defaults.timeoutMs, 15000);
  assert.equal(defaults.adviceTimeoutMs, 12000);
  assert.equal(defaults.localTimeoutMs, 6000);
  assert.equal(defaults.searchTimeoutMs, 15000);
  assert.equal(defaults.prefillTool, true);

  process.env.LLM_TIMEOUT_MS = "20000";
  process.env.LLM_ADVICE_TIMEOUT_MS = "10000";
  process.env.LOCAL_TIMEOUT_MS = "3000";
  process.env.LLM_PREFILL_TOOL = "false";
  const custom = llmConfig();
  assert.equal(custom.timeoutMs, 20000);
  assert.equal(custom.adviceTimeoutMs, 10000);
  assert.equal(custom.localTimeoutMs, 3000);
  assert.equal(custom.prefillTool, false);
});

test("一般 LLM 回合使用新期限，模型在舊 8 秒上限之後仍可完成", async function () {
  h.reset();
  let seenTimeout = 0;
  h.useSequence([async function (input) {
    seenTimeout = input.timeoutMs;
    await new Promise(function (resolve) { setTimeout(resolve, 20); });
    return c.finalChat("吳郭魚肉質細緻，適合乾煎。");
  }]);
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "吳郭魚口感如何？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.ok(seenTimeout > 8000, "新期限應大於舊 8 秒：" + seenTimeout);
  assert.ok(seenTimeout <= 15000, "一般回覆不應超過 15 秒：" + seenTimeout);
});

test("釣魚建議回合使用 12 秒期限，且預填在地工具", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useJson(c.finalOutput("以浪高 1.5 公尺與陣風 4 級來看，整體偏適合。"));
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天適合釣魚嗎？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 1, "預填工具後只應呼叫模型一次");
  assert.ok(h.calls[0].timeoutMs > 8000, "釣魚建議不應使用舊 8 秒：" + h.calls[0].timeoutMs);
  assert.ok(h.calls[0].timeoutMs <= 12000, "釣魚建議不應超過 12 秒：" + h.calls[0].timeoutMs);
  assert.equal(data.tool_results.local.mode, "sea");
});

test.after(function () {
  openMeteo.resetFetcher();
  cwaTide.resetFetcher();
  regionStore.clear();
});
