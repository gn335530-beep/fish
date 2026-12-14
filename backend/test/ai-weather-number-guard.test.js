/* 天氣直回數字：只使用當輪工具支持的氣溫、降雨機率與風級。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, tokens } = require("./client");
const h = require("./ai-reply-helpers");
const regionStore = require("../lib/ai/region-store");
const c = require("./ai-conditions-helpers");

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  h.reset({ CWA_API_KEY: "test-key" });
  regionStore.clear();
});
test.afterEach(async function () {
  regionStore.clear();
});

async function weatherReply() {
  c.fakeForecast();
  const room = await h.createRoom(tokens.buyer);
  const message = await h.sendUser(room.id, "高雄天氣如何？");
  return (await h.reply(room.id, message.id)).body.data;
}

test("工具支持的氣溫、降雨機率與風級可正常顯示", async function () {
  const data = await weatherReply();

  assert.equal(data.handled, true, JSON.stringify(data));
  assert.equal(h.calls.length, 0);
  assert.match(data.reply_text, /31–26/);
  assert.match(data.reply_text, /40%/);
  assert.match(data.reply_text, /2 級/);
});

test("直回文字不會出現工具沒有的 99°C、90% 與 8 級", async function () {
  const data = await weatherReply();

  assert.doesNotMatch(data.reply_text, /99°C|90%|8 級/);
});
