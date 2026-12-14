# 10: 多步驟寫入包交易

**What to build:** 把需要多個資料列一起變更的操作包進資料庫交易，確保要嘛全部成功、要嘛全部回滾；併發請求不再互相覆寫。

**Blocked by:** 06, 07

**Status:** ready-for-agent

- [x] 商品建立是原子的（`client_request_id` 冪等檢查＋流水號＋寫入）
- [x] 訊息寫入是原子的（序號＋訊息＋更新房間最後訊息時間）
- [x] 每日流水號計數器的讀寫在交易內以鎖或唯一約束保護；併發下不產生重複 ID
- [ ] 以注入失敗的測試證明每個操作要嘛全成功、要嘛全不變
- [x] API 行為與錯誤碼不變

## Comments

- 2026-12-15：商品建立與訊息寫入都在 `transaction()` 內；`nextStableCode` 以 `counters` 資料列 `FOR UPDATE` 鎖序列化每日流水號，`nextNumericId`／`nextCode` 以 advisory xact lock 保護，`messages.seq` 由 sequence 提供。新增 `backend/test/transaction.test.js` 覆蓋 commit／rollback、以資料庫 trigger 注入商品／訊息寫入失敗驗證原子回滾，以及併發商品與訊息不重複 ID。本環境無 Postgres，測試未實際執行。
- 2026-12-15 review 修正：實作與測試檔已存在，但本環境仍無 Docker／Postgres，未實際執行測試；Status 改回 `ready-for-agent`，待真 Postgres 環境實跑後再標 `resolved`。
