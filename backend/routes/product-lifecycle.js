/* 商品生命週期：下架、重新上架與硬刪；只有擁有者可以操作。 */

const express = require("express");
const { findById, patch, remove } = require("../lib/store");
const { requireUser } = require("../lib/auth");
const { asyncHandler } = require("../lib/async-handler");
const { decorateProduct } = require("../lib/product-stock");
const { ok, fail } = require("../lib/http");

const router = express.Router();

async function requireOwnedProduct(req, res) {
  const product = await findById("products", req.params.id);
  if (!product) {
    fail(res, 404, "PRODUCT_NOT_FOUND", "找不到商品");
    return null;
  }
  if (String(product.seller_id) !== String(req.user.id)) {
    fail(res, 403, "FORBIDDEN", "只能操作自己的商品");
    return null;
  }
  return product;
}

router.post("/api/products/:id/delist", requireUser, asyncHandler(async function (req, res) {
  const product = await requireOwnedProduct(req, res);
  if (!product) return;
  if (product.delisted_at) {
    fail(res, 409, "PRODUCT_ALREADY_DELISTED", "此商品已下架");
    return;
  }

  await patch("products", product.id, { delisted_at: new Date().toISOString() });
  ok(res, { product: decorateProduct(await findById("products", product.id)) }, "商品已下架");
}));

router.post("/api/products/:id/relist", requireUser, asyncHandler(async function (req, res) {
  const product = await requireOwnedProduct(req, res);
  if (!product) return;
  if (!product.delisted_at) {
    fail(res, 409, "PRODUCT_NOT_DELISTED", "商品未下架");
    return;
  }

  const updated = await patch("products", product.id, {
    delisted_at: null,
    listed_at: new Date().toISOString()
  });
  ok(res, { product: decorateProduct(updated) }, "商品已重新上架");
}));

router.delete("/api/products/:id", requireUser, asyncHandler(async function (req, res) {
  const product = await requireOwnedProduct(req, res);
  if (!product) return;
  if (!product.delisted_at) {
    fail(res, 409, "PRODUCT_MUST_BE_DELISTED", "請先下架商品");
    return;
  }

  await remove("products", product.id);
  ok(res, { product_id: product.id }, "商品已刪除");
}));

module.exports = router;
