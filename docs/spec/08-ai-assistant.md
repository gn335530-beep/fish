# 08 AI 助手（Beta）

**狀態**：✅ 已實作（soft launch beta）

這是 AI 助手行為的唯一規格來源。環境變數與金鑰見 [`backend/README.md`](../../backend/README.md)；設計取捨見 [ADR-0011](../adr/0011-hybrid-llm-assistant.md)、[ADR-0013](../adr/0013-local-conditions-and-hidden-sources.md)、[ADR-0014](../adr/0014-cwa-weather.md)、[ADR-0015](../adr/0015-model-driven-listing.md)、[ADR-0016](../adr/0016-species-name-normalization.md) 與 [ADR-0017](../adr/0017-reposition-as-listing-tool.md)。

## 模式

- **規則引擎**：`LLM_ENABLED` 關閉或缺少金鑰時的預設；不呼叫外部服務，可完成上架、行情、取消與修改。
- **模型模式**：`LLM_ENABLED=true` 且有金鑰時啟用；模型只回傳結構化結果，不寫入平台。

## 意圖

`SELL`、`MARKET`、`CANCEL`、`EDIT`、`CHAT`、`WEB`、`UNKNOWN`。

- 平台意圖 `SELL`／`MARKET`／`CANCEL`／`EDIT`：只回 slots，不產生文字；由規則引擎執行。
- 回覆意圖 `CHAT`／`WEB`：才寫 `reply_text`；`WEB` 表示該輪成功使用網路資料。
- `BUY`、`PRODUCT_RECOMMEND`、`search_products` 已移除；模型輸出這些值視為無效並 fallback 規則引擎。

## 唯讀工具

- `get_market_price`：官方行情。
- `get_local_conditions`：縣市天氣（`mode=weather`）或海域海況與潮汐（`mode=sea`）。
- `web_search`：Tavily；需 `LLM_WEB_SEARCH=true` 與金鑰。
- `lookup_species`：listing 模式的官方魚種字典精確候選。

每輪最多 2 次工具呼叫。模型不能建立、修改、發布、下架或刪除商品。

## 在地資訊

- 今天／現在的天氣、海況與潮汐由後端直接執行工具並回固定文字，不呼叫模型，也不受 `LLM_ENABLED`／金鑰影響。
- 明天、後天、這週或本週的明確天氣走模型並使用 7 日預報；未來天氣模型失敗不拿今日資料冒充。
- 釣魚建議由模型依完整海況包回覆（偏適合／需注意／偏不適合）；資料不足、模型失敗或 LLM 關閉時回缺少項目或海況資料＋無法產生建議的說明。
- 國外地點天氣走 `web_search`，不拿台灣海況或潮汐冒充。
- 地區優先序：訊息縣市 → 暫存縣市 → 設定縣市；海況：明確海域 → 縣市主要海域 → 暫存海域。都沒有時先詢問。
- 暫存縣市／海域只在該助手房有效，30 分鐘後失效，刪除對話時清除；只存在後端記憶體，重啟後遺失。

## 上架（listing 模式）

- `mode === "listing"` 且有草稿時，`POST /api/ai/reply` 改用 listing 契約：模型回 `reply_text`、`corrections`、`draft_changes`、`protected_names`、`condition_proposal`、`condition_ask`、`next_action`。
- `draft_changes` 只接受 `fish_species`、`quantity`、`condition`、`price`、`price_per_taijin` 五個白名單欄位；官方代碼與照片不由模型提供。
- 數字（`quantity`／`price`／`price_per_taijin`）必須出現在釣客這一則訊息，否則整輪丟棄（`LLM_GUARD_REJECTED`）。
- 魚種以官方代碼字典為唯一權威；多候選回問、查無問一次、釣客可保留原字串。錯字修正只接受魚種與處理方式欄位。
- 處理方式最多 10 字且不能只有數字或單位；「每斤」視同「每台斤」。
- 模型失敗（逾時、429、無金鑰、上游錯誤或格式錯誤）時切換**基本模式**，顯示一次提示並改走規則；`basic_mode` 寫進該房 context，開新助手房才重試模型。欄位驗證失敗只丟棄該輪，不切換基本模式。

## 來源

- 回覆預設不附來源，回覆文字也不出現 URL。
- 只有明確要求連結、出處或查證時，才重查工具並回最多 3 個來源；來源只由後端工具結果產生，不暫存。

## 錯誤與重試

- 模型／工具失敗回 HTTP 200 + `handled:false` + `error_code`；配額／429 帶 `retryable:true`。
- 不可重試錯誤預設安靜回到規則引擎；規則也無法處理且可重試時，顯示提示與「重試」，重試沿用同一個 `message_id`。
- 在地直回與後備例外回 `handled:true`。

## 限制與隱私

- 歷史只取最近 10 則使用者／助手訊息；電話、Email、身分證字號與地址先遮蔽。
- 模型輸出上限 1024 tokens；回覆文字上限 500 字。
- 行情、天氣、海況與潮汐數字只來自使用者訊息或後端工具結果，模型自填數字一律丟棄。
- log 只記 request id、使用者 id、intent、token 數、耗時、工具名稱與錯誤碼；不記訊息、prompt 或金鑰。
