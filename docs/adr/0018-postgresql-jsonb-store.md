# ADR-0018：PostgreSQL＋JSONB 取代 json-server

**狀態**：已採用（2026-12-15）

## 背景

後端原本用 json-server（lowdb）把全部資料放在單一 `backend/db.json`。每次寫入都重寫整檔，沒有交易、併發控制、索引或 schema migration；兩個請求同時寫入時可能互相覆寫，檔案損損即全部資料遺失。API 契約、畫面與網域行為已經穩定，這次要換的是持久層實作，而不是產品行為。

## 決策

1. **引擎用 PostgreSQL 16。** 以根目錄 `docker compose up -d db` 提供單一 `db` service，具名 volume 保存資料，healthcheck 用 `pg_isready`。後端仍以 `npm run backend` 在本機執行，透過 `DATABASE_URL` 連線；不使用 ORM 或 build step，直接依賴原生 `pg` 驅動並全面非同步。
2. **schema 保持文件導向。** 每個集合一張表：主鍵（或自然鍵）＋少數抽取查詢欄（供 `WHERE`／`ORDER BY`／索引）＋`doc JSONB NOT NULL`。`doc` 是唯一事實來源，抽取欄位只是寫入時的投影；`all()` 仍回傳原本的文件形狀。版本化 SQL migration 存在 `backend/migrations/`，已套用版本記錄在 `schema_migrations`。
3. **保留既有 store 介面並加上交易邊界。** `all`、`findById`、`insert`、`setAll`、`dropCollection`、`patch`、`remove`、`nextCode`、`nextStableCode`、`nextProductCode`、`bumpStableCode`、`nextNumericId`、`nextSeq` 名稱與語意不變，全部改為 async。新增 `transaction(fn)`：從連線池取 client、`BEGIN`、把具交易語意的存取介面傳給 `fn`、成功 `COMMIT`、丟錯 `ROLLBACK`。商品建立、訊息寫入、房間建立／刪除與每日流水號計數器都包進交易；`messages.seq` 改由 Postgres `SEQUENCE` 提供。
4. **保留應用層可讀 ID。** `prd_／conv_／msg_` 加台灣日期與三位流水號的格式不變；每日計數器存在 `counters` 表，硬刪後仍不重用 ID。訊息 `seq` 改由 sequence 產生，序號可能出現缺口，但輪詢只取「大於上次序號」，單調遞增保證不變。
5. **啟動與測試都明確切換。** 啟動順序為連線 → migration → 市場對照同步 → 商品正規化 → 才開始接收請求。`db.seed.json` 仍是唯一可提交種子來源，`db:seed` 清空後灌入 5 個種子集合；5 個行情表由啟動流程同步建立。`npm test` 跑在真 Postgres 測試庫上，每個測試檔建立自己唯一命名的測試庫、套 migration、灌 fixture、結束時刪除。

## 取捨

- **好處**：有真正的交易、併發控制、索引與 schema 版本；資料在容器重啟後仍在；測試直接驗證 SQL、JSONB 與交易語意；常見查詢欄有索引可用。
- **代價**：本機與 CI 需要先啟動 Postgres（`docker compose up -d db`）；資料存取全面變成 async，呼叫點必須補 `await`；JSONB 投影欄位需隨寫入維護，若投影與文件不一致要靠寫入層與測試守住；種子重建需要明確執行 `db:migrate`／`db:seed`。
- **刻意不做**：完整正規化、ORM／TypeScript、從既有開發 `db.json` 遷移真實資料、密碼雜湊與 Token 持久化、正式環境部署與效能調校。

## 替代方案

- **完全正規化（訊息卡片拆表、read_at 拆表）**：查詢較直觀，但會把穩定的文件形狀拆散，改動範圍與 migration 成本遠高於這次目標；選 JSONB 文件形狀，只投影必要查詢欄。
- **繼續用 json-server／SQLite 單檔**：改動最小，但沒有交易與併發控制、沒有真正的索引與 migration，也無法驗證 SQL 能力；選 PostgreSQL。
- **引入 ORM 與 TypeScript**：可獲得型別與 schema 同步，但專案沒有 build step，且 store 介面已集中在一層；選原生 `pg`＋薄 SQL 層，依 200 行規範拆檔。

## 後果

- `json-server` 依賴移除，`express` 成為直接依賴；`backend/db.json` 與首次啟動複製 seed 的機制不再使用。
- API 路徑、請求／回應格式、錯誤碼、ID 格式、衍生欄位、聊天輪詢與 AI 行為不變；唯一允許的細微差異是 `messages.seq` 可能不連續。
- 記憶體狀態（Token、AI 地區暫存、in-flight 去重）維持在記憶體，不進資料庫。
- 文件與 ADR 同步更新；`GLOSSARY.md` 不需要因這次純實作變更而改動。
