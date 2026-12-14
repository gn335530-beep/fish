/* 釣魚建議：完整海況包、12 秒內一次模型回覆、缺資料與模型失敗的資料後備。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const openMeteo = require("../lib/conditions/open-meteo");
const cwaTide = require("../lib/conditions/cwa-tide");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

const FALLBACK = "這輪無法產生釣魚建議，先提供海況資料。";
const ADVICE = "浪高 1.5 公尺、陣風 4 級；滿潮 09:12、21:30，乾潮 03:05、15:20。整體偏適合。";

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

function completeData() {
  h.reset({ CWA_API_KEY: "test-key" });
  return { sea: c.fakeOpenMeteo(), tide: c.fakeTide() };
}

async function ask(text) {
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, text || "今天適合釣魚嗎？");
  return (await h.reply(room.id, message.id)).body.data;
}

test("資料齊全時提供完整海況包並只呼叫模型一次", async function () {
  completeData();
  h.useJson(c.finalOutput(ADVICE));
  const data = await ask();

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /浪高 1\.5 公尺/);
  assert.match(data.reply_text, /滿潮 09:12/);
  assert.match(data.reply_text, /偏適合/);
  assert.equal(data.tool_results.local.mode, "sea");
  assert.ok(data.tool_results.local.marine);
  assert.ok(data.tool_results.local.weather);
  assert.ok(data.tool_results.local.tide);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].tools.length, 0, "預填後不再提供工具");
  const prefilled = h.calls[0].tool_rounds[0].results[0].result;
  assert.ok(prefilled.marine);
  assert.ok(prefilled.weather);
  assert.ok(prefilled.tide);
});

test("海況、天氣或潮汐缺少時不呼叫模型，只回缺少項目", async function () {
  h.reset();
  c.fakeOpenMeteo();
  c.fakeTide();
  let data = await ask();
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "潮汐暫無資料，先不做適合釣魚的判斷。");
  assert.doesNotMatch(data.reply_text, /偏適合|偏不適合/);
  assert.equal(h.calls.length, 0);

  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo({ marineError: c.timeoutError() });
  c.fakeTide();
  data = await ask();
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "海況暫無資料，先不做適合釣魚的判斷。");
  assert.equal(data.tool_results.local.errors.marine, "UPSTREAM_TIMEOUT");
  assert.equal(h.calls.length, 0);

  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo({ weatherError: c.timeoutError() });
  c.fakeTide();
  data = await ask();
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.reply_text, "天氣暫無資料，先不做適合釣魚的判斷。");
  assert.equal(h.calls.length, 0);
});

test("模型逾時時回海況資料與後備說明，不顯示失敗", async function () {
  const upstream = completeData();
  const error = new Error("timeout");
  error.code = "LLM_TIMEOUT";
  h.useError(error);
  const data = await ask();

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.intent, "CHAT");
  assert.equal(data.error_code, null);
  assert.equal(data.retryable, false);
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.ok(data.reply_text.indexOf(FALLBACK) !== -1);
  assert.doesNotMatch(data.reply_text, /偏適合|偏不適合/);
  assert.ok(data.tool_results.local.tide);
  assert.equal(h.calls.length, 1, "後備不重新呼叫模型");
  assert.equal(upstream.sea.urls.length, 2, "後備不重新查上游");
  assert.equal(upstream.tide.urls.length, 1);
});

test("模型格式錯誤時也回資料後備", async function () {
  completeData();
  h.useJson("這不是 JSON");
  const data = await ask();

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.ok(data.reply_text.indexOf(FALLBACK) !== -1);
});

test("模型上游錯誤時也回資料後備", async function () {
  completeData();
  const error = new Error("down");
  error.code = "LLM_UPSTREAM_ERROR";
  h.useError(error);
  const data = await ask();

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.match(data.reply_text, /浪高：1\.5 公尺/);
  assert.ok(data.reply_text.indexOf(FALLBACK) !== -1);
});

test("護欄拒絕絕對保證或免責句時回資料後備，不顯示被拒絕文字", async function () {
  for (const text of ["保證不會出事，偏適合釣魚。", "偏適合釣魚，請自行評估。"]) {
    completeData();
    h.useJson(c.finalOutput(text));
    const data = await ask();

    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.match(data.reply_text, /浪高：1\.5 公尺/);
    assert.ok(data.reply_text.indexOf(FALLBACK) !== -1);
    assert.doesNotMatch(data.reply_text, /保證不會出事|請自行評估|偏適合/);
  }
});

test("LLM 關閉或缺少金鑰時回海況資料與後備說明，不呼叫模型", async function () {
  for (const overrides of [
    { LLM_ENABLED: false, CWA_API_KEY: "test-key" },
    { GEMINI_API_KEY: null, CWA_API_KEY: "test-key" }
  ]) {
    h.reset(overrides);
    c.fakeOpenMeteo();
    c.fakeTide();
    const data = await ask();

    assert.equal(data.handled, true, JSON.stringify(data));
    assert.match(data.reply_text, /浪高：1\.5 公尺/);
    assert.ok(data.reply_text.indexOf(FALLBACK) !== -1);
    assert.ok(data.tool_results.local.tide);
    assert.equal(h.calls.length, 0);
  }
});

test("平台意圖優先於釣魚建議，不進入在地資料流程", async function () {
  h.useJson({
    intent: "SELL",
    slots: { fish_species: "石斑魚" },
    reply_text: null,
    sources: [],
    tool_results: {}
  });
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "我要賣石斑魚，今天適合釣魚嗎？");

  const data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.intent, "SELL");
  assert.equal(data.slots.fish_species, "石斑魚");
});

test("單純天氣或海況不會自動變成適合釣魚的建議", async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  c.fakeOpenMeteo();
  c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  let message = await h.sendUser(room.id, "今天天氣如何？");
  let data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.doesNotMatch(data.reply_text, /適合釣魚|偏適合/);

  message = await h.sendUser(room.id, "今天海況如何？");
  data = (await h.reply(room.id, message.id)).body.data;
  assert.equal(data.handled, true, JSON.stringify(data));
  assert.doesNotMatch(data.reply_text, /適合釣魚|偏適合/);
  assert.equal(h.calls.length, 0);
});
