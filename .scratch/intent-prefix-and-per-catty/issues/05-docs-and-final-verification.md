# 05: 文件同步與最終驗證

**What to build:** 確認意圖前綴剝除、「每斤」等價與意圖排序的行為變更都已反映在相關文件，且整體測試與檔案行數符合規範。

**Blocked by:** 02、03、04

**Status:** resolved

- [x] GLOSSARY 與本 spec 一致反映意圖前綴剝除、「每斤」等價與賣魚意圖優先，沒有殘留舊描述。
- [x] 相關文件（流程、領域、API、UI 規格與各 README）與程式一致；確認不需更新之處也無虞，ADR 方向未被推翻。
- [x] `npm test` 全綠。
- [x] 所有程式檔案 ≤ 200 行。
- [x] 回寫各 ticket 的完成註記。

## Comments

- 同步 `docs/spec/02-domain.md`、`docs/spec/03-flows.md`、`docs/adr/0015-model-driven-listing.md` 與 `condition-10-and-repair/spec.md` 後續變更段落；API／UI 規格與 README 無衝突。
- 新增與修改的程式檔皆 ≤ 200 行；`npm test` 全綠（753 pass、0 fail）。
