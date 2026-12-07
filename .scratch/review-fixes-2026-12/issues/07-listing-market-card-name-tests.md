# 07: 行情卡上架路徑顯示名稱測試與 UI 規格

**What to build:** 上架代碼查價與上架候選代碼選定時，行情卡顯示草稿 `fish_species`；補上 `species_name` 斷言，並在 UI 規格的上架候選段寫明顯示名稱規則。行為已正確，本票只補測試與文件。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 上架代碼查價：草稿有 `fish_species` 時，行情卡 `species_name` 等於該名稱，`official_name` 仍為官方全名。
- [x] 上架候選代碼選定：草稿保留原 `fish_species`，行情卡 `species_name` 等於該名稱。
- [x] 草稿沒有魚名時，行情卡回退官方名稱。
- [x] UI 規格的上架候選段補上「行情卡顯示草稿 `fish_species`；只有草稿還沒有魚名時才用官方名稱」。
- [x] 前端測試全綠；新增或修改檔案 ≤ 200 行。

## Comments

- `listing-market.test.js` 補上代碼查價、石斑候選、同名候選的 `species_name` 斷言；另新增 `listing-market-fallback.test.js`，從 `quoteForDraft` 服務路徑驗證無魚名時回退官方名稱。
- `docs/spec/06-ui.md` 12.7 已補上行情卡顯示草稿 `fish_species` 的規則。
- 相關前端測試全綠；`listing-market.test.js` 190 行，無魚名 fallback 測試獨立為 `listing-market-fallback.test.js`。
