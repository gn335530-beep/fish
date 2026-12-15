# 後端

以 Express 掛載自訂路由，提供登入、會員、商品、對話、助手 AI 回覆（beta）、官方魚種代碼字典、行情與上傳 API。資料層使用 PostgreSQL（doc JSONB ＋ 查詢投影欄位）。不是正式後端，不能用於正式環境。

> 儲存層已由 json-server 遷移至 PostgreSQL；取捨見 [ADR-0018](../docs/adr/0018-postgresql-jsonb-store.md)，遷移設計見 [`.scratch/postgres-migration/spec.md`](../.scratch/postgres-migration/spec.md)。

## 啟動

在專案根目錄執行：

```bash
npm install
docker compose up -d db   # 啟動 PostgreSQL 16（具名 volume）
npm run db:migrate        # 建立 schema（首次）
npm run db:seed           # 灌入示範種子資料
npm run backend           # 預設 http://localhost:3001
```

預設 `http://localhost:3001`，可用 `PORT` 更換。前端預設連線到同主機的 `3001` 埠。`npm run backend` 啟動時會依序：連線 → 套用 schema migration → 同步市場對照 → 正規化商品，DB 未就緒時不接收請求。

## 環境變數

| 變數 | 預設 | 說明 |
| --- | --- | --- |
| `PORT` | `3001` | 後端埠號 |
| `DATABASE_URL` | `postgres://fishmatch:fishmatch@localhost:5432/fishmatch` | PostgreSQL 連線 |
| `LLM_ENABLED` | `false` | `true`／`1` 才呼叫模型 |
| `GEMINI_API_KEY` | 空 | 啟用時必填；缺少回 `LLM_NOT_CONFIGURED` |
| `LLM_MODEL` | `gemini-3.5-flash-lite` | 模型 |
| `LLM_TIMEOUT_MS` | `15000` | 一般回覆總期限 |
| `LLM_ADVICE_TIMEOUT_MS` | `12000` | 釣魚建議該輪期限 |
| `LOCAL_TIMEOUT_MS` | `6000` | 在地工具期限 |
| `LLM_SEARCH_TIMEOUT_MS` | `15000` | 執行 `web_search` 的回合期限 |
| `LLM_PREFILL_TOOL` | `true` | 釣魚建議與未來天氣預填在地工具 |
| `LLM_WEB_SEARCH` | `false` | 啟用 Tavily 網路搜尋 |
| `TAVILY_API_KEY` | 空 | Tavily 金鑰 |
| `CWA_API_KEY` | 空 | 中央氣象署金鑰；缺少時天氣回查不到、潮汐降級 |
| `FISHMATCH_MARKET_UPSTREAM` | 官方行情網址 | 測試用上游覆寫 |

`npm run backend` 會先載入根目錄 `.env`，再載入 `backend/.env`；既有環境變數優先。根目錄 `.env.example` 提供 `DATABASE_URL` 範例。

## 資料庫

```bash
npm run db:migrate           # 套用版本化 schema migration
npm run db:seed              # 清空並從 db.seed.json 灌入種子
```

- 每張表以 `doc JSONB` 為唯一事實來源，另抽少數查詢欄供索引；schema 見 `backend/migrations/001_initial_schema.sql`。
- `db.seed.json` 是唯一可提交的種子來源，涵蓋 users／products／conversations／messages／counters；5 個行情表由啟動流程同步建立。
- 可讀 ID（`prd_／conv_／msg_`）與訊息 `seq` 語意不變；訊息 `seq` 由 Postgres `SEQUENCE` 產生。

### 開發、測試與正式資料

