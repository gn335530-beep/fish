/* 商品可售數量與狀態：只有上架中與已下架兩態。 */

const ACTIVE = "ACTIVE";
const DELISTED = "DELISTED";

function isLiveStatus(status) {
  return status === ACTIVE;
}

function isPublicProduct(product) {
  return isLiveStatus(product && product.status);
}

/* 商品對外的完整樣貌：價格衍生欄位在此計算；已售與保留欄位不再存在。 */
function decorateProduct(product) {
  const clean = Object.assign({}, product);
  delete clean.species_id;
  delete clean.species_latin;
  delete clean.client_request_id;
  delete clean.sold_quantity;
  delete clean.reserved_quantity;
  const delisted = Boolean(product.delisted_at);
  const quantity = Number(product.quantity || 0);
  const available = delisted ? 0 : quantity;
  const unitPrice = quantity > 0 ? Math.round(Number(product.price || 0) / quantity) : 0;
  const avgWeight = quantity > 0 ? Number((Number(product.weight_kg || 0) / quantity).toFixed(2)) : 0;
  return Object.assign({}, clean, {
    listed_at: product.listed_at || product.created_at || null,
    delisted_at: product.delisted_at || null,
    price_per_taijin: product.price_per_taijin == null ? null : product.price_per_taijin,
    price_auto: product.price_auto === true,
    available: available,
    unit_price: unitPrice,
    avg_weight_kg: avgWeight,
    status: delisted ? DELISTED : ACTIVE
  });
}

function decorateProducts(products) {
  return products.map(decorateProduct);
}

module.exports = {
  isLiveStatus: isLiveStatus,
  isPublicProduct: isPublicProduct,
  decorateProduct: decorateProduct,
  decorateProducts: decorateProducts
};
