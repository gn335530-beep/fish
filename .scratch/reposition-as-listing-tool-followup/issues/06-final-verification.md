# 06: 最終驗證

**What to build:** 一次跑完單元測試、e2e、行數檢查與文件掃描，確認收尾後的平台只剩現行卡片、單一使用者語言與一致的文件。

**Blocked by:** 01, 02, 03, 04, 05

**Status:** resolved

- [x] `npm test` 全綠。
- [x] `npm run test:e2e` 全綠。
- [x] 所有新增或修改的程式檔不超過 200 行。
- [x] 使用者可見頁面與種子資料不出現買家／釣客帳號語言。
- [x] 訊息 API 拒絕 `product` 與已移除型別，現行四種卡片仍可寫入。
- [x] 沒有殘留的 `product` 訊息 class、CSS、AI 歷史摘要或啟動資料修復分支。
- [x] 名詞表、規格、API 文件與 README 對卡片清單、權限、管理確認與個人頁入口的描述都與程式一致。
- [x] 01–05 的 ticket 都已補上完成說明並設為 resolved。

## Comments

- 2026-12-08：最終驗證通過。`npm test` 742 passed、`npm run test:e2e` 46 passed。修改的程式檔最大為 `backend/test/ai-reply-history.test.js` 187 行，沒有超過 200 行。使用者可見頁面、頁面腳本與 `backend/db.seed.json` 掃描不到買家／釣客帳號語言。`chat-message-cards` 測試確認四種現行卡片可寫入，`product`、`deal`、`deal_cancelled`、`review`、`legal_consent` 與未知型別回 400。前端訊息 class、CSS 與 AI 歷史摘要已無 product 專用分支；啟動資料修復不再寫入 product 卡，只保留唯讀對話線索以維持草稿正規化。名詞表、規格、API 文件與 README 已對齊；01–05 均為 resolved。
- 2026-12-15：後續更正（review 修正）。先前記錄的 187 行只計非空白行；審查時 `backend/test/ai-reply-history.test.js` 實際為 210 個實體行，超過 200 行上限，現已依職責拆分為歷史測試 122 行與隱私／context 測試 106 行。先前「啟動資料修復只保留唯讀 product 卡對話線索」也已移除。行動版個人頁與導覽工作已納入 `.scratch/reposition-mobile-review-fixes/`，修正完成時 `npm test` 743 passed、`npm run test:e2e` 50 passed（含新增的個人頁行動版測試）；所有新增或修改的程式檔以實體行數計最大為 `frontend/assets/css/product-card.css` 的 191 行，沒有超過 200 行。詳見 `.scratch/reposition-mobile-review-fixes/`。
