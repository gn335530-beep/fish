/* 在地模式：天氣／海況／潮汐直回；釣魚建議與未分類問題仍由模型使用在地模式。 */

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

test("天氣問題直回天氣，不查海況或潮汐", async function () {
  const openMeteoState = c.fakeOpenMeteo();
  const upstream = c.fakeForecast();
  const tide = c.fakeTide();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄天氣如何？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "weather");
  assert.equal(data.tool_results.local.marine, undefined);
  assert.equal(data.tool_results.local.tide, undefined);
  assert.equal(upstream.urls.length, 1);
  assert.equal(openMeteoState.urls.length, 0);
  assert.equal(tide.urls.length, 0);
  assert.doesNotMatch(data.reply_text, /浪|海況|潮汐|滿潮|乾潮|海溫/);
  assert.equal(h.calls.length, 0);
});

test("海況與潮汐問題直回完整海況包，不呼叫模型", async function () {
  for (const text of ["今天海況如何？", "今天潮汐幾點？"]) {
    c.fakeOpenMeteo();
    c.fakeTide();
    const room = await h.createRoom(tokens.buyer);
    const message = await h.sendUser(room.id, text);
    const data = (await h.reply(room.id, message.id)).body.data;

    assert.equal(data.handled, true, text + " " + JSON.stringify(data));
    assert.equal(data.tool_results.local.mode, "sea", text);
    assert.ok(data.tool_results.local.marine, text);
    assert.ok(data.tool_results.local.weather, text);
    assert.ok(data.tool_results.local.tide, text);
    assert.equal(h.calls.length, 0, text);
  }
});

test("釣魚建議仍由模型依完整海況包回覆", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useJson(c.finalOutput("資料已取得。"));
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "今天適合釣魚嗎？");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.ok(data.tool_results.local.marine);
  assert.ok(data.tool_results.local.weather);
  assert.ok(data.tool_results.local.tide);
  assert.equal(h.calls.length, 1);
});

test("沒有在地模式時，才允許模型選擇天氣或海況模式", async function () {
  c.fakeOpenMeteo();
  c.fakeTide();
  h.useSequence([
    { tool_calls: [c.conditionsCall("sea")] },
    c.finalChat("資料已取得。")
  ]);
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄市");
  const data = (await h.reply(room.id, message.id)).body.data;

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(data.tool_results.local.mode, "sea");
  assert.ok(data.tool_results.local.marine);
});
