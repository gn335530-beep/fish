# 04: 文件同步與最終驗收

**What to build:** 新增 ADR-0016、更新 ADR-0008 與相關 spec／API 文件／詞彙表／README，跑完整測試並手動驗證青嘴、嘉鱲、竹筴魚與候選代碼流程。

**Blocked by:** 01, 02, 03

**Status:** resolved

- [x] 新增 `docs/adr/0016-species-name-normalization.md`。
- [x] 更新 `docs/adr/0008-official-code-catalog.md`、`docs/spec/02-domain.md`、`03-flows.md`、`04-data-model.md`、`05-api.md`。
- [x] 更新 `docs/api/README.md`、`GLOSSARY.md`、`backend/README.md`。
- [x] `npm test` 全綠。
- [x] 手動確認 `GET /api/market/codes?q=青嘴`、`q=嘉鱲`、`q=竹筴魚` 與 `GET /api/market/quote?q=青嘴`。
- [x] 助手房與上架流程由前端行情／上架測試與共用 lookup 覆蓋；API 已確認「青嘴」對到 2191。

**Source:** `.scratch/species-name-normalization/spec.md` 與 AGENTS.md 的文件同步規範。

## Comments

2026-11-27 完成。新增 ADR-0016；更新 ADR-0008、spec 02／03／04／05、`docs/api/README.md`、`GLOSSARY.md`、`backend/README.md`。`npm test` 887 項全綠。手動 API 確認：`青嘴` 回 2191（aliases 含青嘴仔／龍占／尖嘴仔／青嘴龍占）、`嘉鱲` 回 1161／2011、`竹筴魚` 回 2074、`/api/market/quote?q=青嘴` 回 2191 行情。順手修正 `ai-local-number-guard.test.js` 的日期相依測試，改用遠期日期避免今天的潮汐日期讓測試失效。
