# 文件稽核報告（DOCUMENT AUDIT）

**日期**：2026-12-15
**範圍**：README、AGENTS、GLOSSARY、backend/README、e2e/README、docs/spec/、docs/adr/、docs/api/、docs/agents/、.scratch/
**稽核方式**：逐份比對目前程式（backend routes／lib、frontend 頁面與 API 模組、package.json、環境變數、種子資料）後修正文件，並新增 `npm run docs:check` 自動檢查。

> ⚠️ 重要背景：稽核期間，儲存層正由 json-server 遷移至 PostgreSQL（`.scratch/postgres-migration/`，commits `d86c7c2` → `c3c5383` 且仍在進行）。本報告與文件以 **PostgreSQL 目標狀態** 為準。稽核當下 `npm test` 為 337 pass／415 fail，全數集中在後端（測試與 e2e harness 尚未接上 Postgres，屬遷移 issue 07–11 範圍），與本次文件修改無關。

> ✅ **後續更新（同日稍晚）**：遷移已完成並提交（`d86c7c2`、`c3c5383`、`62bbca1`、`7526920`、`95b1d20`），涵蓋 async 路由、交易邊界、Postgres 測試 harness、ADR-0018 與文件同步。本報告第九節「實際修改清單」中，backend README、docs/spec/01／04／05／07、docs/spec/08、`tools/check-docs.js`、`package.json` 的 `docs:check` 已由遷移提交吸收；本稽核保留的增量為 GLOSSARY 精簡、ADR 0007／0011／0013／0015 取代標記、docs/api 與 docs/spec/02／03 微調，以及本報告與 `.scratch/README.md` 索引。

---

## 一、文件總覽

| 文件 | 狀態 | 說明 |
| --- | --- | --- |
| `README.md` | 已修改 | 縮減 AI／API／架構細節，改為介紹＋導覽；補 PostgreSQL 啟動流程 |
| `AGENTS.md` | 未動 | OpenCode 仍可正確讀取 |
| `GLOSSARY.md` | 已修改 | 只保留名詞與簡短定義；流程／AI／計算規則改指 docs/spec 與 ADR |
| `backend/README.md` | 已修改 | 移除端點表與 AI 行為重複；保留啟動／環境變數／資料庫／開發／FAQ |
| `e2e/README.md` | 未動 | 內容仍準確（e2e harness 尚未遷移，仍用暫存 db.json） |
| `docs/spec/` | 已修改 | 新增 `08-ai-assistant.md`；修正 01／03／04／07 過時內容 |
| `docs/adr/` | 已修改 | 0007／0011／0013／0015／0017 加「現行狀態」與取代標記 |
| `docs/api/README.md` | 已修改 | 文字微調（override 時機、updateProfile 欄位） |
| `docs/agents/` | 未動 | 工作流程文件仍有效 |
| `.scratch/` | 已修改 | 新增 `.scratch/README.md` 索引，區分進行中／待處理／可封存 |

## 二、過時文件清單

| 文件 | 過時內容 | 狀態 |
| --- | --- | --- |
| 根 `README.md` | 自述「後端為 json-server 模擬服務」、`db.json` 首次建立機制 | ✅ 已修正為 PostgreSQL |
| `backend/README.md` | 標題「後端（json-server）」、「現況 json-server」章節 | ✅ 已修正 |
| `docs/spec/04-data-model.md` | 「資料儲存在 db.seed.json，執行時複製為 db.json」 | ✅ 已修正 |
| `docs/spec/07-roadmap.md` | 主要位置路徑多處缺 `backend/`／`frontend/assets/js/` 前綴、`pages/settings.js` 等失效路徑 | ✅ 已修正 |
| `docs/adr/0007` | 仍描述「商品詳情頁」「訂單項目快照」 | ✅ 已加部分取代標記 |
| `docs/adr/0011` | 正文仍含 `BUY`／商品推薦／交易房／`search_products`／「找魚」 | ✅ 已加現行狀態說明 |
| `docs/adr/0013` | 正文「非地區問題誤用在地工具回 `LLM_GUARD_REJECTED`」已於 2026-11-23 調整，但僅記在文末 | ✅ 已加頂部「現行狀態」導引 |
| `docs/adr/0015` | 正文「交易房不變」 | ✅ 已加取代標記 |
| `docs/spec/03-flows.md` F12 | CLI 未列出 `--days 7|30` | ✅ 已補 |

