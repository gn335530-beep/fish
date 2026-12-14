# 05: Auth＋users 路徑 async

**What to build:** 登入、註冊與會員查詢改走 Postgres，對外行為與現在完全一致。

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] 登入／註冊／會員查詢走 Postgres，API 路徑、請求與回應格式不變
- [ ] `users.id` 維持整數、由 max＋1 產生並在交易內保護
- [ ] `username` 唯一約束生效；公開會員資料仍只回 `id`、`display_name`、`avatar_url`、`region`
- [ ] 錯誤回應（400／401／403／404／409）與現在一致
