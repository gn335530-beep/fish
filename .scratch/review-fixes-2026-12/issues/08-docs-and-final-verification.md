# 08: 文件同步與最終驗證

**What to build:** 修正未分類口語預填的契約文字（預填只用於後端已確定工具與參數的情況；未分類問題仍由模型決定工具），補 listing 四階段問句的後端／前端對應註記，同步所有文件並做完整驗證。

**Blocked by:** 01、02、03、04、05、06、07

**Status:** resolved

- [x] 後端 README、流程規格、local-conditions-direct spec 的預填描述一致；舊 spec 以「後續變更」註記修正，不改歷史 Problem Statement／User Stories。
- [x] listing 四階段問句在後端與前端有對應註記，既有前後端四階段順序測試鎖住。
- [x] 流程、API、UI、GLOSSARY、ADR-0013 後續變更與本 spec 決策同步，沒有殘留舊描述。
- [x] `npm test` 全綠；所有程式檔案 ≤ 200 行；確認是否需更新前端 asset 版號與 e2e（本批預期不需要）。
- [x] 回寫各 ticket 完成註記。

## Comments

- 預填契約已改為「只有後端在呼叫模型前已確定工具與參數時才預填」；目前是釣魚建議與改走模型的未來天氣，未分類口語由模型決定工具。root README、backend README、流程／API 規格、API README 與 local-conditions-direct spec 後續變更已同步。
- `backend/lib/ai/listing-flow.js` 與 `frontend/assets/js/demo/ai/prompts.js` 互相註記對應檔案；四階段順序由既有前後端 listing 測試鎖住。
- 同步 docs/spec/01、03、05、06、README、GLOSSARY、ADR-0013、backend/root/docs-api README 與各 ticket 註記。
- `npm test`：1002 pass／0 fail；所有程式檔案 ≤ 200 行（`service.js` 192、`listing-market.test.js` 190）。
- 本批未改前端執行邏輯或樣式（僅 prompts.js 註解），不需更新 asset 版號；未新增 e2e。
