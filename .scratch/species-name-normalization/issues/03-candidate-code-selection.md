# 03: 同名候選附代碼與代碼選定

**What to build:** 抽出 `frontend/assets/js/demo/ai/species-candidates.js`，提供 `labelsOf` 與 `matchCandidate`；行情與上架候選在官方名稱相同時附 `species_code`，使用者可直接回代碼選定。上架模型提示補上同名候選要附代碼。

**Blocked by:** 01

**Status:** resolved

- [x] 行情候選 `金龍、石鱸` 顯示為 `金龍、石鱸（代碼 1511）`、`金龍、石鱸（代碼 2511）`。
- [x] 使用者回 `1511` 後，行情以代碼查價並顯示行情卡。
- [x] 上架候選同樣附代碼，回 `1511` 後草稿帶入 `species_code: 1511`。
- [x] 官方名稱不同時（例如石斑魚／龍膽石斑）維持原本不顯示代碼的行為。
- [x] 行情與上架不再各有一份候選比對邏輯。

**Source:** `.scratch/species-name-normalization/spec.md` 的「候選」與 ADR-0016。

## Comments

2026-11-27 完成。新增 `frontend/assets/js/demo/ai/species-candidates.js`；行情與上架共用 `labelsOf`／`matchCandidate`，同名候選附代碼並可用代碼選定。`market-chat.test.js` 與 `listing-market.test.js` 各補一個 1511／2511 案例；上架模型提示補上同名候選要附代碼。
