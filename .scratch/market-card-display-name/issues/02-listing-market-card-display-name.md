# 02: 上架行情卡名稱鎖定與文件分工

**What to build:** 釣客上架時，行情卡即使以官方代碼查價，也顯示草稿的 `fish_species`；候選代碼選定後同樣保留原魚名。這個行為刻意與對話行情卡不同：對話卡用本次使用名稱，上架卡用商品草稿名稱。補測試鎖住上架卡，並把資料模型／UI 規格的 `species_name` 來源拆成「對話卡」與「上架卡」兩段。

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] 上架代碼查價：草稿 `fish_species: "石鱸"`、`species_code: 1511` → 行情卡 `species_name`「石鱸」、`official_name`「金龍、石鱸」，查價 `code=1511`。
- [ ] 上架候選代碼選定：先「我要賣石鱸」取得 1511／2511 候選，回「1511」→ 草稿 `fish_species` 仍是「石鱸」，行情卡 `species_name` 也是「石鱸」。
- [ ] 草稿沒有 `fish_species` 但有 `species_code` 時，行情卡回退官方名稱；若既有 seam 無法到達，則以卡片建構器的 fallback 行為測試或註記為防禦性行為。
- [ ] 資料模型規格把 `species_name` 拆成兩段：對話卡用本次使用名稱（純代碼用官方名稱）；上架卡用草稿 `fish_species`（沒有時用官方名稱）。
- [ ] UI 規格上架候選段補上「行情卡顯示草稿 `fish_species`」。
- [ ] 不改 ADR-0016 的代碼回覆契約；上架候選仍保留原 `fish_species`，只設定 `species_code`。
- [ ] 既有上架行情、候選選擇、查無行情測試維持綠。
- [ ] `npm test` 全綠，修改的程式碼檔案低於 200 行。

**Source:** `.scratch/market-card-display-name/spec.md` 的「上架行情卡」、「User Stories 15–17、22、24、28」與「Testing Decisions」的前端 assistant service 案例 8–9。

## Comments

上架行情卡目前已經傳入草稿 `fish_species`；這個 ticket 主要補回歸測試與文件分工，不改變商品名稱契約。
