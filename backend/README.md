# 後端（json-server）

以 json-server 的 JSON 檔案儲存資料，並用自訂路由提供登入、會員、商品、對話、助手 AI 回覆（beta）、官方魚種代碼字典、行情與上傳 API。不是正式後端，不能用於正式環境。

## 啟動

在專案根目錄執行：

```bash
npm install
npm run backend
```

預設 `http://localhost:3001`，可用 `PORT` 更換。前端預設連線到同主機的 `3001` 埠。

執行時資料庫為 `backend/db.json`（不進版控）；第一次啟動從 `backend/db.seed.json` 建立。**改過種子後要刪除 `backend/db.json` 再重啟**，否則會沿用舊資料。`FISHMATCH_DB` 可指定其他路徑。

行情按需抓取：

```bash
npm run market:fetch -- 2201
npm run market:fetch -- 土魠魚 --date 2026-10-22
npm run market:fetch -- --status
```

前端請以 `frontend/` 為根目錄提供：

```bash
python -m http.server 8000 --directory frontend
```

## 目錄

```text
backend/
  server.js       啟動
  app.js          middleware、靜態目錄、路由掛載
  lib/            auth / store / db-file / units / product-stock /
                  product-pricing / product-data / quantities / conversations /
                  regions / conditions/ / ai/ (含 tools/) / market/ / http
  routes/         auth / users / products / product-lifecycle / chat /
                  chat-messages / ai / conversation-delete / market /
                  market-catalog / uploads
  scripts/        market-fetch.js（行情 CLI）
  test/           node:test 整合測試（使用暫存資料庫）
  db.seed.json    可提交的種子資料
  seed-assets/    種子示範圖片（掛在 /uploads 下）
  db.json         執行時資料（不進版控）
  uploads/        使用者上傳圖片（不進版控）
```

## 資料表

| 資料表 | 用途 |
| --- | --- |
| `users` | 會員、頭像、地址、legacy 銀行欄位 |
| `products` | 上架商品（唯一真實來源） |
| `conversations` | 助手房 |
| `messages` | 對話訊息與卡片 |
| `market_prices` | 批發行情（平均價、交易量、養殖旗標） |
| `market_species_catalog` | 官方新鮮代碼字典 |
| `market_catalog_state` | 字典同步狀態與 24 小時快取 |
| `market_locations` | 21 個批發市場 → 縣市 |
| `market_fetch_state` | 每個代碼的抓取狀態與快取時間 |

`deals`、`reviews`、交易房與法規確認欄位已移除。

## 端點

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| `POST` | `/api/auth/register` | 建立會員並回傳登入 Token |
| `POST` | `/api/auth/login`、`/api/auth/signin` | 登入 |
| `GET` | `/api/auth/me` | 目前會員；需登入 |
| `PUT` | `/api/users/profile` | 更新暱稱、電話、頭像、縣市、區、地址與 legacy 銀行欄位 |
| `GET` | `/api/users/{id}` | 公開個人資訊：`id`、`display_name`、`avatar_url`、`region` |
| `GET` | `/api/products` | 只回上架中商品；支援 `region`、`species`、`seller_id`、`limit` |
| `GET` | `/api/products/mine` | 自己的所有商品（上架中／已下架） |
| `GET` | `/api/products/{id}` | 單一商品 |
| `POST` | `/api/products/create` | 上架商品；整批售價必填、每台斤與重量選填；可帶 `species_code`、`client_request_id` |
| `POST` | `/api/products/{id}/delist` | 下架自己的商品 |
| `POST` | `/api/products/{id}/relist` | 重新上架自己的已下架商品 |
| `DELETE` | `/api/products/{id}` | 刪除已下架商品 |
| `GET` | `/api/conversations` | 只回自己的助手房 |
| `POST` | `/api/conversations/assistant` | 每次建立一間新的助手房 |
| `GET` | `/api/conversations/{id}/messages` | 房間訊息（`after_seq` 增量） |
| `POST` | `/api/chat/message` | 送出訊息；卡片型別限 `draft`、`market_quote`、`draft_cancel`、`sources` |
| `POST` | `/api/ai/reply` | 助手 AI 回覆（beta） |
| `PUT` | `/api/conversations/{id}/context` | 更新助手 context |
| `POST` | `/api/conversations/{id}/read` | 標記已讀 |
| `POST` | `/api/conversations/{id}/clear` | 清除助手房舊訊息 |
| `DELETE` | `/api/conversations/{id}` | 刪除助手房與訊息 |
| `GET` | `/api/market/codes` | 官方代碼字典 |
| `GET` | `/api/market/quote` | 名稱→代碼→價格整合行情 |
| `GET` | `/api/market/prices` | 代碼行情；每次請求重抓 |
| `GET` | `/api/market/markets` | 市場對照 |
| `POST` | `/api/uploads` | 上傳圖片（base64 data URL） |

