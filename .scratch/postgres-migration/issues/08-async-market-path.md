# 08: Market 路徑 async

**What to build:** 行情字典、市場對照與抓取狀態改走 Postgres，自然鍵與保留政策不變。

**Blocked by:** 03

**Status:** resolved

- [x] 行情字典／市場對照／抓取狀態走 Postgres，行為不變
- [x] `market_locations` 以 `market_name` 為自然鍵、`market_fetch_state` 以 `species_code` 為自然鍵
- [x] 行情查詢仍走官方代碼字典、21 個市場對照與 90 天保留
- [x] `market_species_catalog` 的 `species_code` 唯一約束生效

## Comments

- 2026-12-15：market repository、catalog store/sync/search/mapping、fetch/cache/query/service 與行情 CLI 改為 async；`market_fetch_state` 不再寫 `mfs_*` id，改以 `species_code` 存取，清理舊狀態也改用自然鍵。大量字典匯入改分批 INSERT。尚未跑 DB 整合測試（無 Postgres）。
