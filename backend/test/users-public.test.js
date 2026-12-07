/* 公開個人資訊：404；欄位白名單在資料收斂時完整驗證。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call } = require("./client");

test.before(start);
test.after(stop);

test("找不到使用者回 404 USER_NOT_FOUND", async function () {
  const missing = await call("GET", "/api/users/999");
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, "USER_NOT_FOUND");
});
