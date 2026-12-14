# 04: 淘汰 product 卡的前端與 legacy 支援

**What to build:** 舊訊息裡的 `product` 卡只以一般純文字卡片呈現；前端、AI 歷史摘要與啟動資料修復都不再為這個型別保留專用邏輯。完成後，平台不再宣稱支援商品推薦卡。

**Blocked by:** 03

**Status:** resolved

- [x] `renderCard` 對 `product` 卡只輸出既有的純文字 fallback（卡片標題），不得出現 `fm-card--product`、`fm-msg--product`、「洽談購買」「聊聊」、地區或地址。
- [x] 訊息卡片的 class 對照與 CSS 不再有 `product` 專用 selector。
- [x] AI 對話歷史摘要不再有 `product` 專用描述；舊 `product` 卡只會落入一般卡片摘要或文字。
- [x] 啟動資料修復不再更新 `product` 卡；商品與草稿卡的正規化行為保持不變。
- [x] 前端與後端測試更新，`product-data` 測試移除 `product` 卡斷言；`npm test` 全綠，且沒有新增或修改的程式檔超過 200 行。
- [x] 不做舊資料遷移、刪除或轉檔；舊資料列可以留下，但不再被視為可渲染或可寫入的型別。

## Comments

- 2026-12-08：已實作。`messages.js` 移除 `fm-msg--product` 對照，`chat-bubbles.css` 與 `home-assistant.css` 移除 product selector；`renderCard` 對舊 `product` 卡只輸出 `fm-card--plain` 標題 fallback。AI 歷史摘要移除商品卡專用描述，舊卡只留「卡片：product」。啟動資料修復不再更新 product 卡，但保留唯讀的對話線索，讓只剩舊卡的對話仍能正規化同房草稿與文字；`product-data` 測試移除 product 卡更新斷言，另補唯讀線索的行為測試。新增前端 fallback 測試與後端歷史摘要測試，種子資料測試也把 `product` 列入禁止卡片。`npm test` 通過、`npm run test:e2e` 通過。
- 2026-12-15：後續更正（review 修正）。啟動資料修復已移除舊 `product` 卡的 `product_id` 唯讀對話線索分支；舊卡資料維持不變並只走純文字 fallback，不再單獨促成同房草稿或文字正規化。`product-data` 測試改為驗證此淘汰後契約，其餘商品、草稿卡與文字正規化案例不變。詳見 `.scratch/reposition-mobile-review-fixes/`。
