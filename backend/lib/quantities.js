/* 尾數驗證：上架商品共用同一份規則與錯誤 payload。 */

const { fail } = require("./http");

/* 尾數向下取整；小於 1 時直接回應並回傳 null。 */
function requireQuantity(value, res) {
  const quantity = Math.floor(Number(value));
  if (quantity >= 1) return quantity;
  fail(res, 400, "INVALID_QUANTITY", "尾數必須大於等於 1");
  return null;
}

module.exports = { requireQuantity: requireQuantity };
