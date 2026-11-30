# 04: 最終整合驗證

**What to build:** 三個切片一起完成後，釣客與買家看到的名稱、候選、行情與文件都一致；這個收尾沒有改變既有行情、上架、候選或 API 契約。

**Blocked by:** 01, 02, 03

**Status:** resolved

- [x] `npm test` 全綠，並在 Comments 記錄測試數。
- [x] 手動 API 驗證：青嘴、嘉鱲、竹筴魚、其他魚類/下雜魚、白蝦都能得到正確候選；青嘴行情查詢成功。
- [x] 手動確認 `/api/market/prices` 仍只接受 `code`，沒有改成接受名稱。
- [x] 文件 checklist 通過：UI 規格、領域與資料模型規格、ADR-0016、API 規格、API README、GLOSSARY、backend README 沒有互相矛盾的說法。
- [x] 所有修改的程式碼檔案低於 200 行。
- [x] 沒有 schema、快取或 API 回應形狀變更。
- [x] 在 Comments 記錄手動驗證結果與任何刻意延後的項目。

**Source:** `.scratch/species-name-normalization-followup/spec.md` 的 Testing Decisions 與 Out of Scope。

## Comments

2026-11-30 完成。`npm test`：896 項全綠。手動 API 驗證（fake upstream、獨立的暫存 DB）：`青嘴`→2191、`嘉鱲`→1161、`竹筴魚`→2074、`其他魚類/下雜魚`→1169、`下雜魚`→404、`白蝦`→4015；`/api/market/quote?q=青嘴` 回 `found:true`、`species_code:2191`；`/api/market/prices?q=青嘴` 回 400 `INVALID_SPECIES`，`?code=2191` 回 200。文件 checklist 逐項核對，沒有第三種說法。沒有 schema、快取或 API 回應形狀變更；沒有延後項目。
