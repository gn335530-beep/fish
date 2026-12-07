# 02: Prefactor：來源補字 helper

**What to build:** 抽出「要求來源但沒有可提供來源」的共用 helper，供釣魚建議與在地直回共用；輸出文字與來源陣列行為不變。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 釣魚建議與在地直回都使用同一個來源補字 helper，不再各留一份。
- [x] 要求來源且沒有來源時，文字仍追加「目前沒有可提供的來源」；有來源時行為不變。
- [x] 既有來源請求與釣魚建議測試全綠；新增或修改檔案 ≤ 200 行。

## Comments

- 在 `backend/lib/ai/sources.js` 新增 `withSourceNote(text, wantsSources, sources)`；`local-direct` 與 `advice-flow` 共用，`reply-output` 的既有文字補字也改用同一實作。
- `npm test`：991 pass／0 fail；相關檔案皆 ≤ 200 行。
