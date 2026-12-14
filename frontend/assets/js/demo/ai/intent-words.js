/* 意圖詞表單一來源：處理方式開頭／句尾、自由句清理與未知魚種猜測共用。 */

/* 句首或句尾殘留的意圖前綴。 */
export const INTENT_PREFIXES = ["我想要", "我要", "我想"];

/* 句首可剝除的情境詞；自由句清理與開頭過濾共用。 */
const LEADING_CONTEXT_WORDS = [
  "今天", "現在", "目前", "最近", "近期", "這幾天", "幫我", "麻煩"
];

/* 抽出欄位時要移除的意圖與情境詞。 */
export const INTENT_WORDS = [
  "我要賣", "我要買", "想賣", "想買", "要賣", "要買", "賣魚", "買魚",
  "上架", "出售", "賣掉", "剛釣到", "剛釣", "釣到", "捕獲"
].concat(LEADING_CONTEXT_WORDS, ["請問", "謝謝", "感謝"]);

/* 句首可剝除的填充詞（含意圖前綴與情境詞）。 */
export const LEADING_WORDS = [
  "我們", "已經", "有", "是", "為", "叫", "叫做", "大概", "大約", "左右",
  "差不多", "請", "的"
].concat(INTENT_PREFIXES, LEADING_CONTEXT_WORDS);

/* 長詞優先，避免「我要」先吃掉「我要賣」。 */
export function wordPattern(words) {
  return words.slice().sort(function (a, b) { return b.length - a.length; }).join("|");
}

/* 意圖前綴與意圖詞合併後的 regex 片段。 */
export function intentWordPattern() {
  return wordPattern(INTENT_PREFIXES.concat(INTENT_WORDS));
}
