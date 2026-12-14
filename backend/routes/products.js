/* 商品：查詢與 AI 上架建立。 */

const express = require("express");
const { all, insert, nextProductCode, findById, transaction } = require("../lib/store");
const { requireUser } = require("../lib/auth");
const { asyncHandler } = require("../lib/async-handler");
const { decorateProduct, decorateProducts, isPublicProduct } = require("../lib/product-stock");
const { round1 } = require("../lib/round");
const { buildTitle } = require("../lib/product-title");
const { readPricing } = require("../lib/product-pricing");
const { normalizeRegion } = require("../lib/regions");
const { requireQuantity } = require("../lib/quantities");
const { ok, created, fail } = require("../lib/http");
const { MAX_CONDITION, hasText } = require("../lib/condition-rules");

const router = express.Router();

function matches(text, keyword) {
  return String(text || "").indexOf(keyword) !== -1;
}

/* 官方代碼只是可選標記：非數字或空白一律視為沒有代碼，不阻擋上架。 */
function speciesCodeOf(value) {
  const text = String(value === undefined || value === null ? "" : value).trim();
  if (!/^\d+$/.test(text)) return null;
  const code = Number(text);
  return Number.isInteger(code) && code > 0 ? code : null;
}

/* 發布識別碼只是可選的冪等鍵；空白或格式不合就當作沒有帶，不阻擋上架。 */
const CLIENT_REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

function clientRequestIdOf(value) {
  return typeof value === "string" && CLIENT_REQUEST_ID_PATTERN.test(value) ? value : null;
}

function listedTimeOf(product) {
  const time = Date.parse(product.listed_at || product.created_at || "");
  return Number.isFinite(time) ? time : 0;
}

function newestListedFirst(a, b) {
  return listedTimeOf(b) - listedTimeOf(a);
}

function ownedBy(product, sellerId) {
  return String(product.seller_id) === String(sellerId);
}

function idempotentProduct(rows, sellerId, clientRequestId) {
  if (!clientRequestId) return null;
  return rows.find(function (product) {
    return ownedBy(product, sellerId) && product.client_request_id === clientRequestId;
  }) || null;
}

router.get("/api/products", asyncHandler(async function (req, res) {
  const query = req.query || {};
  let rows = await all("products");

  if (query.region) {
    rows = rows.filter(function (p) { return matches(p.region, query.region); });
  }
  if (query.species) {
    rows = rows.filter(function (p) { return matches(p.fish_species, query.species); });
  }
  if (query.seller_id) {
    rows = rows.filter(function (p) { return ownedBy(p, query.seller_id); });
  }

  let data = decorateProducts(rows).filter(isPublicProduct).sort(newestListedFirst);

  const limit = Number(query.limit);
  if (limit > 0) data = data.slice(0, limit);

  ok(res, data, "取得商品清單成功");
}));

router.get("/api/products/mine", requireUser, asyncHandler(async function (req, res) {
  const rows = (await all("products")).filter(function (product) {
    return ownedBy(product, req.user.id);
  });
  ok(res, decorateProducts(rows).sort(newestListedFirst), "取得自己的商品成功");
}));

router.get("/api/products/:id", asyncHandler(async function (req, res) {
  const product = await findById("products", req.params.id);
  if (!product) {
    fail(res, 404, "PRODUCT_NOT_FOUND", "找不到商品");
    return;
  }
  ok(res, decorateProduct(product), "取得商品成功");
}));

router.post("/api/products/create", requireUser, asyncHandler(async function (req, res) {
  const body = req.body || {};
  const user = req.user;
  const clientRequestId = clientRequestIdOf(body.client_request_id);
  if (clientRequestId) {
    const existing = idempotentProduct(await all("products"), user.id, clientRequestId);
    if (existing) {
      ok(res, decorateProduct(existing), "商品已上架");
      return;
    }
  }

  const fishSpecies = String(body.fish_species || "").trim();
  const weightKg = Number(body.weight_kg);
  const weight = Number.isFinite(weightKg) && weightKg > 0 ? round1(weightKg) : null;
  const condition = String(body.condition || "").trim();
  const photoUrl = String(body.photo_url || "").trim();

  if (!fishSpecies) {
    fail(res, 400, "MISSING_SPECIES", "請提供魚種");
    return;
  }
  const quantity = requireQuantity(body.quantity, res);
  if (quantity === null) return;
  if (!condition) {
    fail(res, 400, "MISSING_CONDITION", "請描述處理方式");
    return;
  }
  if (condition.length > MAX_CONDITION) {
    fail(res, 400, "FIELD_TOO_LONG", "處理方式最多 " + MAX_CONDITION + " 字");
    return;
  }
  if (!hasText(condition)) {
    fail(res, 400, "INVALID_CONDITION", "處理方式請描述處理方式，不能只有數字");
    return;
  }
  const pricing = readPricing(body);
  if (pricing.error === "MISSING_PRICE") {
    fail(res, 400, "MISSING_PRICE", "請提供整批售價");
    return;
  }
  if (pricing.error === "INVALID_PRICE") {
    fail(res, 400, "INVALID_PRICE", "售價必須大於 0 元");
    return;
  }
  if (!photoUrl) {
    fail(res, 400, "MISSING_PHOTO", "請上傳一張實拍照片");
    return;
  }

  const rawRegion = String(body.region || user.city || "").trim();
  const region = normalizeRegion(rawRegion);
  const now = new Date().toISOString();
  const fields = {
    seller_id: user.id,
    client_request_id: clientRequestId,
    title: buildTitle(fishSpecies, quantity, condition),
    fish_species: fishSpecies,
    species_code: speciesCodeOf(body.species_code),
    weight_kg: weight,
    quantity: quantity,
    condition: condition,
    photo_url: photoUrl,
    price: pricing.price,
    price_per_taijin: pricing.price_per_taijin,
    price_auto: pricing.price_auto,
    region: region || rawRegion,
    location: String(body.location || [user.city, user.district, user.address_line].filter(Boolean).join("")).trim(),
    catch_time: body.catch_time || now,
    created_at: now,
    listed_at: now,
    delisted_at: null
  };

  let result;
  try {
    result = await transaction(async function (tx) {
      if (clientRequestId) {
        const existing = idempotentProduct(await tx.all("products"), user.id, clientRequestId);
        if (existing) return { existing: existing };
      }
      const product = await tx.insert("products", Object.assign({ id: await tx.nextProductCode() }, fields));
      return { product: product };
    });
  } catch (error) {
    if (error && error.code === "23505" && clientRequestId) {
      const existing = idempotentProduct(await all("products"), user.id, clientRequestId);
      if (existing) {
        ok(res, decorateProduct(existing), "商品已上架");
        return;
      }
    }
    throw error;
  }
  if (result.existing) {
    ok(res, decorateProduct(result.existing), "商品已上架");
    return;
  }
  created(res, decorateProduct(result.product), "商品已上架");
}));

module.exports = router;
