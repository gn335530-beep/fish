/* API 呼叫歸位：products／market 實作只在 assets/js/api/，呼叫端直接指向它。 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

function read(path) {
  return fs.readFileSync(new URL(path, import.meta.url), "utf8");
}

const demoApi = read("../assets/js/demo/api.js");
const productsApi = read("../assets/js/api/products.js");
const marketApi = read("../assets/js/api/market.js");

const CALLERS = [
  "../assets/js/demo/flow.js",
  "../assets/js/demo/deal-order-actions.js",
  "../assets/js/demo/ai/market.js",
  "../assets/js/demo/ai/listing-market.js"
];

test("demo/api.js 不再實作 products 或 market 請求", function () {
  assert.doesNotMatch(demoApi, /export function (listProducts|getProduct|createProduct|getMarketQuote)/);
  assert.doesNotMatch(demoApi, /\/api\/products|\/api\/market\/prices/);
});

test("api/products.js 與 api/market.js 提供請求函式", function () {
  assert.match(productsApi, /export function listProducts/);
  assert.match(productsApi, /export function listMyProducts/);
  assert.match(productsApi, /export function delistProduct/);
  assert.match(productsApi, /export function relistProduct/);
  assert.match(productsApi, /export function deleteProduct/);
  assert.match(productsApi, /export function getProduct/);
  assert.match(productsApi, /export function createProduct/);
  assert.match(productsApi, /Object\.assign\(window\.HaisenAPI/);
  assert.match(marketApi, /export function getMarketQuoteByCode/);
  assert.match(marketApi, /export function getMarketQuote/);
  assert.doesNotMatch(marketApi, /species_id/);
});

test("products／market 呼叫端都 import assets/js/api/", function () {
  CALLERS.forEach(function (path) {
    const source = read(path);
    assert.match(source, /from "(?:\.\.\/)+api\/(?:products|market)\.js"/, path);
  });
});

test("首頁不再載入 products API；個人頁由 profile.js 使用", function () {
  assert.doesNotMatch(read("../pages/index.html"), /assets\/js\/api\/products\.js/);
  assert.match(read("../assets/js/pages/profile.js"), /profile\/products-controller\.js/);
});
