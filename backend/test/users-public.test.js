/* 公開個人資訊：只有 id、名字、頭像與地區。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call } = require("./client");

test.before(start);
test.after(stop);

test("公開個人資訊只回 id、display_name、avatar_url 與 region", async function () {
  const result = await call("GET", "/api/users/1");
  assert.equal(result.status, 200);
  const data = result.body.data;
  assert.deepEqual(Object.keys(data).sort(), [
    "avatar_url", "display_name", "id", "region"
  ]);
  assert.equal(data.display_name, "使用者甲");
  assert.equal(data.region, "新北市");
  assert.equal(data.avatar_url, "");

  const serialized = JSON.stringify(data);
  ["0911111111", "瑞芳區", "鼻頭路", "rating", "is_verified", "completed_deals"]
    .forEach(function (text) {
      assert.equal(serialized.indexOf(text), -1, text);
    });
});

test("找不到使用者回 404 USER_NOT_FOUND", async function () {
  const missing = await call("GET", "/api/users/999");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, "USER_NOT_FOUND");
});
