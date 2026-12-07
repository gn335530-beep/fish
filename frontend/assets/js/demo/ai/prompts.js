/* 上架與逐欄修改的提示詞；處理方式只舉例，不列固定選項。
   後端對應：backend/lib/ai/listing-flow.js（QUESTIONS／DRAFT_CONFIRM）。四階段
   收集 → 行情 → 價格 → 草稿的順序由前後端測試鎖住；兩份問句不跨 runtime 共用，改動要同步。 */

export const SPECIES_QUESTION = "請問想要販售什麼魚類？";

export const QUESTIONS = {
  fish_species: SPECIES_QUESTION,
  quantity: "總共幾尾？",
  condition: "目前的處理方式是？（例如：活體、放血冰鎮）",
  photo_url: "請提供一張商品照片，請用相機圖示上傳。",
  price: "請問整批要賣多少錢？（也可以一併說每台斤價格）"
};

export const DRAFT_CONFIRM = "資料都齊了，請確認內容後按「確認上架」。";

/* 使用者答非所問時只差在語氣，其餘沿用一般提問。 */
export const ASK_AGAIN = Object.assign({}, QUESTIONS, {
  quantity: "請問總共幾尾？",
  price: "請提供整批售價（可另填每台斤）。"
});

export const EDIT_PROMPTS = {
  fish_species: "請提供新的魚種。",
  quantity: "請提供新的尾數。",
  condition: "請提供新的處理方式（例如：活體、放血冰鎮）。",
  photo_url: "請點輸入框左邊的相機圖示，重新上傳照片。",
  price: "請提供新的整批售價（可另填每台斤）。"
};

const DETAIL_LABELS = {
  quantity: "尾數",
  condition: "處理方式",
  photo_url: "一張商品照片"
};

const DETAIL_ORDER = ["quantity", "condition", "photo_url"];

function joinLabels(labels) {
  if (labels.length <= 1) return labels[0] || "";
  return labels.slice(0, -1).join("、") + "，與" + labels[labels.length - 1];
}

/* 先只問魚種；魚種有了再一起問尾數、處理方式與照片，不用「還需要」。 */
export function batchFollowupPrompt(missing) {
  if (missing.indexOf("fish_species") !== -1) return SPECIES_QUESTION;
  const details = DETAIL_ORDER.filter(function (slot) {
    return missing.indexOf(slot) !== -1;
  });
  if (details.length === 1 && details[0] === "photo_url") {
    return QUESTIONS.photo_url;
  }
  if (details.length) {
    let text = "請問你要販售魚種的" + joinLabels(details.map(function (slot) {
      return DETAIL_LABELS[slot];
    })) + "。";
    if (details.indexOf("condition") !== -1) text += "處理方式例如：活體、放血冰鎮。";
    return text;
  }
  return QUESTIONS[missing[0]] || "請補齊上架資料。";
}
