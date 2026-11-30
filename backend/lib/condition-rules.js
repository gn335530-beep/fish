/* 處理方式通用規則：長度上限與文字檢查。後端單一來源；前端對應常數見 demo/ai/conditions.js。 */

const MAX_CONDITION = 10;
const UNIT_WORDS = /(公斤|kg|KG|Kg|台斤|斤|尾|條|隻|份|元|塊)/g;

/* 處理方式必須有文字；只有數字與單位不算。 */
function hasText(value) {
  return /[A-Za-z\u4e00-\u9fff]/.test(String(value || "").replace(UNIT_WORDS, ""));
}

/* 合法處理方式：非空、不超過上限、且含文字。 */
function validCondition(value) {
  const text = String(value == null ? "" : value).trim();
  return text.length > 0 && text.length <= MAX_CONDITION && hasText(text);
}

module.exports = {
  MAX_CONDITION: MAX_CONDITION,
  hasText: hasText,
  validCondition: validCondition
};