- **開發資料**：`npm run backend` 寫入的會員、商品、對話與行情，都存在 `DATABASE_URL` 指向的 Postgres（預設本機 `fishmatch`，docker compose 具名 volume）。後端或容器重啟後資料仍保留，除非刪除 volume；`npm run db:seed` 會清空並回到 `db.seed.json` 的種子狀態。
- **測試資料**：`npm test` 的每個後端測試檔建立獨立命名的 Postgres 測試庫，結束時刪除；`npm run test:e2e` 每次重建 `fishmatch_e2e`。測試不會讀寫開發資料；「測試不儲存／資料不保留」指的是這些臨時測試庫，不是網站本身無法儲存資料。
- **正式使用資料**：目前沒有正式環境。未來上線時，使用者資料會寫進正式環境的資料庫，與本機開發資料分離；正式環境安全（密碼雜湊、Token 持久化、上傳檔頭驗證）尚未實作，見 `docs/spec/07-roadmap.md`。
- 少數狀態只存記憶體、重啟後遺失：登入 Token、助手暫存縣市／海域（見 `docs/spec/04-data-model.md`）。
- `backend/db.json` 是 json-server 時代遺留的本機檔案，已加入 `.gitignore`，程式不再使用；請勿把它當成現行資料庫。

### 資料表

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

## 開發方式

```text
backend/
  server.js       啟動（async 初始化：連線 → migration → 市場對照 → 商品正規化）
  app.js          middleware、靜態目錄、路由掛載
  routes/         auth / users / products / product-lifecycle / chat /
                  chat-messages / ai / conversation-delete / market /
                  market-catalog / uploads
  lib/            auth / store / db / migrate / startup / units /
                  product-stock / product-pricing / product-data / quantities /
                  conversations / regions / conditions/ / ai/ / market/ / http
  migrations/     版本化 schema migration
  scripts/        market-fetch.js（行情 CLI）、db-migrate.js、db-seed.js
  test/           node:test 整合測試
  db.seed.json    可提交的種子資料
  seed-assets/    種子示範圖片（掛在 /uploads 下）
```

行情按需抓取：

```bash
npm run market:fetch -- 2201
npm run market:fetch -- 土魠魚 --date 2026-10-22
npm run market:fetch -- 土魠魚 --days 30
npm run market:fetch -- --status
```

## API 契約

端點、權限、請求／回應格式見 [`docs/api/README.md`](../docs/api/README.md) 與 [`docs/spec/05-api.md`](../docs/spec/05-api.md)。錯誤回應為 `{ "success": false, "code": "代碼", "message": "說明" }`；未預期的伺服器錯誤回 500 `INTERNAL_ERROR`。Token 只存在記憶體，重啟後需重新登入。

已移除並回 404：`POST /api/users/seller-consent`、所有 `/api/deals/*`、`POST /api/reviews/submit`、`GET /api/reviews`。

## AI 助手（Beta）

助手房可接 Google AI Studio（Gemini Developer API）；預設關閉，關閉或缺少金鑰時走規則引擎，不需要網路。行為規格見 [`docs/spec/08-ai-assistant.md`](../docs/spec/08-ai-assistant.md)；環境變數見上表；設計取捨見 ADR-0011、ADR-0013、ADR-0015 與 ADR-0017。

## 測試

```bash
npm test
npm run test:e2e
```

`npm test` 使用 `node:test` 執行 `backend/test/` 與 `frontend/test/`。執行前需先 `docker compose up -d db`；後端測試每個檔案建立自己的唯一 Postgres 測試庫（套 migration、灌 fixture、結束時刪除），可平行執行且不會讀寫開發資料，連線帳號需有 `CREATEDB` 權限（compose 預設 superuser 已具備）。

## 測試帳號

種子資料（`db.seed.json`）內建 4 位使用者：

| 使用者 | 電話 | 密碼 |
| --- | --- | --- |
| 使用者 1 | `0912345678` | `seller123` |
| 使用者 2 | `0987654321` | `buyer123` |
| 使用者 3 | `0912345673` | `3456789` |
| 使用者 4 | `0900000000` | `000000` |

## 常見問題

- **改種子後畫面沒變**：執行 `npm run db:seed` 重建種子資料。
- **前端連不上後端**：確認 `npm run backend` 在 `3001` 埠，且前端未用 `window.HAISEN_API_BASE` 指向別處。
- **後端啟動失敗（連線）**：確認 `docker compose up -d db` 已啟動，且 `DATABASE_URL` 指向正確的 Postgres。
- **行情查無資料**：先確認官方代碼字典已同步（`/api/market/codes`），以及上游可用；查無資料回「暫無行情」是刻意的。
