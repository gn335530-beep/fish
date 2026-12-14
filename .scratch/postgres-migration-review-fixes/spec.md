# Postgres 遷移驗收與 review 修正

**Status:** ready-for-agent

**Source:** 2026-12-15 對 `HEAD~1...HEAD`（commit 7526920「Add transaction tests, Postgres test harness, ADR-0018, and docs」）的雙軸 code-review（Standards／Spec）。依 `postgres-migration` spec 與 issue 10／11／12 的驗收項目收斂。

**這份文件只定義設計，不含實作。**

## Problem Statement

Postgres 遷移 effort 已被標為 `resolved`，但「行為不變」從未在真 Postgres 上被證明：issue 11／12 的 `npm test`、`npm run test:e2e` checkbox 打勾，Comments 卻寫「本環境無 Docker／Postgres，未實際執行」。同一次變更還夾帶了 spec 未要求的範圍蔓延（全域 500 錯誤回應、`docs/spec/08-ai-assistant.md`、`tools/check-docs.js`），並留下 review 指出的程式碼氣味（測試庫建／刪邏輯重複、未消毒的資料庫名稱、未使用的參數切換）。維護者既無法信任「換了資料庫、行為真的沒變」，也無法放心合併這些未收斂的變更。

## Solution

一個收尾 effort，讓遷移驗收可被真正信任，並收斂範圍蔓延與氣味：

- 在具備 Docker／Postgres 的環境**實際**跑 `npm test` 與 `npm run test:e2e` 並證明全綠；若環境仍不可得，誠實地把 checkbox／`Status` 降為未驗證，不得宣稱 `resolved`。
- 把全域 500 `INTERNAL_ERROR` 回應**保留並文件化**為錯誤契約的一部分。
- 抽共用的 DB-admin helper，消除 test-db 與 e2e 的重複；統一消毒資料庫名稱；移除未使用的參數。
- 收編範圍蔓延項目（AI 助手文件、docs 檢查工具）入文件清單。
- 修正 issue 10／11／12 與 `docs/spec/07-roadmap.md` 的狀態／checkbox 與 Comments 不一致。

## User Stories

1. 作為維護者，我想要 `npm test` 在真 Postgres 測試庫上實際跑過且全綠，以便信任「行為不變」真的被證明。
2. 作為維護者，我想要 `npm run test:e2e` 在真 Postgres 測試庫上實際跑過且全綠，以便信任端到端行為不變。
3. 作為維護者，我想在無法取得 Docker／Postgres 環境時，把對應 issue 的 checkbox 與 `Status` 誠實標為未驗證，以便文件與事實一致。
4. 作為維護者，我想 issue 10／11／12 的 `Status`、checkbox 與 Comments 彼此一致，以便讀者不被「已通過」誤導。
5. 作為使用者，我想後端在未預期的內部錯誤時回傳一致的 JSON `500 INTERNAL_ERROR`，以便前端錯誤處理統一。
6. 作為維護者，我想 `500 INTERNAL_ERROR` 被寫進 `docs/spec/05-api.md` 的錯誤碼清單，以便它成為文件化契約而非隱性行為。
7. 作為開發者，我想回滾測試對失敗的斷言（500 `INTERNAL_ERROR`）與文件化的錯誤契約一致，以便測試與契約不漂移。
8. 作為維護者，我想 `docs/spec/08-ai-assistant.md` 被 `docs/spec/README.md` 索引與文件同步清單收編，以便它不是孤立未列檔案。
9. 作為維護者，我想 `tools/check-docs.js` 與 `docs:check` script 被記錄在 README，以便它成為可發現、被維護的工具而非沉默新增。
10. 作為開發者，我想測試庫的建／刪與 admin／target URL 建構集中在一處共用 helper，以便 test-db 與 e2e 不再重複。
11. 作為開發者，我想後端單元測試與 e2e 都呼叫同一份 DB-admin helper，以便命名與消毒規則單一來源。
12. 作為開發者，我想所有資料庫名稱（含 `E2E_DATABASE_NAME`）在進入 DDL 前都經過消毒／校驗，以便避免 DDL 注入。
13. 作為開發者，我想共用 DB-admin helper 對資料庫名做單一來源的消毒，以便兩條路徑不再各自實作。
14. 作為開發者，我想移除 `createTestDatabase` 未使用的 `migrate` 參數切換，以便不留臆測性一般化。
15. 作為維護者，我想 `docs/spec/07-roadmap.md` 對「全綠」的宣稱與實際驗證狀態一致，以便風險表可信任。
16. 作為開發者，我想新增的共用 DB-admin helper 與任何修改檔案仍不超過 200 行，以便遵守專案規範。
17. 作為開發者，我想交易測試繼續走既有 HTTP 與 transaction 接縫，以便本次收尾不新增多餘接縫。
18. 作為開發者，我想共用 DB-admin helper 的消毒邏輯有單元測試，以便命名安全被鎖住。

