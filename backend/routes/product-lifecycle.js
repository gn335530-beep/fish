/* 商品生命週期：下架、重新上架與硬刪；只有擁有者可以操作。 */

const express = require("express");
const { findById, patch, remove } = require("../lib/store");
const { requireUser } = require("../lib/auth");
const { decorateProduct, isLiveStatus } = require("../lib/product-stock");
const { ok, fail } = require("../lib/http");

const router = express.Router();

function requireOwnedProduct(req, res) {
  const product = findById("products", req.params.id);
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

router.post("/api/products/:id/delist", requireUser, function (req, res) {
  const product = requireOwnedProduct(req, res);
  if (!product) return;
  if (product.delisted_at) {
    fail(res, 409, "PRODUCT_ALREADY_DELISTED", "此商品已下架");
    return;
  }

  patch("products", product.id, { delisted_at: new Date().toISOString() });
  ok(res, { product: decorateProduct(findById("products", product.id)) }, "商品已下架");
});

router.post("/api/products/:id/relist", requireUser, function (req, res) {
  const product = requireOwnedProduct(req, res);
  if (!product) return;
  if (!product.delisted_at) {
    fail(res, 409, "PRODUCT_NOT_DELISTED", "商品未下架");
    return;
  }

  const updated = patch("products", product.id, {
    delisted_at: null,
    listed_at: new Date().toISOString()
  });
  ok(res, { product: decorateProduct(updated) }, "商品已重新上架");
});

router.delete("/api/products/:id", requireUser, function (req, res) {
  const product = requireOwnedProduct(req, res);
  if (!product) return;
  if (isLiveStatus(decorateProduct(product).status)) {
    fail(res, 409, "PRODUCT_MUST_BE_DELISTED", "請先下架商品");
    return;
  }

  remove("products", product.id);
  ok(res, { product_id: product.id }, "商品已刪除");
});

module.exports = router;
