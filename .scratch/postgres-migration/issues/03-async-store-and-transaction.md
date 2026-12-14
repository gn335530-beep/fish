# 03: Store 改 async ＋ transaction

**What to build:** 把資料存取層從同步 lowdb 換成 async PostgreSQL 介面，並新增交易邊界。函式名稱與語意不變，只改成 async；這是整條遷移的唯一 seam。

**Blocked by:** 02

**Status:** resolved

- [x] `all`、`findById`、`insert`、`setAll`、`dropCollection`、`patch`、`remove`、`nextCode`、`nextStableCode`、`nextProductCode`、`bumpStableCode`、`nextNumericId`、`nextSeq` 全部改為 async，名稱與語意不變
- [x] 新增 `transaction(fn)`：從連線池取 client、`BEGIN`、把具交易語意的存取介面傳給 `fn`、成功 `COMMIT`、丟錯 `ROLLBACK`、最後釋放 client
- [x] `doc JSONB` 是唯一事實來源：`all()` 回傳 `doc`（形狀與現在相同），抽取欄位只是寫入時的投影
- [x] 連線池在全域初始化一次、注入資料存取層；其他模組不直接持有 pool
- [x] 依 200 行規範拆分：公開 API、欄位投影／SQL、交易輔助各自獨立檔案

## Comments

- 2026-12-15：store 改為 async PostgreSQL 介面（`store.js`、`store-tables.js`、`store-sql.js`、`store-ids.js`、`store-transaction.js`），以 `setPool` 注入連線池；每日流水號用 counters 資料列鎖、訊息序號用 `messages_seq`。尚未接線 app／route／測試（由 04–11 接手），此環境無 Postgres 可執行 DB 測試。