## Implementation Decisions

- **錯誤契約收斂**：保留全域 500 handler；在 `docs/spec/05-api.md` 的錯誤碼清單補上 `500 INTERNAL_ERROR`，並同步 user story 11 的錯誤碼列表。
- **共用 DB-admin helper**：把「建／刪測試庫＋admin／target URL 建構＋資料庫名消毒」抽成單一 helper；`backend/test/test-db.js` 與 `e2e/scripts/start-backend.js` 都改呼叫它。
- **消毒規則單一來源**：資料庫名以白名單字元 `[a-z0-9_]` 校驗並轉小寫（沿用現有 `uniqueName` 作法），套用到含 `E2E_DATABASE_NAME` 在內的所有名稱。
- **移除臆測性一般化**：刪除 `createTestDatabase` 未使用的 `migrate` 切換（一律 migrate）。
- **收編範圍蔓延項目**：`docs/spec/08-ai-assistant.md` 列入 `docs/spec/README.md` 索引與文件同步清單；`tools/check-docs.js`＋`docs:check` 在對應 README 記錄。
- **文件一致性**：修正 issue 10／11／12 的 `Status`／checkbox 與 Comments，以及 `docs/spec/07-roadmap.md` 的「全綠」宣稱。
- **既有決策不變**：交易邊界（商品建立、訊息寫入、每日流水號 `FOR UPDATE`）、`messages.seq` 由 SEQUENCE 產生、可讀 ID 保留等，已在先前 commit 落地，本次只驗證與收尾，不重新設計。

## Testing Decisions

- **什麼是好測試**：只測外部可觀察行為（HTTP 請求與回應、可觀察的資料結果）；不 assert SQL 字串、不 assert 資料表結構、不 mock 資料存取層。既有斷言是行為契約，內容不變，只補生命週期與 `await`。
- **受測模組**：整個 HTTP API（主接縫）、store 交易邊界（commit／rollback）、新增 DB-admin helper 的消毒。
- **接縫**：HTTP API（既有）＋ `store.transaction(fn)`（既有）＋ 共用 DB-admin helper（新增、唯一新接縫）。
- **驗收條件**：必須在真 Postgres 環境實際執行 `npm test` 與 `npm run test:e2e` 且全綠，否則不標 `resolved`。
- **既有先例**：`backend/test/product-lifecycle.test.js`、`market-locations.test.js`、`transaction.test.js`、`test-db.js`。

## Out of Scope

- 正式環境部署、備份、多實例、讀寫分離、連線池調校。
- ORM／TypeScript／build step 的引入。
- 從既有開發 `db.json` 遷移真實資料。
- 完全正規化（`read_at`、訊息卡片拆表）。
- 前端程式碼或畫面改動（除 e2e 測試庫連線方式外）。
- 密碼雜湊、Token 持久化、CORS 收斂、上傳檔頭驗證。
- 改寫既有測試斷言或引入新的測試框架。

## Further Notes

- **主要風險**：真 Postgres 環境跑出既有斷言不一致時，需逐檔修正 async `await` 或投影欄位；`messages.seq` 出現缺口是可接受的既有決策。
- **200 行規範**：新的共用 DB-admin helper 依職責拆檔，不可為省行數壓縮。
- **GLOSSARY.md 不需改動**：本次是收尾與收斂，未新增領域概念。
- **ADR**：ADR-0018 已涵蓋引擎／schema 形狀／同步→非同步三項取捨；錯誤契約的 500 收斂規模不足以另開新 ADR，若日後認為值得再補。
