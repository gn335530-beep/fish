/* 商品刪除：資格、硬刪與 ID 不重用。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens } = require("./client");
const {
  resetLifecycleData, createProduct, delist, removeProduct
} = require("./product-lifecycle-helpers");

test.before(start);
test.after(stop);
test.beforeEach(resetLifecycleData);

function serialOf(id) {
  return Number(String(id).split("_").pop());
}

test("上架中的商品必須先下架才能刪除；非擁有者與未登入也被擋下", async function () {
  const product = await createProduct({ quantity: 2 });
  const blocked = await removeProduct(product.id);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.code, "PRODUCT_MUST_BE_DELISTED");

  const forbidden = await removeProduct(product.id, tokens.otherSeller);
  assert.equal(forbidden.status, 403);
  const anonymous = await call("DELETE", "/api/products/" + product.id);
  assert.equal(anonymous.status, 401);
});

test("已下架商品可刪除，商品消失且上架紀錄不再有", async function () {
  const product = await createProduct({ quantity: 1 });
  await delist(product.id);

  const result = await removeProduct(product.id);
  assert.equal(result.status, 200);
  assert.equal(result.body.data.product_id, product.id);

  const detail = await call("GET", "/api/products/" + product.id);
  assert.equal(detail.status, 404);
  assert.equal(detail.body.code, "PRODUCT_NOT_FOUND");
  const mine = await call("GET", "/api/products/mine", { token: tokens.seller });
  assert.deepEqual(mine.body.data, []);
});

test("刪除後商品 ID 不會被新商品重用", async function () {
  const first = await createProduct({ quantity: 1 });
  await delist(first.id);
  await removeProduct(first.id);

  const second = await createProduct({ quantity: 1 });
  assert.notEqual(second.id, first.id);
  assert.ok(serialOf(second.id) > serialOf(first.id));
});
