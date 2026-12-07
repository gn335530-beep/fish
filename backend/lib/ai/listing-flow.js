/* listing 四階段流程：收集 → 行情 → 價格 → 草稿；階段、下一動作與固定問句由程式決定。
   前端對應：frontend/assets/js/demo/ai/prompts.js（QUESTIONS／DRAFT_CONFIRM）。兩份問句不跨 runtime
   共用，改動要同步；四階段順序由 backend/test/ai-listing-flow-*.test.js 與
   frontend/test/ai-listing-flow*.test.js 鎖住。 */

const { hasValue, nonPriceComplete, firstMissingNonPrice } = require("./listing-draft");

const QUESTIONS = {
  fish_species: "請問想要販售什麼魚類？",
  quantity: "請問總共幾尾？",
  condition: "目前的處理方式是？（例如：活體、放血冰鎮）",
  photo_url: "請提供一張商品照片，請用相機圖示上傳。",
  price: "請問整批要賣多少錢？（也可以一併說每台斤價格）"
};

const DRAFT_CONFIRM = "資料都齊了，請確認內容後按「確認上架」。";

const ASK_PATTERNS = {
  fish_species: /魚種|什麼魚|哪種魚|販售什麼/,
  quantity: /尾數|幾尾|多少尾|數量/,
  condition: /處理方式|怎麼處理/,
  photo_url: /照片|圖片|相片|上傳/,
  price: /整批|售價|價格|價錢|每台斤|多少錢/
};

/* 有欄位字樣還不夠，句子的語氣要像提問或請釣客提供，才算真的問到。 */
const ASK_CUES = /[?？]|請問|請提供|請輸入|請上傳|請用.{0,8}上傳|告訴我|幾尾|多少|什麼|怎麼|如何|哪種|哪一種|嗎/;

/* 價格問句：同時出現價格字樣與提問語氣；「價格已記錄」不算。 */
const PRICE_WORD_RE = /價格|售價|價錢|整批|每台斤/;
const PRICE_ASK_RE = /[?？]|請問|請提供|請輸入|多少|要賣|賣多少|填/;
/* 沒有「價格」字樣但仍明顯在問價的說法。 */
const PRICE_QUESTION_RE = /多少錢|賣多少|要賣多少|一尾多少|多少元/;
/* 尚未到草稿階段時，不提按鈕或宣稱已上架。 */
const BUTTON_RE = /上架按鈕|確認上架|已(?:經)?上架|不能幫你上架|無法幫你上架|按.{0,8}上架/;

function stageOf(draft, marketQuoted) {
  if (!nonPriceComplete(draft || {})) return "collect";
  if (marketQuoted !== true) return "market";
  if (!hasValue(draft.price)) return "price";
  return "draft";
}

function nextAction(stage) {
  if (stage === "market") return "show_market_card";
  if (stage === "draft") return "show_draft_card";
  return "ask";
}

function joinText(base, extra) {
  const text = String(base || "").trim();
  return text ? text + "\n" + extra : extra;
}

/* 逐句過濾；保留其他句子（更新告知、修正說明）不動。 */
function filterSentences(text, drop) {
  return String(text || "").split("\n").map(function (line) {
    const kept = (line.match(/[^。！？!?]+[。！？!?]?/g) || [])
      .map(function (sentence) { return sentence.trim(); })
      .filter(function (sentence) { return sentence && !drop(sentence); });
    return kept.join("");
  }).filter(function (line) { return line.trim(); }).join("\n");
}

function isPriceQuestion(sentence) {
  if (PRICE_QUESTION_RE.test(sentence)) return true;
  return PRICE_WORD_RE.test(sentence) && PRICE_ASK_RE.test(sentence);
}

function asksFor(text, field) {
  if (field === "price") return /請問整批要賣多少錢/.test(text);
  return ASK_PATTERNS[field].test(text) && ASK_CUES.test(text);
}

function ensureAsk(text, field) {
  if (asksFor(text, field)) return text;
  return joinText(text, QUESTIONS[field]);
}

function ensurePriceQuestion(text) {
  return joinText(filterSentences(text, isPriceQuestion), QUESTIONS.price);
}

function ensureDraftConfirm(text) {
  if (/確認上架|確認內容/.test(text)) return text;
  return joinText(text, DRAFT_CONFIRM);
}

/* 依階段修正模型文字：收集階段不問價、不提按鈕；價格階段固定問整批；草稿階段補確認指示。 */
function composeReply(stage, replyText, draft) {
  const text = String(replyText || "").trim();
  if (stage === "collect") {
    const withoutPrice = filterSentences(text, isPriceQuestion);
    const cleaned = filterSentences(withoutPrice, function (sentence) {
      return BUTTON_RE.test(sentence);
    });
    const field = firstMissingNonPrice(draft);
    return field ? ensureAsk(cleaned, field) : cleaned;
  }
  if (stage === "market") {
    const cleaned = filterSentences(text, function (sentence) {
      return BUTTON_RE.test(sentence) || (hasValue(draft.price) && isPriceQuestion(sentence));
    });
    return hasValue(draft.price) ? cleaned : ensurePriceQuestion(cleaned);
  }
  if (stage === "price") {
    return ensurePriceQuestion(filterSentences(text, function (sentence) {
      return BUTTON_RE.test(sentence);
    }));
  }
  return ensureDraftConfirm(filterSentences(text, function (sentence) {
    return hasValue(draft.price) && isPriceQuestion(sentence);
  }));
}

module.exports = {
  stageOf: stageOf,
  nextAction: nextAction,
  composeReply: composeReply
};