## 三、重複文件清單

| 重複內容 | 出現位置 | 狀態 |
| --- | --- | --- |
| AI 行為／環境變數 | 根 README「AI 助手（Beta）」與 `backend/README.md` 幾乎逐字重複 | ✅ 根 README 已移除，集中至 backend README（env）＋`docs/spec/08-ai-assistant.md`（行為） |
| 端點表 | `backend/README.md`、`docs/api/README.md`、`docs/spec/05-api.md` 三份重複 | ✅ backend README 端點表已移除，改指 docs/api；spec/05 與 docs/api 為規格／前端視角的既定分工 |
| 魚種代碼字典展開規則 | `GLOSSARY.md` 與 `docs/adr/0016` 重複 | ✅ GLOSSARY 改為一句定義＋指 ADR-0016 |
| 錯字修正／基本模式／暫存縣市等 AI 流程細節 | `GLOSSARY.md` 與 `docs/spec/02/05` 重複 | ✅ GLOSSARY 精簡 |

## 四、文件矛盾清單

| 矛盾 | 說明 | 狀態 |
| --- | --- | --- |
| 使用者角色語言 | `docs/spec/01-overview.md` 寫「平台不出現買家／釣客角色語言」，與 GLOSSARY「買家／賣家二元角色」不一致 | ✅ 已改為「買家／賣家」 |
| 測試帳號 | `backend/README.md` 只列 2 位使用者，種子實際有 4 位 | ✅ 已補齊 4 位 |
| 遷移狀態 | 文件原述 json-server，程式已遷向 PostgreSQL | ✅ 已對齊目標狀態 |
| `npm test` 全綠 | `07-roadmap.md` 驗收條件原寫全綠，但遷移期間後端測試失敗 | ✅ 已加註說明 |

## 五、錯誤說明

1. **儲存層描述錯誤**（已確認）：`README.md`、`backend/README.md`、`docs/spec/04-data-model.md` 描述 json-server `db.json`，已改為 PostgreSQL（doc JSONB＋查詢投影、`docker compose`、`db:migrate`／`db:seed`）。
2. **`07-roadmap.md` 路徑錯誤**（已確認）：多處「主要位置」路徑缺專案前綴或指向不存在檔案（如 `pages/settings.js`），已更正為實際路徑。
3. **CLI 選項缺漏**（已確認）：`market-fetch.js` 支援 `--days 7|30`，文件未列，已補。
4. **`docs/api/README.md` updateProfile 描述不完整**（已確認）：漏掉縣市、區，已補。
5. **e2e harness 仍用暫存 json**（待驗證）：`e2e/scripts/start-backend.js`、`e2e/config.js`、`playwright.config.js` 仍以 `FISHMATCH_DB` 複製 seed 到 `e2e/.data/db.json`；server.js 已不再讀 `FISHMATCH_DB`。此屬遷移 issue 11（測試接 Postgres）範圍，遷移完成前 e2e 無法起後端。

## 六、建議保留文件

- 根目錄 `README.md`、`AGENTS.md`、`GLOSSARY.md`、`package.json`、`package-lock.json`（依任務要求，不移動）。
- `docker-compose.yml`、`.env.example`、`playwright.config.js`：部署／環境設定，屬根目錄慣例位置。
- `docs/spec/`、`docs/adr/`、`docs/api/`、`docs/agents/`、`e2e/README.md`、`backend/README.md`：現行規格與工作流程。
- `.scratch/postgres-migration/`：進行中，Agent 工作流程仍需使用。
- `.scratch/assistant-model-local-routing/`、`.scratch/local-conditions-direct/`、`.scratch/review-fixes-2026-12/`：被 `docs/adr/0013` 明確實用，保留原地。

## 七、建議移動文件

