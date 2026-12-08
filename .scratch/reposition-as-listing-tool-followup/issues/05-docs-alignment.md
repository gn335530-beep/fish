# 05: 文件與行為對齊

**What to build:** 把文件裡與程式不一致的管理確認、API 權限、個人頁入口與舊端點方法修正，讓維護者只看文件也能得到正確行為。

**Blocked by:** 03

**Status:** resolved

- [x] UI 文件只說下架與刪除前確認，並註明重新上架立即執行。
- [x] API 文件的 delist／relist／delete 權限欄改為「擁有者」。
- [x] 領域文件的自己的個人頁列出「上架」「編輯個人資訊」「管理商品」，公開頁維持沒有任何按鈕。
- [x] 舊重新定位 spec 的 assistant 端點方法由 `GET` 修正為 `POST`。
- [x] 文件與程式一致；這一輪不新增 ADR。

## Comments

- 2026-12-08：已實作。`docs/spec/06` 與 `docs/spec/03` 的管理操作改為「下架與刪除前確認；重新上架立即執行」；`docs/api/README.md` 的 delist／relist／delete 權限改為「擁有者」；`docs/spec/02` 自己的個人頁補上「編輯個人資訊」；舊重新定位 spec 的 assistant 端點由 `GET` 修正為 `POST`。公開頁仍維持沒有任何按鈕，未新增 ADR。
