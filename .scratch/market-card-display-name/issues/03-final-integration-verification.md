# 03: 最終整合驗證

**What to build:** 依 spec 的驗收條件做一次端到端驗證，確認對話卡（規則式與 LLM）、上架卡與文件都符合同一套名稱規則，且沒有殘留第三種說法。這不是新功能，而是把 01、02 的結果整合並證明可交付。

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] `npm test` 全綠，且新增案例涵蓋候選代碼、純代碼、LLM 數字 slot、上架代碼查價。
- [ ] 文件 checklist 完成：`04-data-model`、`06-ui`、`02-domain`、`03-flows`、`GLOSSARY` 與各 README 沒有第三種顯示說法。
- [ ] 全 repo 搜尋確認前端不再依賴工具結果的 `species_name`；必要的 fixture 也已清理。
- [ ] 所有修改的程式碼檔案低於 200 行。
- [ ] 沒有 API 契約、schema、LLM 提示詞、卡片版面或 tooltip 樣式的變更。
- [ ] 既有查無行情、候選名稱選擇、上架候選代碼與 ADR-0016 契約測試維持綠。
- [ ] 在 `## Comments` 記錄 `npm test` 結果、文件核對結果，以及任何刻意延後的項目與原因。

**Source:** `.scratch/market-card-display-name/spec.md` 的「Testing Decisions」、「Out of Scope」與「Further Notes」。

## Comments

只有 01、02 都完成後才開始；若驗證發現文件與程式有第三種說法，先更新 spec 再修正，不要直接改程式。
