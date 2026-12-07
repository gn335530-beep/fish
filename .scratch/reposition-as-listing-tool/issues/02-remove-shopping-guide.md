# 02: 移除對話式導購與商品諮詢

**What to build:** AI 助手不再提供買方導購能力。問「找魚／今天有什麼魚」不再回商品推薦卡；`search_products` 工具、`BUY` 意圖、商品推薦卡與指涉（「第 2 個」「這尾」）全部移除。助手只剩：對話式上架、行情問答、一般問答（`CHAT`／`WEB`）與在地資訊（天氣／海況／潮汐／釣魚建議）。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 問「今天有什麼魚」「有沒有石斑」不再回商品推薦卡，助手不提供找魚
- [x] `search_products` 工具從 AI 回覆端點移除；`BUY`／`PRODUCT_RECOMMEND` 意圖不再產生商品卡
- [x] 指涉解析移除；助手不再記住商品卡順序
- [x] 行情問答、天氣／海況／潮汐／釣魚建議、一般問答仍正常運作
- [x] 魚種解析（`species_code` 候選、錯字修正）在上架流程仍正常（與導購共用但保留）
- [x] 相關測試移除或更新

## Comments

- 2026-12-08：已實作。移除 `search_products` 工具、`BUY`／`PRODUCT_RECOMMEND` 意圖、前端 `shopping`／`referents`／商品推薦卡與商品諮詢；助手引導句改為上架／行情／天氣。`last_cards`／`selected_product_id` 不再寫入或送給模型。行情、在地資訊、一般問答與上架魚種解析維持不變。文件同步留待 08 一併處理。
