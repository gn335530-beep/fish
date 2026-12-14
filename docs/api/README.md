# 一支釣 API 與前端用戶端

> 對外 API 契約以 [`docs/spec/05-api.md`](../spec/05-api.md) 為準。本文件整理前端 `window.HaisenAPI` 與目前端點。

## 基本設定

- API base 由 `frontend/assets/js/config.js` 設定，預設目前主機的 `3001` 埠；可在載入 `config.js` 之後、`api/client.js` 之前用 `window.HAISEN_API_BASE` 覆寫。
- 請求使用 JSON；需登入的端點帶 `Authorization: Bearer <token>`。
- Token 與會員資料存在 `localStorage` 的 `haisen_token_v1`、`haisen_user_v1`。
- 價格以整批總價儲存與回傳；`price_per_taijin` 是每台斤售價（可選），前台不自動換算。

## 端點

| 方法 | 路徑 | 權限 | 說明 |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | 公開 | 註冊，回 `token`、`user`；需 `city` |
| `POST` | `/api/auth/login`、`/api/auth/signin` | 公開 | 登入 |
| `GET` | `/api/auth/me` | 登入 | 目前會員 |
| `PUT` | `/api/users/profile` | 登入 | 更新暱稱、電話、頭像、縣市、區、地址、legacy 銀行欄位 |
| `GET` | `/api/users/{id}` | 公開 | 只回 `id`、`display_name`、`avatar_url`、`region` |
| `GET` | `/api/products` | 公開 | 只回上架中商品；支援 `region`、`species`、`seller_id`、`limit` |
| `GET` | `/api/products/mine` | 登入 | 自己的所有商品（上架中／已下架） |
| `GET` | `/api/products/{id}` | 公開 | 單一商品 |
| `POST` | `/api/products/create` | 登入 | 上架；可帶 `species_code`、`client_request_id` |
| `POST` | `/api/products/{id}/delist` | 擁有者 | 下架自己的商品 |
| `POST` | `/api/products/{id}/relist` | 擁有者 | 重新上架自己的已下架商品 |
| `DELETE` | `/api/products/{id}` | 擁有者 | 刪除已下架商品 |
| `GET` | `/api/conversations` | 登入 | 自己的助手房清單 |
| `POST` | `/api/conversations/assistant` | 登入 | 每次建立一間新的助手房 |
| `GET` | `/api/conversations/{id}/messages` | 參與者 | 訊息，支援 `after_seq`、`limit` |
| `POST` | `/api/chat/message` | 參與者 | 送出訊息；卡片型別限 `draft`、`market_quote`、`draft_cancel`、`sources` |
| `POST` | `/api/ai/reply` | 參與者（助手房） | AI 回覆（beta） |
| `PUT` | `/api/conversations/{id}/context` | 參與者（助手房） | 更新助手 context |
| `POST` | `/api/conversations/{id}/read` | 參與者 | 標記已讀 |
| `POST` | `/api/conversations/{id}/clear` | 參與者（助手房） | 清除舊訊息 |
| `DELETE` | `/api/conversations/{id}` | 參與者 | 刪除助手房與訊息 |
| `GET` | `/api/market/codes` | 公開 | 官方魚種代碼字典 |
| `GET` | `/api/market/quote` | 公開 | 名稱→代碼→價格整合查詢 |
| `GET` | `/api/market/prices` | 公開 | 代碼查價；每次請求重抓 |
| `GET` | `/api/market/markets` | 公開 | 市場對照 |
| `POST` | `/api/uploads` | 登入 | 上傳圖片（base64 data URL） |

以下端點已移除並回 404：`POST /api/users/seller-consent`、所有 `/api/deals/*`、`POST /api/reviews/submit`、`GET /api/reviews`。

## 公開個人資訊

```json
{
  "id": 1,
  "display_name": "陳阿海",
  "avatar_url": "/uploads/avatar-chen.svg",
  "region": "新北市"
}
```

不回電話、地址、評分、驗證、成交數或銀行欄位。

## 商品回應

商品回應包含 `title`、`fish_species`、`species_code`、`quantity`、`available`、`unit_price`、`avg_weight_kg`、`region`、`location`、`listed_at`、`delisted_at` 與 `status`。

`status` 只有 `ACTIVE`（上架中）與 `DELISTED`（已下架）。沒有 `sold_quantity`、`reserved_quantity`、`PARTIALLY_RESERVED`、`SOLD_OUT` 或行情快照。

## AI 助手（Beta）

`POST /api/ai/reply` 只接受助手房參與者。請求帶 `conversation_id`、`message_id` 與 `context`；端點不寫訊息、不改 context。回應含 `handled`、`intent`、`slots`、`reply_text`、`sources`、`tool_results`、`error_code` 與 `retryable`。

- 意圖：`SELL`、`MARKET`、`CANCEL`、`EDIT`、`CHAT`、`WEB`、`UNKNOWN`。
- `SELL`／`MARKET`／`CANCEL`／`EDIT` 不產生文字；`CHAT`／`WEB` 才寫入 `reply_text`。
- 唯讀工具：`get_market_price`、`get_local_conditions`、`web_search`（需啟用）、`lookup_species`（listing 模式）。
- 今天／現在的天氣、海況與潮汐由後端直回，不呼叫模型；未來天氣與釣魚建議走模型。
- 沒有 `BUY`、`PRODUCT_RECOMMEND`、`search_products`、商品推薦卡或指涉。
- 失敗回 200 + `handled:false`；配額／429 可重試；在地直回與後備例外回 `handled:true`。

完整環境變數與規則見 [`backend/README.md`](../../backend/README.md)。

## 前端公開函式

| 函式 | 用途 |
| --- | --- |
| `getToken()` / `setToken()` | 讀寫本機 Token |
| `getUser()` / `setUser()` | 讀寫本機會員資料 |
| `register({ phone, password, nick, city })` | 註冊並保存登入狀態 |
| `login({ phone, password })` | 登入並保存登入狀態 |
| `me()` | 以 Token 取得並同步會員資料 |
| `getPublicUser(id)` | 取得公開個人資訊 |
| `updateProfile(payload)` | 更新暱稱、電話、頭像、縣市、區與地址 |
| `logout()` | 清除本機登入狀態 |
| `listProducts(params)` | 取得公開上架中商品 |
| `listMyProducts()` | 取得自己的所有商品 |
| `delistProduct(id)` / `relistProduct(id)` / `deleteProduct(id)` | 商品生命週期 |
| `createProduct(payload)` | 建立商品 |
| `getProduct(id)` | 取得單一商品 |
| `photoUrl(path)` | 將 `/uploads/...` 轉成可顯示網址 |

## 頁面初始化

- `08-api-init.js` 只負責導覽、個人選單與 `syncSessionFromApi()`。
- `syncSessionFromApi()` 有 Token 時呼叫 `me()`；401／403 或只有會員資料而沒有 Token 時清除登入狀態。
- 首頁示範與助手使用 `/api/ai/reply`；行情用 `/api/market/*`。
- 個人頁公開資料用 `getPublicUser(id)` 與 `listProducts({ seller_id })`；自己的頁面用 `listMyProducts()`。
- 設定頁用 `me()` 載入、`updateProfile()` 儲存；頭像先上傳 `/api/uploads`。

## 錯誤處理

- 連線失敗 `status = 0`，訊息為「無法連線到伺服器，請確認後端已啟動」。
- HTTP 非成功或 `success: false` 時，依序取 `message`、`error`，否則顯示 `HTTP <狀態碼>`。
