# 一支釣

一支釣是以原生 HTML、CSS 與 JavaScript 建置的**智能上架工具**：釣客用對話把當日漁獲上架，查行情、天氣與海況；個人頁就是一份可分享的菜單。後端為 json-server 模擬服務，前端與後端分離於 `frontend/` 與 `backend/`。

> 產品規格見 [`docs/spec/`](./docs/spec/README.md)，名詞定義見 [`GLOSSARY.md`](./GLOSSARY.md)。

## 快速開始

```bash
npm install
npm run backend
```

另開終端機：

```bash
npm run web
```

開啟 <http://localhost:8080/>。`npm run web` 已關閉快取；前端預設連線到同主機的 `3001` 埠，其他 API 設定見[後端說明](./backend/README.md)。

後端第一次啟動時會從 `backend/db.seed.json` 建立 `backend/db.json`（不進版控）。要重置示範資料，刪除 `backend/db.json` 再啟動即可；也可用 `FISHMATCH_DB` 指定其他路徑。

若使用其他靜態伺服器，請以 `frontend/` 作為網站根目錄：

```bash
python -m http.server 8010 --directory frontend
```

## 功能

- 登入／註冊與個人設定。
- 對話式上架：魚種、尾數、處理方式、照片、整批售價。
- 官方行情卡與魚種代碼候選。
- 天氣、海況、潮汐、釣魚建議、一般問答與網路搜尋。
- 個人頁菜單：公開頁只顯示上架中商品；自己的頁面可上架、下架、重新上架與刪除。
- 分享 `profile.html?id=<user_id>`。

沒有今日漁獲頁、導購、商品諮詢、交易房、訂單、協議、購物車、評價或交易紀錄。

## AI 助手（Beta）

助手預設使用規則引擎，不會呼叫外部服務。若要在本機啟用 LLM 文字回覆，請在 `backend/.env` 設定：

```bash
LLM_ENABLED=true
GEMINI_API_KEY=your-gemini-key
```

可選設定：

| 變數 | 預設 | 說明 |
| --- | --- | --- |
| `LLM_MODEL` | `gemini-3.5-flash-lite` | 使用的模型 |
| `LLM_TIMEOUT_MS` | `15000` | 一般 LLM 回覆的總期限 |
| `LLM_ADVICE_TIMEOUT_MS` | `12000` | 釣魚建議該輪的總期限 |
| `LOCAL_TIMEOUT_MS` | `6000` | 天氣／海況／潮汐直回與來源重查的工具期限 |
| `LLM_SEARCH_TIMEOUT_MS` | `15000` | 執行 `web_search` 的回合期限 |
| `LLM_PREFILL_TOOL` | `true` | 釣魚建議與未來天氣先執行在地工具並預填 |
| `LLM_WEB_SEARCH` | `false` | 啟用網路搜尋工具 |
| `TAVILY_API_KEY` | 空 | Tavily 金鑰 |
| `CWA_API_KEY` | 空 | 中央氣象署金鑰 |

行為重點：

- 每次只回答最新一句；歷史取最近 10 則。
- 行情、天氣、海況與潮汐數字只來自唯讀工具結果。
- 今天／現在的天氣、海況與潮汐由後端直接查工具並回固定文字，不呼叫模型；未來天氣走模型並使用 7 日預報。
- 釣魚建議由模型依完整海況包回覆；資料不足不呼叫模型。
- 需要縣市時優先採用訊息中的縣市，其次暫存縣市，最後設定縣市；暫存資訊只存在該助手房 30 分鐘。
- AI 回覆預設不顯示來源卡；只有明確要求時才顯示最多 3 個來源。
- `LLM_ENABLED=true` 時上架草稿也由模型驅動；失敗切回基本模式。
- `LLM_ENABLED=false` 或缺少金鑰時，天氣／海況／潮汐直回仍可查；其他問題安靜回到規則引擎。
- 助手不提供找魚、商品推薦或站內交易。

這是 **soft launch beta**，不承諾 SLA、稽核或資料落地。完整設定與回覆規則見[後端說明](./backend/README.md)的 AI 助手章節；設計取捨見 [ADR-0011](./docs/adr/0011-hybrid-llm-assistant.md)、[ADR-0013](./docs/adr/0013-local-conditions-and-hidden-sources.md)、[ADR-0015](./docs/adr/0015-model-driven-listing.md) 與 [ADR-0017](./docs/adr/0017-reposition-as-listing-tool.md)。

## 測試

```bash
npm test
```

使用 Node 內建 `node:test` 執行 `backend/test/` 與 `frontend/test/`；後端測試使用暫存資料庫，不會動到開發資料。

瀏覽器視覺案例使用 Playwright：

```bash
npx playwright install chromium
npm run test:e2e
```

E2E 會啟動測試後端與靜態前台，使用固定行情資料，不會呼叫真實批發行情。設定與 baseline 規則見 [`e2e/README.md`](./e2e/README.md)。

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
backend/                  本機開發用模擬 API
  lib/                    共用邏輯（含行情、氣象與 AI 工具）
  routes/                 端點實作
  scripts/                行情 CLI
  test/                   後端整合測試（使用暫存資料庫）
  seed-assets/            種子示範圖片（進版控，掛在 /uploads 下）
  db.seed.json            可提交的種子資料
  db.json                 執行時資料（不進版控）
  uploads/                使用者上傳圖片（不進版控）
e2e/                      Playwright 瀏覽器案例與固定 fixture
tools/                    本機靜態伺服器
docs/spec/                產品規格
docs/adr/                 架構決策紀錄
docs/api/                 API 規格文件
```

## 開發慣例

JavaScript 與 CSS 依職責拆分，單一檔案不超過 200 行；HTML 保留為可直接提供的靜態頁面。修改功能、行為或介面時，請同步更新 `docs/spec/`、`docs/adr/`、`GLOSSARY.md` 與相關 `README.md`。
