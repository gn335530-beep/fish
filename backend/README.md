# 後端（json-server）

此服務以 json-server 的 JSON 檔案儲存資料，並用自訂路由提供登入、會員、商品、官方魚種代碼字典、對話、助手 AI 回覆（beta）、交易房、評價、行情與上傳 API。不是正式後端，不能用於正式環境。

## 啟動

在專案根目錄執行：

```bash
npm install
npm run backend
```

預設位址為 `http://localhost:3001`，可用 `PORT` 環境變數更換連接埠。
前端頁面會將 API base 設為「目前主機的 HTTP 3001 埠」；若使用其他主機，需調整 `frontend/assets/js/config.js`。

執行時資料庫預設為 `backend/db.json`（不進版控）；第一次啟動時會從 `backend/db.seed.json` 複製建立，之後保留開發資料。**`db.json` 是執行時資料，修改種子後必須刪除 `backend/db.json` 再重新啟動**，否則會沿用舊的會員、訂單、評價與商品。可用 `FISHMATCH_DB` 指定其他路徑。

行情按需抓取（查詢 API 每次重抓，CLI 使用快取）可手動執行：

```bash
npm run market:fetch -- 2201
npm run market:fetch -- 土魠魚 --date 2026-10-22
npm run market:fetch -- --status
```

網站本身請以 `frontend/` 作為根目錄提供：

```bash
python -m http.server 8000 --directory frontend
```

## AI 助手（Beta）

助手房可選擇接上 Google AI Studio（Gemini Developer API）產生文字回覆。**預設關閉**；關閉或缺少金鑰時，助手完全走原本的規則引擎，不需要網路。

`npm run backend` 會自動載入 `backend/.env`；已存在的環境變數優先，因此 E2E 與測試不會被本機金鑰影響。

| 環境變數 | 預設 | 說明 |
| --- | --- | --- |
| `LLM_ENABLED` | `false` | `true`／`1` 才呼叫模型 |
| `GEMINI_API_KEY` | 空 | 啟用時必填；缺少時回 `LLM_NOT_CONFIGURED` |
| `LLM_MODEL` | `gemini-3.5-flash-lite` | 可換模型，不需改程式 |
| `LLM_TIMEOUT_MS` | `15000` | 一般 LLM 回覆的總期限（含模型、工具與行情上游） |
| `LLM_ADVICE_TIMEOUT_MS` | `12000` | 釣魚建議該輪的總期限；在地工具另受 `LOCAL_TIMEOUT_MS` 限制 |
| `LOCAL_TIMEOUT_MS` | `6000` | 天氣／海況／潮汐直回與在地來源重查的工具期限；釣魚建議的在地工具也受此限 |
| `LLM_WEB_SEARCH` | `false` | `true` 且設定 Tavily 金鑰才提供網路搜尋工具 |
| `TAVILY_API_KEY` | 空 | Tavily 金鑰；缺少時不提供 `web_search` |
| `LLM_SEARCH_TIMEOUT_MS` | `15000` | 該回合執行 `web_search` 後的最長期限 |
| `LLM_PREFILL_TOOL` | `true` | 釣魚建議與改走模型的未來天氣問題由後端直接執行 `get_local_conditions` 並預填結果；只用在後端已確定工具與參數的情況；未分類口語與直回不使用 |
| `CWA_API_KEY` | 空 | 中央氣象署開放資料金鑰；缺少時天氣回「查不到即時天氣」、潮汐降級，海況仍可用 |

