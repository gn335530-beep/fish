# 01: Prefactor：在地問題分類器

**What to build:** 把在地問題的平台／外地／天氣／海況分類收成單一分類器，供前置流程與「是否可直回」判斷共用。純重構，不改變任何回覆行為；後續 LLM 關閉追問與未來日期判定不會各改一份。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 平台意圖、國外地點、天氣、海況／潮汐的分類只由一份共用分類器決定；前置流程與可直回判斷都呼叫它。
- [x] 既有在地模式、地區分類、國外地點與來源請求測試全綠，且沒有行為差異。
- [x] 新增或修改檔案 ≤ 200 行。

## Comments

- 新增 `backend/lib/ai/local-classification.js`，集中平台／外地／天氣／海況分類；`local-context`、`classify` 與 `source-request` 都改用它。
- 保留混合「本地＋國外地點」查詢的舊路由：強制工具與來源種類用 `foreignPlace`，地區上下文用排除明確本地地點的 `foreign`。
- `npm test`：991 pass／0 fail；相關檔案皆 ≤ 200 行。
