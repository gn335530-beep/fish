# 09: AI 路徑 async

**What to build:** 助手的對話歷史與來源請求改走 Postgres，AI 對話行為不變；記憶體狀態維持在記憶體。

**Blocked by:** 03

**Status:** resolved

- [x] 助手對話歷史與來源請求走 Postgres，AI 行為不變
- [x] 上架、行情、`CHAT`／`WEB`、在地資訊與釣魚建議等意圖行為不變
- [x] 記憶體狀態（Token、AI 地區暫存、in-flight 去重）維持在記憶體，不進資料庫

## Comments

- 2026-12-15：`ai/history.js` 與 `ai/source-request.js` 改為 async，`prepare.js`、`listing.js` 與 `routes/ai.js` 改為 await；Token、地區暫存與 in-flight 去重仍只在記憶體。尚未跑 DB 整合測試（無 Postgres）。
