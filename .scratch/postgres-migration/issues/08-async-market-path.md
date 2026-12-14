# 08: Market 路徑 async

**What to build:** 行情字典、市場對照與抓取狀態改走 Postgres，自然鍵與保留政策不變。

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] 行情字典／市場對照／抓取狀態走 Postgres，行為不變
- [ ] `market_locations` 以 `market_name` 為自然鍵、`market_fetch_state` 以 `species_code` 為自然鍵
- [ ] 行情查詢仍走官方代碼字典、21 個市場對照與 90 天保留
- [ ] `market_species_catalog` 的 `species_code` 唯一約束生效
