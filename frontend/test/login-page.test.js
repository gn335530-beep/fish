/* 登入／註冊頁：縣市欄位、法規告知與文案修正。 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../pages/login.html", import.meta.url), "utf8");
const script = fs.readFileSync(new URL("../assets/js/pages/login.js", import.meta.url), "utf8");
const apiAuth = fs.readFileSync(new URL("../assets/js/api/auth.js", import.meta.url), "utf8");
const regionData = fs.readFileSync(new URL("../assets/js/shared/regions-data.js", import.meta.url), "utf8");
const regions = fs.readFileSync(new URL("../assets/js/app/04-regions.js", import.meta.url), "utf8");

test("註冊表單有必填縣市欄位", function () {
  assert.match(html, /id="rg-city"[^>]*required/);
  assert.match(html, /<option value="台北市">/);
  assert.match(html, /<option value="連江縣">/);
  assert.match(script, /rg-city/);
  assert.match(script, /city: city/);
  assert.match(apiAuth, /city: p\.city/);
});

test("登入彈窗縣市套用臺→台正規化", function () {
  assert.match(html, /app\/04-regions\.js/);
  assert.match(script, /normalizeCityName\(city\)/);

  const ctx = vm.createContext({});
  vm.runInContext(regionData, ctx);
  vm.runInContext(regions, ctx);
  assert.equal(vm.runInContext('normalizeCityName("臺北市")', ctx), "台北市");
});

test("兩個 tab 都看得到法規告知與漁業法連結", function () {
  assert.match(html, /<strong>販賣魚貨（一支釣）需依照法規申請相關合法證照<\/strong><br>未申請可依法開罰新臺幣三萬元以上三十萬元以下罰鍰/);
  assert.match(html, /https:\/\/law\.moj\.gov\.tw\/LawClass\/LawAll\.aspx\?pcode=M0050001/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener"/);
});

test("左側文案已修正且不再承諾低溫直送", function () {
  assert.match(html, /當日漁獲/);
  assert.match(html, /官方行情/);
  assert.match(html, /個人頁/);
  assert.doesNotMatch(html, /澎湖魚市|下單|隔日清晨低溫直送|洽談後成立訂單/);
});

test("登入／註冊頁只用單一使用者語言", function () {
  assert.match(html, /把當日漁獲上架/);
  assert.match(html, /參考官方行情定價/);
  assert.match(html, /請輸入你的名字/);
  assert.doesNotMatch(html, /釣客|買家/);
});

test("登入／註冊成功後前往自己的個人頁", function () {
  assert.match(script, /profile\.html\?id=/);
  assert.match(script, /前往我的菜單/);
  assert.match(script, /saved\.id/);
});
