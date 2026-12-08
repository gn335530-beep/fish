# 04: 淘汰 product 卡的前端與 legacy 支援

**What to build:** 舊訊息裡的 `product` 卡只以一般純文字卡片呈現；前端、AI 歷史摘要與啟動資料修復都不再為這個型別保留專用邏輯。完成後，平台不再宣稱支援商品推薦卡。

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] `renderCard` 對 `product` 卡只輸出既有的純文字 fallback（卡片標題），不得出現 `fm-card--product`、`fm-msg--product`、「洽談購買」「聊聊」、地區或地址。
- [ ] 訊息卡片的 class 對照與 CSS 不再有 `product` 專用 selector。
- [ ] AI 對話歷史摘要不再有 `product` 專用描述；舊 `product` 卡只會落入一般卡片摘要或文字。
- [ ] 啟動資料修復不再更新 `product` 卡；商品與草稿卡的正規化行為保持不變。
- [ ] 前端與後端測試更新，`product-data` 測試移除 `product` 卡斷言；`npm test` 全綠，且沒有新增或修改的程式檔超過 200 行。
- [ ] 不做舊資料遷移、刪除或轉檔；舊資料列可以留下，但不再被視為可渲染或可寫入的型別。
