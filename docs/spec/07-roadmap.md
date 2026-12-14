# 07 路線圖與驗收

**狀態**：✅ 重新定位完成；🟡 PostgreSQL 儲存層遷移已實作（ADR-0018），待真 Postgres 環境實跑驗收

## 目前狀態

| 能力 | 狀態 | 主要位置 |
| --- | --- | --- |
| 登入／註冊與會員快取 | ✅ | `backend/routes/auth.js`、`frontend/assets/js/api/auth.js` |
| 設定頁 | ✅ | `frontend/pages/settings.html`、`frontend/assets/js/pages/settings.js` |
| 對話式上架（規則） | ✅ | `frontend/assets/js/demo/ai/listing*.js` |
| 模型驅動上架 | ✅ | `backend/lib/ai/listing*.js`、ADR-0015 |
| 魚種代碼候選與錯字修正 | ✅ | `backend/lib/market/catalog-*`、`backend/lib/ai/listing-species.js` |
| 官方行情與行情卡 | ✅ | `backend/routes/market.js`、`frontend/assets/js/demo/views/market-card.js` |
| 天氣／海況／潮汐直回 | ✅ | `backend/lib/ai/local-direct.js`、ADR-0013／0014 |
| 釣魚建議 | ✅ | `backend/lib/ai/fishing-advice.js` |
| 一般問答與網路搜尋 | ✅ | `backend/lib/ai/`、ADR-0011 |
| 個人頁菜單 | ✅ | `frontend/pages/profile.html`、`frontend/assets/js/profile/` |
| 商品兩態與管理 | ✅ | `backend/routes/products.js`、`backend/routes/product-lifecycle.js` |
| 首頁三 tab 示範區 | ✅ | `frontend/pages/index.html`、`frontend/assets/js/pages/home-assistant*.js` |
| 登入後前往個人頁 | ✅ | `frontend/assets/js/pages/login.js` |
| 上架後前往個人頁 | ✅ | `frontend/assets/js/demo/flow.js`、`frontend/assets/js/demo/actions.js` |
| 法規靜態免責 | ✅ | `frontend/pages/login.html` |
| PostgreSQL 儲存層 | ✅ | `backend/lib/store.js`、`backend/migrations/`、ADR-0018 |

## 已移除

- 今日漁獲頁與首頁今日漁獲區塊。
- 對話式導購、`BUY`、`PRODUCT_RECOMMEND`、`search_products`、商品推薦卡、商品諮詢與指涉。
- 交易房、訂單、訂單草稿、購物車、協議、面交、逾時、交易紀錄。
- 雙向評價、星等、標籤、評分、驗證、成交數與黑名單。
- 第一次販賣的法規確認卡與 `seller-consent` 端點。
- 商品詳情頁、商品列表頁與右側個人抽屜。
- 已售出／洽談中狀態、保留尾數與庫存扣減。

## 驗收條件

1. 新使用者說「我要賣魚」直接進入上架，不顯示法規卡。
2. 問「今天有什麼魚」「有沒有石斑」不會產生商品推薦卡。
3. 首頁只有助手示範區，三個分頁且無「找魚」。
4. `/api/reviews/*`、`/api/deals/*`、`/api/users/seller-consent` 都回 404。
5. `GET /api/products` 只回上架中商品，無 `sold_quantity`／保留欄位。
6. `GET /api/users/:id` 只回 `id`、`display_name`、`avatar_url`、`region`。
7. 公開個人頁只顯示上架中商品，沒有任何按鈕；自己的頁面有「上架」「編輯個人資訊」與「管理商品」。
8. 由個人頁發起上架並發布成功時回到自己的個人頁；首頁示範 CTA 留在助手。登入／註冊成功也前往自己的個人頁。
9. 導覽「我的」只有個人資訊、設定、登出；沒有抽屜。
10. 行情、天氣、海況、潮汐、釣魚建議與一般問答仍正常。
11. `npm test` 與 `npm run test:e2e` 全綠；單一程式碼檔案 ≤ 200 行（`npm test` 需先 `docker compose up -d db`）。目前僅完成語法與文件檢查，尚未在真 Postgres 環境實跑。

## 後續

- 正式環境安全（密碼雜湊、Token 持久化、上傳檔頭驗證）。
- 金流、物流與站內聯絡仍不在範圍；若未來要做，需重新設計交易與隱私模型。
