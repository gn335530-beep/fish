/* 前端會員快取：不再保存失效的 role、訂單數與評分欄位。 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = function (path) { return fs.readFileSync(new URL(path, import.meta.url), "utf8"); };
const clientSource = read("../assets/js/api/client.js");
const authSource = read("../assets/js/api/auth.js");
const loginSource = read("../assets/js/pages/login.js");
const profileCss = read("../assets/css/profile-page.css");

function context() {
  const ctx = vm.createContext({
    window: {},
    localStorage: {
      getItem: function () { return null; },
      setItem: function () {},
      removeItem: function () {}
    }
  });
  vm.runInContext(clientSource, ctx);
  return ctx;
}

test("前端會員快取不再有 role、訂單數或評分欄位", function () {
  const ctx = context();
  const user = vm.runInContext(
    "window.HaisenAPI.toLocalUser({ completed_deals: 5, completed_orders: 9, rating_score: 4.8, is_verified: true })",
    ctx
  );

  ["role", "orders", "rating", "verified"].forEach(function (field) {
    assert.equal(Object.prototype.hasOwnProperty.call(user, field), false, field);
  });
});

test("會員快取保留後端頭像網址，供導覽列與抽屜使用", function () {
  const ctx = context();
  const user = vm.runInContext(
    "window.HaisenAPI.toLocalUser({ display_name: '阿海', avatar_url: '/uploads/a.jpg' })",
    ctx
  );

  assert.equal(user.avatarUrl, "/uploads/a.jpg");
});

test("me() 以伺服器回傳的電話為準，不用快取舊號碼蓋回去", async function () {
  const saved = [];
  const ctx = vm.createContext({
    window: {
      HaisenAPI: {
        request: async function () {
          return { data: { username: "0955555555", display_name: "阿海" } };
        },
        getUser: function () { return { phone: "0911111111" }; },
        setUser: function (user) { saved.push(user); },
        toLocalUser: function (user, phone) {
          return { phone: phone || user.username };
        }
      }
    }
  });
  vm.runInContext(authSource, ctx);

  await vm.runInContext("window.HaisenAPI.me()", ctx);

  assert.equal(saved.length, 1);
  assert.equal(saved[0].phone, "0955555555");
});

test("原始碼不再送出或提到失效的會員欄位與角色評分", function () {
  assert.doesNotMatch(clientSource, /role\s*:|completed_orders|completed_deals|rating_score|is_verified|角色評分/);
  assert.doesNotMatch(authSource, /role\s*:|completed_orders|is_verified|角色評分/);
  assert.doesNotMatch(loginSource, /role\s*:|is_verified|角色評分/);
  assert.doesNotMatch(profileCss, /角色評分/);
});
