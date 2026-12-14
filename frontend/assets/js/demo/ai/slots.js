/* 槽位抽取：先套明確單位與價格標記，再用裸數字補尾數。 */

import { findSpeciesMention } from "./species-catalog.js";
import { cleanCondition, extractCondition, validCondition } from "./conditions.js";
import "../../shared/format.js";

const BARE_LIMIT = 999;

function strip(text, match) {
  return text.replace(match, " ");
}

/* 收集剩下的整數；小數不當尾數，價格標記也已移除。 */
function bareIntegers(text) {
  const values = [];
  const pattern = /(^|[^\d.])(\d+)(?![\d.])/g;
  let match = pattern.exec(text);
  while (match) {
    values.push(Number(match[2]));
    match = pattern.exec(text);
  }
  return values;
}

/* 「每斤」與「每台斤」視為相同；口語單位只在這裡定義。
   後端 listing-prompt 第 3 條對應（兩份 runtime 不共用，改動要同步）。 */
const JIN = "(?:台斤|斤)";
const PER_JIN = new RegExp("(?:每\\s*" + JIN + "|一\\s*" + JIN + ")\\s*(?:售價|價格|價錢)?\\s*(?:是|為)?\\s*(\\d+(?:\\.\\d+)?)");
const PER_JIN_SLASH = new RegExp("(\\d+(?:\\.\\d+)?)\\s*(?:元)?\\s*[／/]\\s*" + JIN);
const PER_JIN_SUFFIX = new RegExp("(\\d+(?:\\.\\d+)?)\\s*元?\\s*(?:每|一)?\\s*" + JIN);
const WEIGHT_MENTIONS = new RegExp("\\d+(?:\\.\\d+)?\\s*(?:公斤|kg|KG|Kg|" + JIN + ")", "g");

/* 重量已不再收集，但仍先移除，避免把「3公斤」的 3 當成尾數。 */
function dropWeightMentions(text) {
  return text.replace(WEIGHT_MENTIONS, " ");
}

/* assumeSlot：當使用者只回一個數字時，要放進哪個槽位。 */
export function extractSlots(text, assumeSlot) {
  const source = String(text || "");
  const found = {};
  let rest = source;

  if (assumeSlot === "condition") {
    const condition = cleanCondition(source);
    return validCondition(condition) ? { condition: condition } : {};
  }

  const quantityMatch = /(\d+)\s*(尾|條|隻|份)/.exec(rest);
  if (quantityMatch) {
    found.quantity = Number(quantityMatch[1]);
    rest = strip(rest, quantityMatch[0]);
  }

  if (!assumeSlot || assumeSlot === "fish_species") {
    const name = findSpeciesMention(source);
    if (name) {
      found.fish_species = name;
      found.species_code = null;
    }
  }

  const perTaijinMatch = PER_JIN.exec(rest)
    || PER_JIN_SLASH.exec(rest)
    || PER_JIN_SUFFIX.exec(rest);
  if (perTaijinMatch) {
    found.price_per_taijin = Number(perTaijinMatch[1]);
    rest = strip(rest, perTaijinMatch[0]);
  }

  const lumpMatch = /(?:整批|總價|價格|售價)\s*(?:是|為)?\s*(\d+(?:\.\d+)?)\s*(?:元|塊)?/.exec(rest);
  if (lumpMatch) {
    found.price = Number(lumpMatch[1]);
    rest = strip(rest, lumpMatch[0]);
  }

  const amountMatch = /(\d+(?:\.\d+)?)\s*(?:元|塊)/.exec(rest);
  if (amountMatch) {
    found.price = Number(amountMatch[1]);
    rest = strip(rest, amountMatch[0]);
  }

  const condition = extractCondition(dropWeightMentions(rest), found.fish_species);
  if (condition && validCondition(condition)) found.condition = condition;

  /* 價格步驟只認價格，避免把裸數字誤補成尾數。 */
  if (assumeSlot === "price") {
    if (found.price === undefined && found.price_per_taijin === undefined) {
      const barePrice = /(\d+(?:\.\d+)?)/.exec(rest);
      if (barePrice) found.price = Number(barePrice[1]);
    }
    return found;
  }

  /* 尾數只在明確問尾數、或句子裡剛好只有一個裸整數時補上。 */
  if (found.quantity === undefined && (!assumeSlot || assumeSlot === "quantity")) {
    const bare = bareIntegers(dropWeightMentions(rest))
      .filter(function (value) { return value > 0 && value <= BARE_LIMIT; });
    if (bare.length === 1) found.quantity = bare[0];
  }
  return found;
}
