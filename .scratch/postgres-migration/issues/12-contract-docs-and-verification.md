# 12: 文件、ADR 與最終驗收

**What to build:** 完成遷移的文件與驗收收尾：新增 ADR 記錄取捨、同步 spec 與 README，並確認測試全綠、檔案符合規範。

**Blocked by:** 11

**Status:** ready-for-agent

- [x] 新增 ADR-0018，記錄「PostgreSQL＋JSONB 取代 json-server」的取捨（引擎、schema 形狀、同步→非同步）與為何保留應用層可讀 ID
- [x] 同步 `docs/spec/01-overview.md`、`04-data-model.md`、`05-api.md`、`07-roadmap.md` 與 `backend/README.md`、根 `README.md`
- [x] `GLOSSARY.md` 不需改動
- [ ] `npm test` 與 `npm run test:e2e` 全綠；每個程式碼檔案 ≤ 200 行

## Comments

- 2026-12-15：新增 `docs/adr/0018-postgresql-jsonb-store.md`；同步 spec 01／04／05／07、根 README、backend README、e2e README 與 ADR-0017 後續註記；e2e 改為獨立 `fishmatch_e2e` Postgres 測試庫。所有 JS/Test 檔語法檢查與 `node tools/check-docs.js` 通過，且程式碼檔案皆 ≤ 200 行。此環境沒有 Docker／Postgres／瀏覽器，未實際執行 `npm test` 與 `npm run test:e2e`。
- 2026-12-15 review 修正：本環境仍無 Docker／Postgres／瀏覽器，`npm test` 與 `npm run test:e2e` 全綠尚未驗證；Status 改回 `ready-for-agent`，待真環境實跑後再標 `resolved`。語法檢查、`npm run docs:check` 與檔案行數檢查通過。
