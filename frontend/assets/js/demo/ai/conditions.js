/* 處理方式抽取與未知魚種猜測：處理方式保留原句片段，白名單只用於辨識。 */

import {
  INTENT_PREFIXES, INTENT_WORDS, LEADING_WORDS, intentWordPattern, wordPattern
} from "./intent-words.js";

const CONDITION_WORDS = [
  "還活著", "放血冰鎮", "三去處理", "去內臟", "處理好", "清內臟",
  "活體", "活魚", "活跳", "蓄養", "放血", "冰鎮", "碎冰", "冰水",
  "三去", "去鱗", "去鰓", "宰殺", "冷凍", "殺好", "已殺", "現殺",
  "去頭", "去尾", "切片", "真空", "剖肚", "凍"
].sort(function (a, b) { return b.length - a.length; });

/* 處理方式長度上限（與後端 backend/lib/condition-rules.js 對應，前後端各別維護）。 */
export const MAX_CONDITION = 10;
const CONDITION_UNITS = /(公斤|kg|KG|Kg|台斤|斤|尾|條|隻|份|元|塊)/g;

/* 處理方式必須有文字；只有數字與單位不算（內部使用，validCondition 對外）。 */
function hasConditionText(value) {
  return /[A-Za-z\u4e00-\u9fff]/.test(String(value || "").replace(CONDITION_UNITS, ""));
}

/* 合法處理方式：非空、不超過上限、且含文字。 */
export function validCondition(value) {
  const text = String(value == null ? "" : value).trim();
  return text.length > 0 && text.length <= MAX_CONDITION && hasConditionText(text);
}

const CONDITION_NOISE = CONDITION_WORDS.join("|");

const INTENT_NOISE = new RegExp("(?:" + intentWordPattern() + ")", "g");

const LEADING = new RegExp("^(?:" + wordPattern(LEADING_WORDS) + ")+");

const TRAILING = /(?:了|啦|喔|啊|耶|吧|呢|嘛|哦|謝謝|感謝|麻煩了|拜託)+[。.!！?？,，;；\s]*$/;
const TRAILING_INTENT = new RegExp("(?:\\s*(?:" + wordPattern(INTENT_PREFIXES) + "))+[。.!！?？,，;；\\s]*$");

const GENERIC = [
  "魚", "海鮮", "海產", "東西", "什麼", "什麼魚", "怎麼", "如何", "多少",
  "價格", "價錢", "這個", "那個", "未知", "魚種", "不知道", "我", "你", "他",
  "好", "要", "有", "是", "的"
];

function stripLeading(text) {
  let phrase = text;
  let previous;
  do {
    previous = phrase;
    phrase = phrase.replace(LEADING, "").trim();
  } while (phrase !== previous && phrase);
  return phrase;
}

export function cleanCondition(text) {
  let cleaned = String(text || "").trim().replace(/[。.!！?？,，;；]+$/, "").trim();
  let previous;
  do {
    previous = cleaned;
    cleaned = stripLeading(cleaned).replace(TRAILING_INTENT, "").trim();
  } while (cleaned !== previous && cleaned);
  return cleaned;
}

function trimPhrase(text) {
  let phrase = String(text || "").replace(/[，,。.!！?？、:：;；\s]+/g, " ").trim();
  phrase = stripLeading(phrase);
  phrase = phrase.replace(TRAILING, "").trim();
  phrase = phrase.replace(/\d+(?:\.\d+)?\s*(?:元|塊|公斤|kg|台斤|斤|尾|條|隻|份)?$/i, "").trim();
  phrase = phrase.replace(/\s+[一二兩三四五六七八九十百千]+\s*(?:尾|條|隻|份)$/, "").trim();
  return phrase;
}

function cleanPhrase(text, speciesName) {
  let phrase = String(text || "");
  if (speciesName) phrase = phrase.split(speciesName).join(" ");
  return trimPhrase(phrase.replace(INTENT_NOISE, " "));
}

/* 從原句找出最早出現的白名單詞，再保留它之後的整段說法。 */
function anchoredPhrase(text, speciesName) {
  let index = -1;
  let word = "";
  CONDITION_WORDS.forEach(function (candidate) {
    const found = text.indexOf(candidate);
    if (found === -1) return;
    if (index === -1 || found < index || (found === index && candidate.length > word.length)) {
      index = found;
      word = candidate;
    }
  });
  if (index === -1) return "";
  return cleanPhrase(text.slice(index), speciesName) || word;
}

function residualPhrase(text, speciesName) {
  return cleanPhrase(text, speciesName);
}

/* 沒命中白名單時仍保留剩下的原句，不硬改成白名單詞。 */
export function extractCondition(text, speciesName) {
  const source = String(text || "").trim();
  if (!source) return "";
  const anchored = anchoredPhrase(source, speciesName);
  if (anchored) return anchored;
  const phrase = residualPhrase(source, speciesName);
  if (!/[\u4e00-\u9fff]/.test(phrase)) return "";
  if (GENERIC.indexOf(phrase) !== -1) return "";
  return phrase;
}

/* 字典沒有的魚種：移除意圖、數量、單位與處理方式後，留下名稱。 */
const GUESS_WORDS = [
  "我要買魚", "我要賣魚", "不知道", "知道", "不確定", "忘了", "查一下", "查",
  "我的", "想要", "想", "要", "大概", "大約", "左右", "差不多", "怎麼",
  "什麼魚", "什麼", "如何", "多少", "價錢", "價格", "售價", "整批", "總價",
  "每", "錢", "行情", "均價", "平均", "批發", "公斤", "kg", "KG", "Kg",
  "台斤", "斤", "尾", "條", "隻", "份", "元", "塊", "照片", "上傳", "一張",
  "一隻", "一條", "一尾", "兩隻", "兩條", "兩尾", "新鮮", "最後", "這尾",
  "這個", "這張", "那尾", "那個", "第", "個", "我", "你", "他", "的", "約", "賣"
];
const GUESS_NOISE = new RegExp("(?:" + wordPattern(
  GUESS_WORDS.concat(INTENT_PREFIXES, INTENT_WORDS, CONDITION_WORDS)
) + ")", "g");

export function guessUnknownSpecies(text) {
  const candidate = String(text || "")
    .replace(GUESS_NOISE, " ")
    .replace(/\d+(?:\.\d+)?/g, " ")
    .replace(/[一二兩三四五六七八九十]+/g, " ")
    .replace(/^(的|是|為|叫|叫做)+/, "")
    .replace(/[啦喔啊耶吧呢]/g, "")
    .replace(/[，,。.!！?？、:：;；\s]/g, "");

  if (candidate.length < 2 || candidate.length > 20) return "";
  if (!/[\u4e00-\u9fff]/.test(candidate)) return "";
  if (["魚", "海鮮", "海產", "東西", "什麼", "什麼魚", "怎麼", "如何", "多少", "價格", "價錢", "這個", "那個", "未知", "魚種", "不知道"].indexOf(candidate) !== -1) return "";
  return candidate;
}
