# 一支釣

一支釣是以原生 HTML、CSS 與 JavaScript 建置的**智能上架工具**：釣客用對話把當日漁獲上架，查行情、天氣與海況；個人頁就是一份可分享的菜單。前端與後端分離於 `frontend/` 與 `backend/`。

> 產品規格見 [`docs/spec/`](./docs/spec/README.md)，API 契約見 [`docs/api/`](./docs/api/README.md)，名詞定義見 [`GLOSSARY.md`](./GLOSSARY.md)。

## 快速開始

```bash
npm install
docker compose up -d db   # 啟動 PostgreSQL
npm run db:migrate        # 建立 schema（首次）
npm run db:seed           # 灌入示範種子資料
npm run backend           # 後端，預設 http://localhost:3001
```

另開終端機：

```bash
npm run web               # 前端靜態伺服器，預設 http://localhost:8080
```

開啟 <http://localhost:8080/>。`npm run web` 已關閉快取；前端預設連到同主機的 `3001` 埠（可用 `window.HAISEN_API_BASE` 覆寫，見 [`docs/api/`](./docs/api/README.md)）。資料庫與環境變數見 [`backend/README.md`](./backend/README.md)。

## 主要功能

- 登入／註冊與個人設定。
- 對話式上架：魚種、尾數、處理方式、照片、整批售價與每台斤售價。
- 官方行情卡與魚種代碼候選。
- 天氣、海況、潮汐、釣魚建議、一般問答與網路搜尋。
- 個人頁菜單：公開頁只顯示上架中商品；自己的頁面可上架、下架、重新上架與刪除。
- 分享 `profile.html?id=<user_id>`。

平台不提供站內交易、訂單、協議、購物車、評價或交易紀錄。

## 技術架構

- 前端：原生 HTML／CSS／JS，`frontend/` 為網站根目錄；助手面板與對話引擎在 `assets/js/demo/`。
- 後端：Express 掛載自訂路由（`backend/routes/`）；資料層使用 PostgreSQL（`backend/lib/store.js`、`backend/migrations/`）。
- 測試：Node 內建 `node:test`（`backend/test/`、`frontend/test/`）＋ Playwright 視覺案例（`e2e/`）。
- 文件：`docs/spec/` 規格、`docs/adr/` 決策、`docs/api/` API 契約、`GLOSSARY.md` 名詞。

## 測試

```bash
npm test           # node:test，執行 backend/test/ 與 frontend/test/
npm run test:e2e   # Playwright（先執行 npx playwright install chromium）
npm run docs:check # 文件連結、指令與端點一致性檢查
```

後端測試需先 `docker compose up -d db`，每個測試檔會建立獨立命名的 Postgres 測試庫並在結束時刪除，不會動到開發資料；E2E 使用獨立資料庫與固定行情 fixture，不呼叫真實批發行情上游。詳見 [`e2e/README.md`](./e2e/README.md) 與 [`backend/README.md`](./backend/README.md)。

`npm run docs:check` 執行 `tools/check-docs.js`，唯讀檢查文件中的 `npm run` 指令、相對連結、API 端點與環境變數是否和程式一致；發現待確認項目時列出報告，仍以 0 結束（不阻斷流程）。

## 文件導覽

| 需求 | 文件 |
| --- | --- |
| 認識產品與功能 | [`docs/spec/01-overview.md`](./docs/spec/01-overview.md)、[`02-domain.md`](./docs/spec/02-domain.md) |
| 對照程式現況 | [`docs/spec/03-flows.md`](./docs/spec/03-flows.md) + [`05-api.md`](./docs/spec/05-api.md) |
| 查資料欄位 | [`docs/spec/04-data-model.md`](./docs/spec/04-data-model.md) |
| 查畫面與文案 | [`docs/spec/06-ui.md`](./docs/spec/06-ui.md) |
| 查 AI 助手行為 | [`docs/spec/08-ai-assistant.md`](./docs/spec/08-ai-assistant.md) |
| 查名詞 | [`GLOSSARY.md`](./GLOSSARY.md) |
| 查架構決策 | [`docs/adr/`](./docs/adr/) |
| 查 API 契約 | [`docs/api/README.md`](./docs/api/README.md) |
| 後端開發與環境變數 | [`backend/README.md`](./backend/README.md) |

## 專案結構

```text
frontend/                 前端（網站根目錄）
  index.html              入口，導向 pages/index.html
  pages/                  首頁、登入、個人頁、設定
  assets/css/             共用及頁面樣式
  assets/images/          網站圖片
  assets/js/api/          API 請求、會員、商品與行情
  assets/js/app/          共用互動與登入狀態
  assets/js/pages/        各頁專屬互動
  assets/js/demo/         助手面板與對話引擎
  test/                   前端單元測試
backend/                  後端（Express 自訂路由，資料層 PostgreSQL）
  routes/                 端點實作
  lib/                    共用邏輯（含行情、氣象、AI 與資料存取層）
  migrations/             版本化 schema migration
  scripts/                行情 CLI 與 db 腳本
  test/                   後端整合測試（使用暫存資料庫）
  db.seed.json            可提交的種子資料
  seed-assets/            種子示範圖片（掛在 /uploads 下）
e2e/                      Playwright 瀏覽器案例與固定 fixture
tools/                    本機靜態伺服器與文件檢查腳本
docs/spec/                產品規格
docs/adr/                 架構決策紀錄
docs/api/                 API 規格文件
```

## 開發慣例

JavaScript 與 CSS 依職責拆分，單一檔案不超過 200 行；HTML 保留為可直接提供的靜態頁面。修改功能、行為或介面時，請同步更新 `docs/spec/`、`docs/adr/`、`GLOSSARY.md` 與相關 `README.md`。
