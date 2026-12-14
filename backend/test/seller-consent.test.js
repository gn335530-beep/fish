/* 販賣法規確認已移除：會員資料不再有同意時間，端點回 404。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens } = require("./client");
const { patch } = require("../lib/store");

test.before(start);
test.after(stop);

function hasField(user) {
  return Object.prototype.hasOwnProperty.call(user, "seller_terms_accepted_at");
}

test("會員資料不再有 seller_terms_accepted_at 欄位", async function () {
  const me = await call("GET", "/api/auth/me", { token: tokens.seller });
  assert.equal(me.status, 200);
  assert.equal(hasField(me.body.data), false);
});

test("舊資料的 seller_terms_accepted_at 也不外洩", async function () {
  await patch("users", 2, { seller_terms_accepted_at: "2026-10-27T00:00:00.000Z" });
  const me = await call("GET", "/api/auth/me", { token: tokens.buyer });
  assert.equal(hasField(me.body.data), false);

  const login = await call("POST", "/api/auth/login", {
    body: { username: "0922222222", password: "pw2" }
  });
  assert.equal(login.status, 200);
  assert.equal(hasField(login.body.data.user), false);
});

test("POST /api/users/seller-consent 已移除並回 404", async function () {
  const result = await call("POST", "/api/users/seller-consent", { token: tokens.seller });
  assert.equal(result.status, 404);
  assert.equal(result.body.code, "NOT_FOUND");
});
