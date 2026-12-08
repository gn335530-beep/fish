# 06: 商品兩態與公開資料收斂

**What to build:** 交易與評價移除後，收斂資料模型。商品只剩「上架中／已下架」兩態，`GET /api/products` 只回上架中；`GET /api/users/:id` 公開白名單只回 `id`／`display_name`／`avatar_url`／`region`；移除 `sold_quantity`、保留尾數、評分、驗證、成交筆數、法規確認等失效欄位；重建種子資料（移除 deals／reviews／交易房／法規確認，商品清掉已售欄位）。

**Blocked by:** 04 移除評價系統與交易紀錄、05 移除交易房與訂單

**Status:** resolved

- [x] 商品狀態只剩「上架中／已下架」，無「已售出」「洽談中」
- [x] `GET /api/products` 只回上架中商品，回應無 `sold_quantity`／保留尾數欄位
- [x] `GET /api/users/:id` 只回 `id`／`display_name`／`avatar_url`／`region`，不回電話、地址、評分、驗證、成交筆數
- [x] 使用者資料移除評分、驗證、成交筆數、法規確認等失效欄位
- [x] 商品資料移除已售尾數與其衍生欄位
- [x] 種子資料重建，移除 deals／reviews／交易房對話與相關訊息卡，商品留乾淨的上架示範
- [x] 相關測試更新

## Comments

- 2026-12-08：已實作。商品收斂為兩態，公開列表只回上架中；公開個人資訊只回四個白名單欄位，前端會員快取同步移除失效欄位。`db.seed.json` 重建為乾淨使用者、上架商品與三間助手房，移除 deals／reviews／交易房訊息。文件同步留待 08。
