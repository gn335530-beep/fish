# 07: Chat＋messages 路徑 async

**What to build:** 助手房建立、訊息收發與刪除對話改走 Postgres，訊息序號與卡片行為不變。

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] 助手房建立／訊息收發／刪除對話走 Postgres，行為不變
- [ ] 訊息 `seq` 維持全域單調遞增（由 Postgres 序號提供），缺口不影響輪詢
- [ ] 房間 ID `conv_`、訊息 ID `msg_` 格式不變，硬刪後不重用
- [ ] 卡片（`draft`、`market_quote`、`draft_cancel`、`sources`）與 `product` 淘汰 fallback 行為不變
