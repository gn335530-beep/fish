# 02: 常見別名集中與校正

**What to build:** 新增 `backend/lib/market/catalog-common-aliases.js`，集中常見說法並修正失效項目；候選 `aliases` 要包含常見別名，讓前端完整字典與後端查詢使用同一份來源。

**Blocked by:** 01

**Status:** resolved

- [x] `青嘴仔`、`龍占`、`尖嘴仔`、`青嘴龍占` 都查到 2191。
- [x] `嘉鱲` 查到 1161／2011（官方名稱 `加鱲`）。
- [x] `竹筴魚` 查到 2074（官方名稱 `巴闌`）。
- [x] `吳郭魚` 查到 1011，並可涵蓋 `尼羅紅魚` 1012。
- [x] `GET /api/market/codes` 回完整字典時，2191 的 `aliases` 包含 `青嘴仔`。
- [x] 既有常見別名（土魠魚、赤鯮、海鱸、石斑、鮭魚）行為不變。

**Source:** `.scratch/species-name-normalization/spec.md` 的「常見別名」與 ADR-0016。

## Comments

2026-11-27 完成。新增 `backend/lib/market/catalog-common-aliases.js`，加入青嘴常見說法，並校正嘉鱲→加鱲、竹筴魚→巴闌、吳郭魚→吳郭魚／尼羅紅魚。`catalog-search` 會把常見別名併入候選 `aliases`；手動 API 已確認 `嘉鱲` 回 1161／2011、`竹筴魚` 回 2074。