- 無。根目錄除上述設定檔外沒有應移入 `docs/` 的文件；本次未移動任何檔案以避免破壞相對路徑與連結。

## 八、建議封存文件

以下 `.scratch/` 目錄 ticket 皆已 `resolved`，屬歷史紀錄，可封存（移到 `.scratch/archive/`，搬移前先搜尋引用）。本次**未實際搬移**，改以 `.scratch/README.md` 索引標記，避免誤改歷史引用：

`ai-review-fixes-2026-11`、`assistant-market-followup`、`condition-10-and-repair`、`cwa-weather`、`fish-platform`、`fish-platform-remediation`、`intent-prefix-and-per-catty`、`listing-flow-order`、`llm-assistant`、`llm-assistant-remediation`、`llm-assistant-remediation-2`、`llm-listing`、`local-conditions`、`local-conditions-review-followup`、`personal-profile`、`product-card-place-display`、`product-lifecycle`、`publish-dedup`、`publish-dedup-followup`、`reposition-as-listing-tool`、`reposition-as-listing-tool-followup`、`reposition-mobile-review-fixes`、`review-fixes-2026-11`、`review-fixes-2026-11-followup`、`review-fixes-2026-12`、`review-followups`、`species-exact-name-priority`、`species-name-normalization`、`species-name-normalization-followup`、`species-slot-priority`、`trade-room-redesign`。

## 九、實際修改清單

| 檔案 | 動作 |
| --- | --- |
| `README.md` | 重寫：縮減、補 PostgreSQL 啟動、文件導覽、移除 AI 設定與端點細節 |
| `backend/README.md` | 重寫：移除端點表與 AI 行為，保留啟動／環境變數／資料庫／開發／FAQ，測試帳號補 4 位 |
| `GLOSSARY.md` | 精簡：只留名詞與簡短定義，流程／規則改指 docs/spec 與 ADR |
| `docs/spec/08-ai-assistant.md` | 新增：集中 AI 助手行為規格 |
| `docs/spec/README.md` | 補 08 檔案地圖與閱讀順序 |
| `docs/spec/01-overview.md` | 角色語言修正 |
| `docs/spec/03-flows.md` | CLI 補 `--days` |
| `docs/spec/04-data-model.md` | 儲存層描述改 PostgreSQL |
| `docs/spec/07-roadmap.md` | 修正路徑、遷移狀態與驗收註記 |
| `docs/api/README.md` | 文字微調 |
| `docs/adr/0007、0011、0013、0015、0017` | 加取代／現行狀態標記 |
| `.scratch/README.md` | 新增索引 |
| `tools/check-docs.js` | 新增文件一致性檢查（連結／npm script／端點／環境變數） |
| `package.json` | 新增 `docs:check` script |

## 十、仍待人工確認項目

| 項目 | 標記 |
| --- | --- |
| e2e 與後端測試 harness 接上 Postgres（遷移 issue 07–11）後，README 的 `npm run test:e2e` 描述是否仍需調整 | 待驗證 |
| `db:seed` 需在 `db:migrate` 之後執行；README 已按此順序，請於有 Postgres 的環境實跑確認 | 待驗證 |
| `.scratch/` 歷史目錄是否實際搬入 `archive/`（本次僅索引標記，未搬移） | 建議改善 |
| `docs/api/README.md` 與 `docs/spec/05-api.md` 端點表仍存在「規格／前端視角」雙份，若想完全單一來源可再收斂 | 建議改善 |
| `backend/db.json` 是否仍被追蹤或殘留（json-server 移除後應不再使用） | 待驗證 |
| 是否新增 `ADR-0018`（PostgreSQL＋JSONB 取代 json-server）——屬遷移 issue 12，非本次範圍 | 待驗證 |

## 附：驗證結果

- `node tools/check-docs.js`：通過，未發現問題（連結、npm script、端點、環境變數一致）。
- `npm test`：337 pass／415 fail（失敗集中後端，屬進行中的 PostgreSQL 遷移，非本次文件修改造成）。
- OpenCode 讀取 `AGENTS.md`：未改動，不受影響。
