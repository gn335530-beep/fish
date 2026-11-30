# 03: 前端常見別名單一來源

**What to build:** 行情問答與上架只依賴官方代碼字典回傳的 `aliases` 辨識常見別名；前端不再維護第二份硬編常見名稱清單。字典不可用時走既有的未知魚種 fallback，不會另外長出一份清單。

**Blocked by:** None

**Status:** resolved

- [x] 前端的硬編常見名稱清單與其使用路徑移除。
- [x] 前端只從完整字典候選的 `official_name` 與 `aliases` 辨識魚種。
- [x] 官方代碼字典的候選 `aliases` 含常見別名（例如 2191 的「青嘴仔」或 1161 的「嘉鱲」）；前端用該別名查行情時，行情 API 收到該別名，行情卡代碼正確。
- [x] 字典不可用時，維持既有未知魚種 fallback；不新增第二份硬編清單。
- [x] 既有市場問答、上架候選與單一候選測試維持綠。
- [x] 修改的程式碼檔案都低於 200 行。

**Source:** `.scratch/species-name-normalization-followup/spec.md` 的「常見別名單一來源」與 User Story 14。

## Comments

2026-11-30 完成。移除 `frontend/assets/js/demo/ai/species-catalog.js` 的 `COMMON_NAMES`，`findCatalogName` 只比對字典 `official_name` 與 `aliases`。`market-chat-fixtures.js` 加入 2191／1161 的常見別名，`market-chat.test.js` 證明「青嘴仔」「嘉鱲」查詢會把別名送進行情 API 並取得正確代碼。`condition.test.js` 改成載入字典 fixture；`ai-species-code-priority.test.js` 的石斑候選補上後端會提供的 `aliases: ["石斑"]`，既有流程維持綠。