一般天氣使用中央氣象署 F-D0047-091 預報與 O-A0001-001 自動氣象站；海況使用 Open-Meteo Weather／Marine API，不需要金鑰；潮汐使用中央氣象署 F-A0021-001 開放資料。`CWA_API_KEY` 可到[氣象資料開放平臺](https://opendata.cwa.gov.tw/)註冊會員後取得授權碼。今天／現在的天氣、海況與潮汐問題由後端直接執行在地工具並組固定文字，不呼叫模型；明天、後天、這週或本週的明確天氣走模型並使用 7 日預報；`LLM_ENABLED=false` 或缺少 `GEMINI_API_KEY` 時直回仍可查，未來天氣回「查不到即時天氣」。釣魚建議仍由模型依完整海況包回覆。天氣、海況與潮汐上游也受 `LOCAL_TIMEOUT_MS` 約束；天氣預報失敗、逾時或缺少金鑰時回「查不到即時天氣」，不 fallback 回 Open-Meteo。地區暫存縣市與海域只存在記憶體，重啟後遺失。模型輸出上限固定 1024 tokens，AI 文字回覆仍以 500 字為上限。

- `POST /api/ai/reply` 只接受助手房與該房參與者；不寫入訊息、不修改 `context`。歷史以 `message_id` 為錨點，含它在內的最近 10 則；較新的訊息不會進入模型。
- 後端只送最近對話與白名單 context；手機、市話（含 `+886` 國際碼、括號或分隔區碼、4 碼區碼）、Email、身分證與具行政區錨點的地址會先換成 `[已遮蔽]`，一般文字中的「路」「弄」「市區」不觸發遮蔽，不送頭像或個人檔案。地區問題只把縣市放進 Gemini prompt，不送區或地址；天氣把縣市送給中央氣象署，海況把海域座標送給 Open-Meteo；潮汐只送代表潮位站名稱給中央氣象署。
- 模型失敗、格式錯誤或平台數字無依據時，端點回 HTTP 200 + `handled:false`；前端安靜回到規則引擎。在地工具已成功、模型隨後發生不可重試錯誤時，用同一輪在地結果直回；天氣／海況／潮汐直回、在地結果後備與釣魚建議的資料後備例外：仍回 `handled:true`、`intent:CHAT`、`error_code:null`，內部 log 保留實際錯誤碼。未來天氣模型失敗回「查不到即時天氣」，不以今日資料冒充。
- 配額或 429 回 `retryable:true`；前端先跑規則，平台意圖能處理就照常完成，規則無法處理才顯示提示與重試。重試沿用同一個 `message_id`，不重寫使用者訊息，較新的訊息也不會進入該次歷史；不自動重試、不排隊、不快取搜尋結果。
- 平台意圖（賣魚、找魚、行情、取消、修改）只回 slots；AI 文字用於 `CHAT`／`WEB`，`PRODUCT_RECOMMEND` 另附商品卡。
- 上架草稿進行中（context `mode: "listing"` 且草稿存在）改由模型驅動：端點回 `listing` 契約（`reply_text`、`corrections`、`draft_changes`、`correction_history`、`protected_names`、`condition_proposal`、`condition_ask_count`、`next_action`），取代 `intent`／`slots`。`draft_changes` 只接受魚種、尾數、處理方式、整批售價、每台斤售價；尾數與售價必須出現在釣客這一則訊息，否則整輪丟棄（`LLM_GUARD_REJECTED`）。`next_action` 只有 `ask`／`show_market_card`／`show_draft_card`／`none`，實際值由後端依收集 → 行情 → 價格 → 草稿四階段推導，模型輸出只作參考與 log；非價格欄位未齊問缺欄位、行情卡未顯示先出行情卡、價格為空問整批、全部完成顯示草稿卡。行情卡先於價格問題，查無行情顯示「暫無行情」後仍可問價；提前給價先補行情卡、卡後直接出草稿卡。模型 context 另含推導的 `stage`、`market_quoted` 與 `missing_fields`；收集階段會移除模型的價格問句與按鈕指示，缺少固定問句時由後端補上。模型不能發布、下架、刪除或修改已上架商品。
- 魚種以官方代碼字典為唯一權威：原字串精確查詢有候選（含官方名稱衍生的查詢名稱與合法常見別名）時保留原文；只有一個候選才由後端帶入官方代碼，商品名稱仍是原文；多候選不自動選、查無不擋上架。候選官方名稱相同時，回覆附上 `species_code` 供釣客用代碼選擇；釣客回覆候選代碼時只設定 `species_code`，`fish_species` 保留原輸入，只有草稿還沒有魚名時才用 `official_name`，模型同輪改寫魚名會被後端丟棄。代碼不在目前候選內時不改草稿並重新詢問。只有原字串查無、修正後唯一候選、原值等於草稿且原字串不在 `protected_names` 時才套用錯字修正，後端會再驗一次。`lookup_species` 是 listing 模式唯一的唯讀工具，只做精確比對。
- 處理方式保留原句，只接受編輯距離 2 以內的錯字修正（草稿已有處理方式時原文須等於草稿現值，草稿還沒有時原文須來自釣客這一則訊息）；超過 10 字或只有數字／單位時整輪丟棄，由模型回問並顯示字數。`condition_proposal` 是待同意的 10 字內版本，只在 `condition_ask_count` 達兩次後接受、未達兩次時丟棄並降級為回問；寫進 context 但未同意前不改草稿，釣客明確說「好」或「套用」後才可套用。`corrections` 只接受魚種與處理方式欄位；長度縮短不寫入 `corrections`。
- 回覆與草稿矛盾時重問一次：後端對模型回覆做通用矛盾檢查（說「太長」但候選處理方式合法、說還缺某欄位但草稿已有、說已更新但草稿沒變），也把守門驗證失敗的具體原因納入；發現問題就把「事實＋行動」回饋給模型並重問一次，第二次仍矛盾回 `LLM_GUARD_REJECTED`。逾時、429、上游錯誤與格式錯誤不重問，剩餘時間不足也跳過；重問次數與原因寫進 log。問候、道謝、純價格、尾數及與處理方式無關的句子不是處理方式。
- 模型逾時、429、無金鑰、上游錯誤或格式錯誤時，前端切換基本模式：該房 `basic_mode` 設為 `true`、顯示一次「AI 暫時無法協助，已切換基本模式」、改走規則引擎、草稿卡恢復「修改草稿」；欄位驗證失敗只丟棄該輪不改模式；`LLM_ENABLED=false` 是正常規則模式，不顯示提示。
- 唯讀工具：`get_market_price`（官方行情）、`search_products`（公開商品，最多 5 筆）、`get_local_conditions`（中央氣象署縣市天氣預報、Open-Meteo 海域海況與 CWA 潮汐）、`web_search`（Tavily basic search）。每輪最多 2 次；模型不能寫入商品、訂單或評價。
- 今天／現在的天氣、海況與潮汐問題直接執行 `get_local_conditions` 並由後端組固定文字，不呼叫模型；明天、後天、這週或本週的明確天氣走模型並使用 7 日預報。釣魚建議仍先取得完整海況包，再由模型回覆一次。第一輪在地工具強制用於釣魚建議與改走模型的未來天氣（`LLM_PREFILL_TOOL=true` 時先預填）；國外地點天氣、一般新聞 → `web_search`；商品推薦／找魚 → `search_products`；平台意圖與一般知識不強制。工具結果回來後恢復自動輸出 JSON。
- 需要縣市的地區問題（天氣、海況、潮汐、釣魚建議、在地新聞／地方新聞、颱風、交通、路況、活動、附近與縣市名稱）優先使用訊息中的明確縣市，其次暫存縣市，最後設定頁縣市；一般新聞與單獨的「最新」不需要縣市，沒有縣市時不反問，網路搜尋可用就走網路搜尋；有設定、暫存或訊息中的縣市時仍帶入該縣市。平台意圖永遠優先，不反問縣市、不送縣市、不強制在地工具。口語海況（「海上情況」「海象」「浪大」「浪高」「浪小」）與天氣／潮汐一樣直回；未分類的口語天氣仍由模型判斷並可呼叫在地工具，工具缺少縣市或海域時改用使用者的設定縣市。system prompt 固定帶目前日期（Asia/Taipei）。需要縣市卻沒有有效縣市時直接問「你所在的縣市是哪裡？」，回答只暫存在該助手房 30 分鐘，不寫回個人設定，刪除對話時清除。海況優先使用明確海域，否則縣市主要海域；縣市無法對應時才使用暫存海域，仍沒有時問「你想問哪個海域？」，回答同樣只暫存在該助手房。`LLM_ENABLED=false` 或缺少金鑰時，今天／現在的天氣、海況、潮汐仍可直回並保留縣市反問；等待縣市或海域回答時，只回縣市或海域名稱仍會得到「已記住」確認；明確問明天、後天、這週或本週的天氣回「查不到即時天氣」；其他問題維持靜默 fallback，不建立暫存。
- 天氣只回天氣，海況回浪況、海域天氣與潮汐；今天／現在的天氣、海況與潮汐直回不呼叫模型，文字只由當輪工具結果產生，不重新推測縣市、海域、日期或數字，數字不進位、方向文字原樣輸出。明天、後天、這週或本週的明確天氣走模型並使用 7 日預報，模型失敗時回「查不到即時天氣」，不以今日資料冒充。天氣預報使用中央氣象署 F-D0047-091；目前氣溫只來自自動氣象站 O-A0001-001，後端依 `GeoInfo.CountyName` 在本地過濾，選同縣市、有有效溫度、靠近縣市代表點且優先低海拔的測站，並寫出觀測時間；現象、風速風向與陣風優先使用觀測，缺項才用預報。沒有觀測時只標示一次「目前氣溫暫無資料」，不加「目前氣溫：」前綴，也不拿 12 小時平均預報溫度冒充；預報失敗、逾時、格式錯誤或缺少 `CWA_API_KEY` 時回「查不到即時天氣」，不 fallback 回 Open-Meteo。缺少海況或天氣時只標示缺少項目；兩者都缺回「查不到海況與天氣，請稍後再試。」；缺少 `CWA_API_KEY`、沒有代表潮位站或潮汐失敗時一定顯示「潮汐暫無資料」。釣魚建議先取得完整海況包並預填給模型，該輪上限 12 秒；資料不足時不呼叫模型，只回缺少項目。模型失敗、逾時、格式錯誤、護欄拒絕或 LLM 關閉時，回海況資料＋「這輪無法產生釣魚建議，先提供海況資料。」，仍為 `handled:true`、`intent:CHAT`、`error_code:null`，內部 log 保留實際錯誤。國外地點天氣走 Tavily，不用台灣天氣／海況／潮汐資料；網路停用、逾時、上游錯誤或查無結果時都回「查不到國外地點天氣」，不呼叫模型產生替代答案；要求來源時附無來源提示，`error_code` 維持 `null`。AI 文字氣泡保留換行。
- 所有 AI 回覆預設不附來源卡；回覆文字中的 http／https URL 一律移除。只有使用者明確要求連結、網址、來源、出處、哪裡看、哪個網站、資料哪來、引用或查證時，才重跑對應工具並回傳最多 3 個合法來源；下一句以來源詞語為主、沒有新問題時視為純來源請求，依最近一則問題重查，不呼叫模型、不暫存來源。「來源是哪個網站」「這則的來源」都算。平台意圖不附網路來源卡；行情卡「資料來源：農業部 漁業署」與商品卡內容維持不變。
- `search_products` 回空陣列時，後端把 `PRODUCT_RECOMMEND` 轉成 `CHAT`，只回目前沒有符合條件的商品，不產生商品卡。商品筆數 `N` 的依據是工具回傳的 `count`。
- `tool_results` 只由後端工具產生：`market` 是給行情卡的完整官方資料（含歷史），模型看到的行情結果只含平均價、交易日期與識別欄位；`products` 是公開商品；`local` 是天氣、海況、潮汐與來源；模型自行提供的內容一律忽略。
- `WEB` 的網路資料由後端 `web_search` 產生並用於意圖與數字防護；模型自稱 `CHAT` 但成功使用 `web_search` 時仍升級為 `WEB`。`LLM_WEB_SEARCH` 關閉時模型不提供此工具，國外地點天氣直接回查不到。
- log 只記 request id、使用者 id、intent、token 數、耗時、工具名稱／耗時／錯誤碼，不記訊息或工具結果。
- 目前是 **soft launch beta**：不強制邀請名單、不承諾 SLA；Gemini 免費層內容可能被 Google 用於改善產品，Tavily 也會收到該次查詢，天氣會把縣市送給中央氣象署，海況會把海域座標送給 Open-Meteo，潮汐會把代表潮位站名稱送給中央氣象署；免費層每月 1,000 credits 是硬限制。取捨與遷移路徑見 `docs/adr/0011-hybrid-llm-assistant.md` 與 [ADR-0013](../docs/adr/0013-local-conditions-and-hidden-sources.md)。

## 目錄

```text
backend/
  server.js       啟動
  app.js          middleware、靜態目錄、路由掛載
  lib/            auth / store / db-file / messages / units / product-stock / product-pricing / timeouts / cards / quantities / deals / deal-items / deal-cancel / deal-transitions / deal-statuses / profile-room / reviews / conversations / regions / conditions/ (CWA 天氣預報與潮汐、Open-Meteo 海況、地點對照) / ai/ (含 tools/) / market/ / http
  routes/         auth / users / products / chat / chat-messages / ai / conversation-delete / deals / deal-items / deal-proposal / deal-response / reviews / market / market-catalog / uploads
  scripts/        market-fetch.js（行情 CLI）
  test/           node:test 整合測試（使用暫存資料庫）
  db.seed.json    可提交的種子資料
  seed-assets/    種子示範圖片（頭像、商品與訂單照片；進版控，掛在 /uploads 下）
  db.json         執行時資料（不進版控，首次啟動從種子建立）
  uploads/        使用者上傳圖片（不進版控）
```

## 模擬資料表

| 資料表 | 用途 |
| --- | --- |
| `users` | 會員、頭像、地址、信用評分 |
| `products` | 上架商品（唯一真實來源） |
| `conversations` | 助手房與交易房 |
| `messages` | 對話訊息與卡片 |
| `deals` | 訂單（`DRAFT`、`PENDING_REVIEW`、`CONFIRMED`、`CANCELLED`；`NEGOTIATING` 只保留舊資料） |
| `reviews` | 成交後的雙向評價；依 `reviewer_role` 分買家給的／釣客給的 |
| `market_prices` | 按需抓取的批發行情（平均價、交易量、養殖旗標）；以 `species_code` 為鍵 |
| `market_species_catalog` | 執行時同步的官方新鮮代碼字典 |
| `market_catalog_state` | 官方代碼字典的同步狀態與 24 小時快取 |
| `market_locations` | 21 個批發市場簡稱 → 縣市 |
| `market_fetch_state` | 每個官方代碼的抓取狀態與快取時間 |

## 支援端點

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| `POST` | `/api/auth/register` | 建立會員並回傳登入 Token |
| `POST` | `/api/auth/login`、`/api/auth/signin` | 登入 |
| `GET` | `/api/auth/me` | 取得目前會員；需登入 |
| `GET` | `/api/users/{id}` | 公開個人資訊與角色評分；不回電話、地址 |
| `PUT` | `/api/users/profile` | 更新暱稱、電話、頭像、地址與銀行資料；需登入；電話需唯一 |
| `POST` | `/api/users/seller-consent` | 記錄第一次販賣確認，重複呼叫不覆寫時間；需登入 |
| `GET` | `/api/products` | 商品清單，只回傳可購買的上架中／洽談中商品；支援 `region`、`species`、`seller_id`、`status`、`limit` |
| `GET` | `/api/products/mine` | 目前登入釣客所有未刪除商品（含已下架與已售出），依 `listed_at` 由新到舊；需登入 |
| `GET` | `/api/products/{id}` | 單一商品（含已下架與已售出） |
| `POST` | `/api/products/{id}/delist` | 下架自己的商品；需登入 |
| `POST` | `/api/products/{id}/relist` | 重新上架自己的已下架商品；需登入 |
| `DELETE` | `/api/products/{id}` | 刪除已下架或已售出商品；需登入 |
| `POST` | `/api/products/create` | 上架商品；整批售價必填、每台斤與重量選填；可帶可選 `species_code` 與 `client_request_id`；同釣客同識別碼重送回同一商品；需登入 |
| `GET` | `/api/conversations` | 目前會員的房間清單；需登入 |
| `POST` | `/api/conversations/assistant` | 每次建立一間新的助手房；需登入 |
| `DELETE` | `/api/conversations/{id}` | 刪除任何房間；交易房保留已成交訂單與評價；需參與者 |
| `GET` | `/api/conversations/{id}/messages` | 房間訊息（`after_seq` 增量）；需參與者 |
| `POST` | `/api/chat/message` | 送出訊息；需參與者 |
| `POST` | `/api/ai/reply` | 助手房 AI 回覆（beta）；驗證房間與訊息，失敗回 200 + `handled:false`；需參與者 |
| `PUT` | `/api/conversations/{id}/context` | 更新助手房 context；需參與者 |
| `POST` | `/api/conversations/{id}/read` | 標記已讀；需參與者 |
| `POST` | `/api/conversations/{id}/clear` | 清除助手房舊訊息；需參與者 |
| `POST` | `/api/deals/initiate-channel` | 由商品開啟或沿用交易房與草稿訂單；需登入 |
| `POST` | `/api/deals/initiate-room` | 由個人資訊開啟或沿用交易房；無商品時純聊天；需登入 |
| `GET` | `/api/deals/{id}` | 訂單明細（項目附可售尾數與角色評分 peer）；需參與者 |
| `POST` | `/api/deals/items` | 加購同一釣客的商品；需買家 |
| `POST` | `/api/deals/items/batch` | 批次加購多個商品；需買家 |
| `PATCH` | `/api/deals/items/{itemId}` | 改尾數；需買家 |
| `DELETE` | `/api/deals/items/{itemId}`、`/api/deals/items` | 刪除項目／清空（舊介面）；需買家 |
| `POST` | `/api/deals/propose` | 送出協議；需參與者 |
| `POST` | `/api/deals/respond` | 確認協議；退回為 legacy；需非發起方 |
| `POST` | `/api/deals/cancel` | 取消並帶自由文字 `note`；需參與者 |
| `POST` | `/api/deals/reinitiate` | 取消後重新發起協議；需買家 |
| `GET` | `/api/deals` | 目前使用者的交易紀錄 |
| `POST` | `/api/reviews/submit` | 成交後評價對方；需參與者 |
| `GET` | `/api/reviews?user_id=&role=&sort=&rating=&offset=&limit=` | 公開角色別評價、摘要、分布與商品照片；支援最新／最高／最低與星等篩選 |
| `GET` | `/api/market/codes` | 公開官方代碼字典；`q` 可查官方名稱、衍生查詢名稱、常見別名或代碼 |
| `GET` | `/api/market/quote` | 公開整合行情；一次完成名稱→代碼→價格 |
| `GET` | `/api/market/prices` | 公開行情；每次請求重抓上游，支援 `code`、`region`、`date`、`include=history`、`days` |
| `GET` | `/api/market/markets` | 公開市場對照 |
| `POST` | `/api/uploads` | 上傳圖片（base64 data URL；商品照片與頭像共用）；需登入 |

官方魚種名稱會把「、」列舉、`/` 替代名、括號別名與品質標記展開成精確查詢名稱；常見地方說法集中在 `lib/market/catalog-common-aliases.js`。規則與邊界見 [ADR-0016](../docs/adr/0016-species-name-normalization.md)。

錯誤回應採用 `{ "success": false, "code": "代碼", "message": "錯誤說明" }`。

登入 Token 僅保存在伺服器記憶體中，重新啟動服務後需重新登入。

## 測試

```bash
npm test
```

以 `node:test` 跑 `backend/test/` 與 `frontend/test/`。後端測試會把 `FISHMATCH_DB` 指到各自的暫存檔，不會讀寫 `db.json`。

## 測試帳號

| 身分 | 電話 | 密碼 |
| --- | --- | --- |
| 釣客 | `0912345678` | `seller123` |
| 買家 | `0987654321` | `buyer123` |
