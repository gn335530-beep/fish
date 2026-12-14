# 04: 真 Postgres 驗收與狀態一致化

**What to build:** 在真 Postgres 環境實際驗證整個測試套件與 e2e 全綠，並讓遷移 issue 與 roadmap 的狀態宣稱與事實一致；若環境仍不可得，誠實標示未驗證。

**Blocked by:** 01, 02, 03

**Status:** ready-for-agent

- [ ] 在真 Postgres 環境實際執行 `npm test` 並全綠；若環境不可得，於 Comments 註明未實際執行，不勾選「全綠」。
- [ ] 在真 Postgres 環境實際執行 `npm run test:e2e` 並全綠；若環境不可得，於 Comments 註明未實際執行，不勾選「全綠」。
- [x] `postgres-migration` issue 10／11／12 的 `Status`、checkbox 與 Comments 彼此一致，不宣稱未發生的驗證。
- [x] `docs/spec/07-roadmap.md` 的「全綠」宣稱與實際驗證狀態一致。
- [x] 修改檔案 ≤ 200 行。

## Comments

- 2026-12-15：本環境無 `docker` 指令，localhost:5432 亦無 Postgres 服務；嘗試 `npm test` 在後端測試全數因 `ECONNREFUSED 127.0.0.1:5432` 失敗，`npm run test:e2e` 亦無可用的 Postgres／瀏覽器，因此上方兩項保持未勾選。已將 `postgres-migration` issue 10／11／12 標回 `ready-for-agent`、取消未驗證的測試 proof／全綠 checkbox 並補註 Comments；`docs/spec/07-roadmap.md` 狀態改為待真 Postgres 實跑驗收。已執行可用的檢查：`node --test backend/test/db-admin.test.js`（3 pass）、`node --check`（修改的 JS 檔）與 `npm run docs:check` 通過；修改檔案皆 ≤ 200 行。本 ticket 維持 `ready-for-agent`，待真 Postgres 環境實跑後再標 `resolved`。
