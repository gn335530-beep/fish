/* 會員欄位：失效的角色、成交數與評分欄位不再出現在任何會員回應。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens } = require("./client");
const { patch } = require("../lib/store");

test.before(start);
test.after(stop);

const LEGACY_FIELDS = [
  "role", "completed_orders", "completed_deals", "rating_score", "review_count",
  "no_show_count", "is_blacklisted", "is_verified"
];

function assertNoLegacyFields(user) {
  assert.ok(user);
  LEGACY_FIELDS.forEach(function (field) {
    assert.equal(Object.prototype.hasOwnProperty.call(user, field), false, field);
  });
}

test("註冊、登入與 me 回應都不含失效的會員欄位", async function () {
  const created = await call("POST", "/api/auth/register", {
    body: {
      username: "0988000099",
      password: "secret9",
      display_name: "新會員",
      city: "新北市",
      role: "SELLER"
    }
  });
  assert.equal(created.status, 201);
  assertNoLegacyFields(created.body.data.user);

  const login = await call("POST", "/api/auth/login", {
    body: { username: "0988000099", password: "secret9" }
  });
  assert.equal(login.status, 200);
  assertNoLegacyFields(login.body.data.user);

  const me = await call("GET", "/api/auth/me", { token: created.body.data.token });
  assert.equal(me.status, 200);
  assertNoLegacyFields(me.body.data);
});

test("舊資料即使有失效欄位也不外洩", async function () {
  await patch("users", 2, {
    role: "SELLER",
    completed_orders: 9,
    completed_deals: 9,
    rating_score: 4.9,
    review_count: 9,
    no_show_count: 3,
    is_blacklisted: true,
    is_verified: true
  });

  const me = await call("GET", "/api/auth/me", { token: tokens.buyer });
  assertNoLegacyFields(me.body.data);

  const login = await call("POST", "/api/auth/login", {
    body: { username: "0922222222", password: "pw2" }
  });
  assertNoLegacyFields(login.body.data.user);
});
