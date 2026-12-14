# 04: 文件註記與最終驗證

**What to build:** 舊 followup spec 與 ticket 的過時或錯誤說明以新增註記更正，文件與程式一致；逐檔確認所有新增或修改的程式檔實體行數不超過 200 行，單元測試與 e2e 全綠，並記錄當下實際的最大檔案行數與通過數。

**Blocked by:** 01, 02, 03

**Status:** resolved

- [x] 舊 followup spec 補上後續註記：行動版個人頁視覺與導覽、淘汰文件清理納入新 spec 範圍；會員欄位掃描不再涵蓋樣式的決策也一併註明。
- [x] 舊 ticket 04／06 以新增註記更正已完成說明：移除「保留唯讀 `product` 卡對話線索」的作法，並更正舊完成紀錄中錯誤的 187 行（審查時實為 210 個實體行）與過時的 e2e 通過數；不重寫原留言。
- [x] 確認 UI 規格與程式一致、已刪除的淘汰文件沒有任何引用、本 spec 與追蹤紀錄反映實際結果。
- [x] 逐檔檢查所有新增或修改的 JS、CSS 與測試檔，以實體行數計全部不超過 200 行，並記錄最大檔名與行數。
- [x] `npm test` 與 `npm run test:e2e` 全綠，完成紀錄寫出當下實際通過數。

## Comments

- 2026-12-15：最終驗證通過。01–03 均為 resolved；舊 followup spec 已加「後續變更」註記，舊 ticket 04／06 已補更正留言（不重寫原留言）。`docs/spec/06-ui.md` 的響應式描述與程式一致（含處理方式無障礙名稱）；已淘汰的 `docs/fishmatch-dealing-engine-plan.md` 與 `docs/fishmatch-market-price-spec.md` 沒有引用；未新增 ADR。逐檔以實體行數檢查所有新增或修改的 JS、CSS 與測試檔，最大為 `frontend/assets/css/product-card.css` 191 行，全部不超過 200 行。`npm test` 743 passed、`npm run test:e2e` 50 passed。