已移除並回 404：`POST /api/users/seller-consent`、所有 `/api/deals/*`、`POST /api/reviews/submit`、`GET /api/reviews`。

錯誤回應為 `{ "success": false, "code": "代碼", "message": "說明" }`。Token 只存在記憶體，重啟後需重新登入。

## AI 助手（Beta）

助手房可接 Google AI Studio（Gemini Developer API）。**預設關閉**；關閉或缺少金鑰時走規則引擎，不需要網路。

`npm run backend` 會自動載入 `backend/.env`；既有環境變數優先。

| 環境變數 | 預設 | 說明 |
| --- | --- | --- |
| `LLM_ENABLED` | `false` | `true`／`1` 才呼叫模型 |
| `GEMINI_API_KEY` | 空 | 啟用時必填；缺少回 `LLM_NOT_CONFIGURED` |
| `LLM_MODEL` | `gemini-3.5-flash-lite` | 模型 |
| `LLM_TIMEOUT_MS` | `15000` | 一般回覆總期限 |
| `LLM_ADVICE_TIMEOUT_MS` | `12000` | 釣魚建議該輪期限 |
| `LOCAL_TIMEOUT_MS` | `6000` | 在地工具期限 |
| `LLM_WEB_SEARCH` | `false` | 啟用 Tavily 網路搜尋 |
| `TAVILY_API_KEY` | 空 | Tavily 金鑰 |
| `LLM_SEARCH_TIMEOUT_MS` | `15000` | 執行 `web_search` 的回合期限 |
| `LLM_PREFILL_TOOL` | `true` | 釣魚建議與未來天氣預填在地工具 |
| `CWA_API_KEY` | 空 | 中央氣象署金鑰；缺少時天氣回查不到、潮汐降級 |

一般天氣使用 CWA F-D0047-091 與 O-A0001-001；海況使用 Open-Meteo；潮汐使用 CWA F-A0021-001。

- `POST /api/ai/reply` 只接受助手房參與者；不寫訊息、不改 context。
- 意圖：`SELL`、`MARKET`、`CANCEL`、`EDIT`、`CHAT`、`WEB`、`UNKNOWN`。平台意圖只回 slots；`CHAT`／`WEB` 才寫文字。
- 唯讀工具：`get_market_price`、`get_local_conditions`、`web_search`、`lookup_species`（listing）。每輪最多 2 次。
- 已移除 `BUY`、`PRODUCT_RECOMMEND` 與 `search_products`；模型輸出這些值視為無效。
- 今天／現在的天氣、海況與潮汐由後端直回，不呼叫模型；未來天氣與釣魚建議走模型。
- 地區優先序：訊息縣市 → 暫存縣市 → 設定縣市；海況：明確海域 → 縣市主要海域 → 暫存海域。
- 來源預設隱藏；只有明確要求時重跑工具並回最多 3 個來源。
- 模型或工具失敗一般回 HTTP 200 + `handled:false`；配額／429 `retryable:true`；在地直回與後備例外為 `handled:true`。
- 上架草稿由模型驅動；失敗切換基本模式，仍可用規則完成。模型不能發布、下架或刪除商品。
- log 只記 request id、使用者 id、intent、token 數、耗時、工具名稱與錯誤碼。

## 測試

```bash
npm test
npm run test:e2e
```

`npm test` 使用 `node:test` 執行 `backend/test/` 與 `frontend/test/`；後端測試使用各自的暫存資料庫，不會讀寫 `db.json`。

## 測試帳號

| 身分 | 電話 | 密碼 |
| --- | --- | --- |
| 使用者 1 | `0912345678` | `seller123` |
| 使用者 2 | `0987654321` | `buyer123` |
