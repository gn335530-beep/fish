/* 意圖判斷：先看明確的取消與行情用語，再看賣方用語，避免「怎麼賣」被誤判成賣魚。 */

import { INTENT } from "./intents.js";

const CANCEL_WORDS = ["算了", "不要了", "取消", "重來", "清除", "重新開始"];

/* 行情／均價／多少錢是明確問句，永遠優先；價格／價錢在有賣魚詞時是陳述售價，不算問行情。 */
const MARKET_WORDS = ["行情", "多少錢", "均價"];
const PRICE_WORDS = ["價錢", "價格"];

/* 「怎麼賣」是問法，不是賣魚意圖；不能落到下面的「賣」字判斷。 */
const HOW_TO_TRADE = ["怎麼賣", "怎麼買"];

const SELL_WORDS = [
  "賣魚", "想賣", "要賣", "出售", "上架", "釣到", "剛釣", "多捕", "上岸", "賣掉"
];

/* 「取消」只取消本次修改；加上「上架／販售」或「不賣了」才是取消整筆上架。 */
const CANCEL_LISTING_WORDS = ["取消上架", "取消販售", "不賣了", "不要賣了"];

function includesAny(text, words) {
  return words.some(function (word) { return text.indexOf(word) !== -1; });
}

export function isCancelListing(text) {
  return includesAny(String(text || "").trim(), CANCEL_LISTING_WORDS);
}

export function detectIntent(text) {
  const source = String(text || "").trim();
  if (!source) return INTENT.UNKNOWN;
  if (isCancelListing(source)) return INTENT.CANCEL;
  if (includesAny(source, CANCEL_WORDS)) return INTENT.CANCEL;
  if (includesAny(source, MARKET_WORDS)) return INTENT.MARKET;
  if (includesAny(source, HOW_TO_TRADE)) return INTENT.UNKNOWN;
  if (includesAny(source, SELL_WORDS)) return INTENT.SELL;
  if (source.indexOf("賣") !== -1) return INTENT.SELL;
  if (includesAny(source, PRICE_WORDS)) return INTENT.MARKET;
  return INTENT.UNKNOWN;
}
