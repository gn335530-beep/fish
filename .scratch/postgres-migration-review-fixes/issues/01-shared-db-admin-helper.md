# 01: 共用 DB-admin helper 與資料庫名稱消毒

**What to build:** 把測試庫的建立／刪除、admin 與目標資料庫 URL 建構，以及資料庫名稱消毒集中到單一共用 helper；後端測試 harness 與 e2e 後端啟動都改用它。所有資料庫名稱（含環境變數指定的 e2e 名稱）在進入 DDL 前都經同一白名單規則消毒；移除未使用的 migrate 參數切換，並為消毒邏輯補單元測試。既有測試與 e2e 的對外行為不變。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 測試庫建立／刪除與 admin／目標 URL 建構集中於單一共用 helper，後端測試 harness 與 e2e 後端啟動不再各自實作。
- [x] 所有資料庫名稱（含 `E2E_DATABASE_NAME`）在進入 DDL 前以同一白名單規則消毒／校驗；無效名稱不再原樣拼接進 SQL。
- [x] 移除測試庫建立 helper 未使用的 `migrate` 參數切換（一律 migrate）。
- [x] 消毒邏輯有單元測試；既有測試 harness 初始化與清理行為不變。
- [x] 新增或修改的程式碼檔案 ≤ 200 行。

## Comments

- 2026-12-15：新增 `backend/lib/db-admin.js`（名稱消毒、admin／目標 URL、create／drop／recreate）；`backend/test/test-db.js` 與 `e2e/scripts/start-backend.js` 改用同一 helper；移除 `createTestDatabase` 的 `migrate` 切換。新增 `backend/test/db-admin.test.js`（3 pass）；相關檔案皆 ≤ 200 行。本環境無 Docker／Postgres，未實際執行整合測試。
