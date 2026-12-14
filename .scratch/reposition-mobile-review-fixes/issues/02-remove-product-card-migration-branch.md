# 02: 移除 product 卡啟動修復分支

**What to build:** 啟動資料修復完全不再讀取舊 `product` 卡作為對話線索；舊 `product` 卡資料原樣保留並維持一般純文字 fallback，既有商品、草稿卡與文字的正規化行為不變，資料正規化測試反映淘汰後的契約。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 啟動資料正規化不再以舊 `product` 卡的 `product_id` 辨識或選取要正規化的對話；只保留商品舊標題文字等非卡片型別線索。
- [x] 舊 `product` 卡資料不改寫、不刪除、不轉檔；渲染維持既有純文字 fallback，不出現專用卡片或交易按鈕。
- [x] 舊冷凍商品、同房草稿卡、上架訊息與回覆文字仍一起正規化；無關房間與新建立商品不被改寫；只剩示意行情時不硬造資料。
- [x] 測試改為驗證舊 `product` 卡本身條件與標題不變，且不再單獨促成同房草稿卡或文字正規化；既有商品、草稿與文字正規化案例維持全綠。

## Comments

- 2026-12-15：已實作。移除 `listingConversations` 讀取 `message.card.product_id` 的分支，只以商品舊標題文字線索定位房間；`product-data` 測試改為驗證舊 `product` 卡不變且不再單獨促成同房草稿／文字正規化，其餘正規化案例維持通過。
