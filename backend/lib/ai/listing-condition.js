/* 處理方式：保留原句、編輯距離上限 2、同意字串；長度與文字檢查見 condition-rules。 */

const { llmError } = require("./error");
const { MAX_CONDITION, hasText, validCondition } = require("../condition-rules");

const AGREEMENT = /^(好|好的|好啊|可以|可以喔|套用|套用吧|要|是|OK|ok|Ok)[。！!，,\s]*$/;

function guardRejected(reason) {
  return llmError("LLM_GUARD_REJECTED", { message: reason });
}

/* 編輯距離：以 Unicode 字元計算，供錯字修正上限使用。 */
function editDistance(left, right) {
  const a = Array.from(String(left || ""));
  const b = Array.from(String(right || ""));
  const dp = [];
  for (let i = 0; i <= a.length; i++) dp[i] = [i];
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

/* 錯字修正：原值等於草稿（首次填入則須來自釣客這一則訊息）、編輯距離不超過 2、
   修正後仍是合法處理方式。 */
function validateCorrection(correction, draft, userText) {
  const current = String(draft.condition || "");
  if (current) {
    if (current !== correction.original) throw guardRejected("處理方式修正的原文與草稿現值不符");
  } else if (String(userText || "").indexOf(correction.original) === -1) {
    throw guardRejected("處理方式修正的原文沒有出現在釣客這一則訊息");
  }
  if (editDistance(correction.original, correction.corrected) > 2) throw guardRejected("處理方式修正前後差距超過 2 字，視為改寫");
  if (!validCondition(correction.corrected)) throw guardRejected("修正後的處理方式不合法（超過 10 字或只有數字／單位）");
  return correction.corrected;
}

/* 只有明確的同意說法才算同意縮短版。 */
function isAgreement(text) {
  return AGREEMENT.test(String(text || "").trim());
}

module.exports = {
  MAX_CONDITION: MAX_CONDITION,
  hasText: hasText,
  validCondition: validCondition,
  editDistance: editDistance,
  validateCorrection: validateCorrection,
  isAgreement: isAgreement
};
