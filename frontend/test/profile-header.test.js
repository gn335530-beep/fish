/* 個人資訊標題列：頭像、名字、地區；自己的頁面有設定入口。 */

import test from "node:test";
import assert from "node:assert/strict";

import { profileHeaderHTML } from "../assets/js/profile/header.js";

const USER = {
  id: 1,
  display_name: "陳阿海",
  avatar_url: "/uploads/chen.jpg",
  region: "新北市",
  is_verified: true,
  completed_deals: 18,
  rating: {
    overall: { score: 4.8, count: 20 },
    as_seller: { score: 4.9, count: 18 },
    as_buyer: { score: 4.5, count: 2 }
  },
  username: "0912345678"
};

test("公開標題列只顯示名字與地區", function () {
  const html = profileHeaderHTML(USER, { isSelf: false });
  assert.match(html, /陳阿海/);
  assert.match(html, /新北市/);
  ["買家給的評價", "釣客給的評價", "成交", "已驗證", "0912345678", "聊聊", "data-start-room"]
    .forEach(function (text) {
      assert.equal(html.indexOf(text), -1, text);
    });
});

test("空地區不顯示地區", function () {
  const html = profileHeaderHTML(Object.assign({}, USER, { region: "" }), { isSelf: false });
  assert.doesNotMatch(html, /地區未提供/);
});

test("自己的頁面有上架與設定入口，別人的頁面沒有任何動作", function () {
  const own = profileHeaderHTML(USER, { isSelf: true });
  assert.match(own, /data-start-listing/);
  assert.match(own, />上架</);
  assert.match(own, /href="settings\.html"/);
  assert.match(own, /編輯個人資訊/);

  const other = profileHeaderHTML(USER, { isSelf: false });
  assert.doesNotMatch(other, /data-start-listing|編輯個人資訊|聊聊|data-start-room/);
});
