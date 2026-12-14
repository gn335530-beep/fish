# 06: Products 路徑 async

**What to build:** 商品列表、建立、下架、重新上架與刪除改走 Postgres，ID 格式、冪等鍵與衍生欄位行為不變。

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] 商品列表／建立／下架／重新上架／刪除走 Postgres，行為不變
- [ ] 商品 ID 維持 `prd_YYYYMMDD_NNN`，硬刪後不重用
- [ ] `client_request_id` 冪等：同釣客同鍵重送回同一商品
- [ ] 衍生欄位（`available`、`unit_price`、`avg_weight_kg`、`status`）仍是讀取時計算
- [ ] 上架中／已下架兩態與時間欄位（`listed_at`／`delisted_at`）不變
