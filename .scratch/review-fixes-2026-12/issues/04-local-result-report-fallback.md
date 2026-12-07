# 04: 在地工具結果進 report 與模型失敗後備

**What to build:** 模型先呼叫在地工具成功、之後才失敗（不可重試）時，後端用同一輪的在地結果組直回；釣魚建議保留專屬後備文字，其他在地問題用天氣／海況格式。可重試錯誤仍維持重試；後備不重查上游、不重呼模型。

**Blocked by:** 02（來源補字 helper）

**Status:** resolved

- [x] 工具成功後模型回不可重試錯誤：回應 `handled:true`、`intent:CHAT`、`error_code:null`，文字含在地資料，`tool_results.local` 有值；內部 log 保留實際錯誤碼。
- [x] 釣魚建議失敗仍回海況資料＋「這輪無法產生釣魚建議，先提供海況資料。」。
- [x] 工具成功後模型回 429：維持 `retryable:true`，不改成資料後備。
- [x] 沒有在地結果時維持既有錯誤映射；後備不重查上游、不重呼模型。
- [x] 流程與 API 規格同步；`npm test` 全綠；新增或修改檔案 ≤ 200 行。

## Comments

- 工具迴圈成功取得在地結果時寫入 `report.local`；失敗處理集中到 `backend/lib/ai/error-reply.js`。
- 不可重試錯誤且已有在地結果時直回；釣魚建議先走既有專屬後備，關閉 `LLM_PREFILL_TOOL` 時也保留已取得的海況包。429 等可重試錯誤不套用。
- 新增 `ai-local-result-fallback.test.js` 與關閉預填的釣魚建議後備測試；API 錯誤表同步更新。
- `npm test`：1001 pass／0 fail；`service.js` 192 行、`error-reply.js` 74 行。
