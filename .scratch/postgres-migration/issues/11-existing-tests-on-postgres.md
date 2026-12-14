# 11: 測試跑真 Postgres

**What to build:** 讓整個測試套件跑在真 Postgres 測試庫上，證明行為真的沒變；既有斷言內容不因換資料庫而改變。

**Blocked by:** 04, 05, 06, 07, 08, 09, 10

**Status:** ready-for-agent

- [ ] `npm test` 跑在真 Postgres 測試庫上，不是模擬器；需先 `docker compose up -d db`
- [x] 每個測試檔有自己乾淨的測試庫（migrate＋fixture＋teardown），可平行執行、互不污染
- [x] 既有全部測試檔的斷言維持不變，只補上 async 的 `await` 與測試庫生命週期
- [x] 新增一個專注的交易測試（commit／rollback），鎖住回滾語意
- [x] 測試 client 的 `start()` 負責連線與初始化、`stop()` 負責關閉連線池；需 `CREATEDB` 權限

## Comments

- 2026-12-15：新增 `test-db.js`／改寫 `client.js` 與 `fixture.js`：每個測試檔建立唯一命名的 Postgres 測試庫、跑 migration、灌 fixture、啟動 app、登入測試帳號，`stop()` 關閉 server／pool 並 `DROP DATABASE ... WITH (FORCE)`。所有既有測試補上 async store／helper 的 `await` 與生命週期（含 market CLI 子行程改指向測試庫）；新增 `transaction.test.js`。本環境無 Docker／Postgres，未能實際執行 `npm test`。
- 2026-12-15 review 修正：本環境仍無 Docker／Postgres，未實際執行 `npm test`；Status 改回 `ready-for-agent`，待真 Postgres 環境實跑全綠後再標 `resolved`。
