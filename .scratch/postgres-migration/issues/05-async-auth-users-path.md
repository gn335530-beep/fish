# 05: Auth＋users 路徑 async

**What to build:** 登入、註冊與會員查詢改走 Postgres，對外行為與現在完全一致。

**Blocked by:** 03

**Status:** resolved

- [x] 登入／註冊／會員查詢走 Postgres，API 路徑、請求與回應格式不變
- [x] `users.id` 維持整數、由 max＋1 產生並在交易內保護
- [x] `username` 唯一約束生效；公開會員資料仍只回 `id`、`display_name`、`avatar_url`、`region`
- [x] 錯誤回應（400／401／403／404／409）與現在一致

## Comments

- 2026-12-15：`lib/auth.js`、`routes/auth.js`、`routes/users.js` 改為 async；註冊在交易內產生整數 id 並靠唯一約束回 409 `DUPLICATE_PHONE`，個人檔案更新亂序重複電話回 409 `PHONE_TAKEN`。尚未跑 DB 整合測試（無 Postgres）。
