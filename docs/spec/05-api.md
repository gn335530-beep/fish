# 05 API

**狀態**：✅ 已實作

所有回應為 JSON：成功 `{ success: true, message, data }`，失敗 `{ success: false, code, message }`。除公開端點外需 `Authorization: Bearer <token>`。只開放下列 `/api/*` 與 `/uploads`；其他路徑（含舊 json-server 預設路由）一律回 404 `NOT_FOUND`。

## 錯誤回應

- 驗證、權限、不存在與衝突：4xx（例如 404 `NOT_FOUND`、404 `PRODUCT_NOT_FOUND`、400 `CARD_TYPE_NOT_ALLOWED`；其餘代碼見各端點與後續章節）。
- 未預期的伺服器錯誤：500 `INTERNAL_ERROR`（`message` 為「伺服器錯誤」）。

## 端點

| 方法 | 路徑 | 權限 | 說明 |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | 公開 | 註冊；需 `username`、`password`、`display_name`、`city` |
| `POST` | `/api/auth/login`、`/api/auth/signin` | 公開 | 登入 |
| `GET` | `/api/auth/me` | 登入 | 目前會員 |
| `PUT` | `/api/users/profile` | 登入 | 更新暱稱、電話、頭像、縣市、區、地址、legacy 銀行欄位 |
| `GET` | `/api/users/:id` | 公開 | 只回 `id`、`display_name`、`avatar_url`、`region` |
| `GET` | `/api/products` | 公開 | 只回上架中商品；支援 `region`、`species`、`seller_id`、`limit` |
| `GET` | `/api/products/mine` | 登入 | 自己的所有商品（上架中／已下架），依 `listed_at` 新到舊 |
| `GET` | `/api/products/:id` | 公開 | 單一商品；不存在回 404 `PRODUCT_NOT_FOUND` |
| `POST` | `/api/products/create` | 登入 | 上架；整批售價必填、每台斤與重量選填；可帶 `species_code`、`client_request_id` |
| `POST` | `/api/products/:id/delist` | 擁有者 | 下架 |
| `POST` | `/api/products/:id/relist` | 擁有者 | 重新上架 |
| `DELETE` | `/api/products/:id` | 擁有者 | 刪除已下架商品 |
| `GET` | `/api/conversations` | 登入 | 只回自己的助手房 |
| `POST` | `/api/conversations/assistant` | 登入 | 建立一間新的助手房 |
| `GET` | `/api/conversations/:id/messages` | 參與者 | 訊息；支援 `after_seq`、`limit` |
| `POST` | `/api/chat/message` | 參與者 | 送出訊息 |
| `POST` | `/api/ai/reply` | 參與者（助手房） | AI 回覆；失敗回 200 + `handled:false` |
| `PUT` | `/api/conversations/:id/context` | 參與者（助手房） | 更新 context |
| `POST` | `/api/conversations/:id/read` | 參與者 | 標記已讀 |
| `POST` | `/api/conversations/:id/clear` | 參與者（助手房） | 清除舊訊息 |
| `DELETE` | `/api/conversations/:id` | 參與者 | 刪除助手房與訊息 |
| `GET` | `/api/market/codes` | 公開 | 官方魚種代碼字典 |
| `GET` | `/api/market/quote` | 公開 | 名稱→代碼→價格整合查詢 |
| `GET` | `/api/market/prices` | 公開 | 代碼查價；每次重抓 |
| `GET` | `/api/market/markets` | 公開 | 市場對照 |
| `POST` | `/api/uploads` | 登入 | 上傳圖片（base64 data URL） |

## 訊息卡片

`POST /api/chat/message` 的 `card` 必須是物件且帶 `type`。只接受 `draft`、`market_quote`、`draft_cancel`、`sources`；`product`、`deal`、`deal_cancelled`、`review`、`legal_consent` 或未知型別回 400 `CARD_TYPE_NOT_ALLOWED`。純文字、圖片與系統訊息不受影響。

## 已移除並回 404

- `POST /api/users/seller-consent`
- 所有 `/api/deals/*`：initiate、items、propose、respond、cancel、reinitiate、列表與單筆。
- `POST /api/reviews/submit`、`GET /api/reviews`。

## 商品回應

建立、列表、單筆與生命週期都會回衍生欄位：

| 欄位 | 說明 |
| --- | --- |
| `title` | `{魚種}（{尾數}尾 / {處理}）` |
| `fish_species` | 原文魚種 |
| `species_code` | 官方代碼或 `null` |
| `quantity` | 尾數 |
| `available` | 上架中時等於 `quantity`；已下架為 0 |
| `unit_price` | 整批售價／尾數，供內部計算 |
| `avg_weight_kg` | 每尾平均重量；重量空時為 `null` |
| `status` | `ACTIVE`／`DELISTED` |
| `region`, `location` | 地區 |
| `listed_at`, `delisted_at` | 上架與下架時間 |

沒有 `sold_quantity`、`reserved_quantity`、`PARTIALLY_RESERVED`、`SOLD_OUT` 或行情快照。

## 公開個人資訊

`GET /api/users/:id` 只回：

```json
{ "id": 1, "display_name": "陳阿海", "avatar_url": "/uploads/avatar.svg", "region": "新北市" }
```

不回電話、地址、評分、驗證、成交數、銀行欄位或法規確認。

## AI 回覆

`POST /api/ai/reply` 接受 `conversation_id`、`message_id`、`context`。端點不寫訊息、不改 context；文字由前端寫入 `POST /api/chat/message`。

意圖集合：`SELL`、`MARKET`、`CANCEL`、`EDIT`、`CHAT`、`WEB`、`UNKNOWN`。

- 平台意圖 `SELL`／`MARKET`／`CANCEL`／`EDIT` 只回 slots，不產生文字。
- `CHAT`／`WEB` 才寫 `reply_text`；`WEB` 表示該輪成功使用網路資料。
- `BUY`、`PRODUCT_RECOMMEND`、`search_products` 已移除；模型輸出這些值會被視為無效輸出，前端 fallback 規則引擎。

唯讀工具：

- `get_market_price`：官方行情。
- `get_local_conditions`：縣市天氣、海況與潮汐。
- `web_search`：Tavily；需 `LLM_WEB_SEARCH=true` 與金鑰。
- `lookup_species`：listing 模式的官方魚種字典精確候選。

每輪最多 2 次工具呼叫。今天／現在的天氣、海況與潮汐由後端直回，不呼叫模型；未來天氣與釣魚建議走模型。歷史取最近 10 則；個資先遮蔽；模型輸出上限 1024 tokens，回覆文字上限 500 字。

`tool_results` 只由後端產生：`market`（行情卡資料）、`local`（天氣／海況／潮汐與來源）。模型自填內容忽略。

錯誤：

- 驗證、權限：4xx。
- 模型／工具失敗：HTTP 200 + `handled:false` + `error_code`；必要時 `retryable:true`。
- 在地直回或後備：`handled:true`、`error_code:null`。

完整環境變數與回覆規則見 `backend/README.md`。

## 行情

`GET /api/market/codes?q=` 精確查官方名稱、衍生名稱、常見別名或代碼。

`GET /api/market/quote?q=&region=&date=&include=history&days=` 整合名稱→代碼→價格。查無名稱回 404 `SPECIES_NOT_FOUND`；多候選回 `AMBIGUOUS_SPECIES`；字典不可用回 503 `CATALOG_UNAVAILABLE`。

`GET /api/market/prices?code=&region=&date=&include=history&days=` 每次查詢重抓上游，失敗時用本機快取。
