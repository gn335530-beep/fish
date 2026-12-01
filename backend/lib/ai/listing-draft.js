/* listing 草稿輔助：合併變更、非價格完成度與缺欄位。 */

const NON_PRICE_FIELDS = ["fish_species", "quantity", "condition", "photo_url"];

function hasValue(value) {
  return value !== undefined && value !== null && value !== "";
}

function effectiveDraft(draft, changes) {
  const out = Object.assign({}, draft || {});
  Object.keys(changes).forEach(function (key) { out[key] = changes[key]; });
  return out;
}

function nonPriceComplete(draft) {
  return NON_PRICE_FIELDS.every(function (slot) { return hasValue(draft[slot]); });
}

function firstMissingNonPrice(draft) {
  return NON_PRICE_FIELDS.find(function (slot) { return !hasValue(draft[slot]); }) || null;
}

/* 缺哪些欄位：非價格先問，售價最後；照片只由使用者上傳。 */
function missingFields(draft) {
  const missing = NON_PRICE_FIELDS.filter(function (slot) { return !hasValue(draft[slot]); });
  if (!hasValue(draft.price)) missing.push("price");
  return missing;
}

module.exports = {
  hasValue: hasValue,
  effectiveDraft: effectiveDraft,
  nonPriceComplete: nonPriceComplete,
  firstMissingNonPrice: firstMissingNonPrice,
  missingFields: missingFields
};
