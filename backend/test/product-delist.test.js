/* 商品下架與重新上架：兩態、公開可見性與權限。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens } = require("./client");
const {
  resetLifecycleData, createProduct, delist, relist
} = require("./product-lifecycle-helpers");

test.before(start);
test.after(stop);
test.beforeEach(resetLifecycleData);

test("下架商品：公開列表消失、上架紀錄保留、可售歸零", async function () {
  const product = await createProduct({ quantity: 2 });
  const result = await delist(product.id);

  assert.equal(result.status, 200);
  assert.equal(result.body.data.product.status, "DELISTED");
  assert.equal(result.body.data.product.available, 0);
  assert.ok(result.body.data.product.delisted_at);

  const list = await call("GET", "/api/products");
  assert.equal(list.body.data.some(function (row) { return row.id === product.id; }), false);
  const mine = await call("GET", "/api/products/mine", { token: tokens.seller });
  assert.equal(mine.body.data.find(function (row) { return row.id === product.id; }).status, "DELISTED");
});

test("重複下架、非擁有者與未登入都被擋下", async function () {
  const product = await createProduct({ quantity: 1 });
  await delist(product.id);
  const again = await delist(product.id);
  assert.equal(again.status, 409);
  assert.equal(again.body.code, "PRODUCT_ALREADY_DELISTED");

  const other = await createProduct({ quantity: 1 });
  const forbidden = await delist(other.id, tokens.otherSeller);
  assert.equal(forbidden.status, 403);
  const anonymous = await call("POST", "/api/products/" + other.id + "/delist");
  assert.equal(anonymous.status, 401);
});

test("重新上架會清空下架時間、更新上架時間並回到公開列表最前面", async function () {
  const first = await createProduct({ quantity: 1 });
  await createProduct({ quantity: 1 });
  await delist(first.id);
  await new Promise(function (resolve) { setTimeout(resolve, 5); });

  const result = await relist(first.id);
  assert.equal(result.status, 200);
  assert.equal(result.body.data.product.status, "ACTIVE");
  assert.equal(result.body.data.product.delisted_at, null);
  assert.ok(result.body.data.product.listed_at >= first.listed_at);

  const list = await call("GET", "/api/products");
  assert.equal(list.body.data[0].id, first.id);
});

test("未下架不能重新上架；非擁有者與未登入也被擋下", async function () {
  const active = await createProduct({ quantity: 1 });
  const notDelisted = await relist(active.id);
  assert.equal(notDelisted.status, 409);
  assert.equal(notDelisted.body.code, "PRODUCT_NOT_DELISTED");

  await delist(active.id);
  assert.equal((await relist(active.id, tokens.otherSeller)).status, 403);
  assert.equal((await call("POST", "/api/products/" + active.id + "/relist")).status, 401);
});
