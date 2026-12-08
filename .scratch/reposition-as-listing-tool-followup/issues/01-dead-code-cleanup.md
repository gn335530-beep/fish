# 01: 清除死碼與過時語言

**What to build:** 移除已經沒有呼叫端、或只被測試使用的程式，並清掉描述已移除概念的註解與提示詞。這一輪不改變任何使用者可見行為，只讓後續改動不會被死碼誤導。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Demo 助手房不再保留永遠回傳固定值的包裝函式；刪除確認流程不再計算未使用的房間變數。
- [x] 只被測試使用的訊息建立 helper 移到測試支援或移除；已無呼叫端的庫存錯誤 helper 與買家地區偏好一併移除。
- [x] 商品刪除檢查直接依 `delisted_at` 判斷，不改變「必須先下架才能刪除」的行為。
- [x] `is_verified`、角色評分、「庫存」等過時註解與提示詞清除，改用現行資料模型語言。
- [x] 相關測試更新，`npm test` 全綠，且沒有新增或修改的程式檔超過 200 行。

## Comments

- 2026-12-08：已實作。Demo 房間改用 `ASSISTANT_VIEW`／`ROOM_LABEL` 常數，刪除確認不再計算未使用的房間變數；測試訊息 helper 移到 `backend/test/message-helpers.js` 並刪除 `backend/lib/messages.js`；移除 `insufficientQuantity`、無呼叫端的 `features.css` 與 responsive 死規則；商品刪除直接判斷 `delisted_at`；清除登入註解、提示詞與樣式註解中的 `is_verified`、角色評分與「庫存」。`npm test` 739 通過、`npm run test:e2e` 46 通過，修改的程式檔皆未超過 200 行。
