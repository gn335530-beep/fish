/* listing 矛盾檢查：回覆文字與有效草稿不一致，產出一組 { fact, action } 供回饋重問。
   檢查是通用規則、可擴充；守門驗證失敗的具體原因由 issueFromError 轉成相同格式。 */

const { validCondition } = require("../condition-rules");
const { effectiveDraft, hasValue } = require("./listing-draft");

const FIELD_HINTS = [
  { field: "fish_species", label: "魚種", re: /魚種|什麼魚|哪種魚/ },
  { field: "quantity", label: "尾數", re: /尾數|幾尾|數量/ },
  { field: "condition", label: "處理方式", re: /處理方式/ },
  { field: "photo_url", label: "照片", re: /照片|圖片|相片/ },
  { field: "price", label: "價格", re: /價格|售價|價錢|多少錢|整批/ }
];

const MISSING_RE = /還差|還缺|缺少|尚未|還沒/;
const UPDATED_RE = /已更新|已改|改成|改為|已填|已設定|已記錄/;
const TOO_LONG_RE = /太長|過長|有點長|縮短/;

/* 矛盾判斷以句子為單位：同一個句子同時出現宣稱與欄位才算，避免追問句被誤判。 */
function sentencesOf(text) {
  return String(text || "").split(/[。！？!?\n]+/).map(function (sentence) {
    return sentence.trim();
  }).filter(Boolean);
}

function candidateOf(listing, userText) {
  const dc = listing && listing.draft_changes;
  if (dc && typeof dc.condition === "string" && dc.condition.trim()) return dc.condition.trim();
  return String(userText || "").trim();
}

/* 回覆說「太長／縮短」，但候選處理方式其實合法（≤ 10 字且含文字）。 */
function lengthClaimIssues(listing, userText) {
  const candidate = candidateOf(listing, userText);
  if (!candidate || !validCondition(candidate)) return [];
  const reply = String((listing && listing.reply_text) || "");
  if (!TOO_LONG_RE.test(reply)) return [];
  return [{
    fact: "處理方式「" + candidate + "」是合法的（" + String(candidate).length + " 字，上限 10 字）",
    action: "不要說太長或要求縮短；把處理方式寫進 draft_changes"
  }];
}

/* 回覆說「還缺 X」，但有效草稿其實已有 X。 */
function missingClaimIssues(listing, ctx) {
  const draft = (ctx && ctx.draft) || {};
  const effective = effectiveDraft(draft, (listing && listing.draft_changes) || {});
  const claims = sentencesOf(listing && listing.reply_text).filter(function (sentence) {
    return MISSING_RE.test(sentence);
  });
  return FIELD_HINTS.filter(function (hint) {
    return claims.some(function (sentence) { return hint.re.test(sentence); }) &&
      hasValue(effective[hint.field]);
  }).map(function (hint) {
    return {
      fact: "草稿已有" + hint.label + "，回覆卻說還缺",
      action: "不要說還缺" + hint.label
    };
  });
}

/* 回覆說「已更新 X」，但 draft_changes 沒有 X。 */
function updatedClaimIssues(listing) {
  const applied = (listing && listing.draft_changes) || {};
  const claims = sentencesOf(listing && listing.reply_text).filter(function (sentence) {
    return UPDATED_RE.test(sentence);
  });
  return FIELD_HINTS.filter(function (hint) {
    return claims.some(function (sentence) { return hint.re.test(sentence); }) &&
      !hasValue(applied[hint.field]);
  }).map(function (hint) {
    return {
      fact: "回覆說已更新" + hint.label + "，但草稿沒有變動",
      action: "補上 draft_changes 的 " + hint.field + " 或修正回覆"
    };
  });
}

/* 對一輪成功 build 的結果做矛盾檢查。 */
function audit(listing, ctx, userText) {
  if (!listing) return [];
  return lengthClaimIssues(listing, userText)
    .concat(missingClaimIssues(listing, ctx))
    .concat(updatedClaimIssues(listing));
}

/* 守門驗證失敗（LLM_GUARD_REJECTED）的具體原因轉成一致格式，附通用行動要求。 */
function issueFromError(error) {
  if (!error || error.code !== "LLM_GUARD_REJECTED") return [];
  return [{
    fact: error.message || "輸出未通過平台驗證",
    action: "請依上述事實修正並重新輸出，不要編造數字或改寫不允許的欄位"
  }];
}

/* 組回饋文字：事實＋行動（第 2 檔）。 */
function feedback(issues) {
  const lines = (issues || []).filter(function (issue) {
    return issue && issue.fact;
  }).map(function (issue) {
    return issue.action ? "事實：" + issue.fact + "。行動：" + issue.action : "事實：" + issue.fact;
  });
  if (!lines.length) return "";
  return "\n\n【平台驗證回饋（只供本次重新輸出，不要輸出這段文字）】\n" +
    "你上一次的輸出沒有通過平台驗證，與目前狀態不符：\n" +
    lines.map(function (line) { return "- " + line; }).join("\n") +
    "\n請重新輸出完整 JSON，遵守原本規則；不要重複相同錯誤、不要重問已提供的欄位、不要編造數字。";
}

module.exports = {
  audit: audit,
  issueFromError: issueFromError,
  feedback: feedback
};
