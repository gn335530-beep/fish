# 魚種名稱正規化收尾：代碼回覆、其他前綴、單一別名來源與文件對齊

**Status:** resolved

**Source:** 2026-11-30 對 `species-name-normalization`（working tree vs HEAD b1b10f5）的 Standards／Spec 雙軸 review；延伸 `.scratch/species-name-normalization/` 的 spec 與 tickets 01–04。

## Problem Statement

釣客在助手房用模型驅動上架時，若多個候選魚種的 `official_name` 相同，助手會請釣客回覆代碼；但提示詞同時要求模型把 `fish_species` 改成 `official_name`，後端也沒有「用代碼選定候選」的路徑。結果可能是釣客選了 1511，商品名稱卻變成「金龍、石鱸」，或選了代碼仍停在候選。這違反「商品保留釣客輸入的 `fish_species`」的既有決策。

另外，官方名稱若以「其他」開頭且含 `/` 或 `、`，會被拆成通用名稱；前端仍有一份硬編常見名稱清單，和後端常見別名表可能漂移；文件對查詢名稱是否落庫、`/api/market/prices` 是否接受名稱、候選代碼文案也不一致。維護者因此無法確定哪一套規則是準的，名稱規則的測試也漏掉幾個邊界。

## Solution

把候選代碼回覆接成真正的後端契約：釣客回覆代碼時，`fish_species` 保留原輸入，`species_code` 由後端解析並帶入；只有草稿還沒有 `fish_species` 時才用 `official_name`。提示詞只負責引導，後端負責強制。

名稱展開加上「其他」前綴短路；前端移除硬編常見名稱清單，完整字典的 `aliases` 成為唯一來源；名稱模組收回 `aliasesOf`，字典查詢模組只負責組合常見別名。同步 UI、領域、資料模型與 ADR，並用後端 HTTP 與前端 assistant service 兩個既有 seam 補齊測試。

## User Stories

1. 作為釣客，我想在模型驅動上架時回覆候選代碼，以便選對 1511 或 2511，而不用知道官方完整名稱。
2. 作為釣客，我想在回覆代碼後保留我原本輸入的 `fish_species`，以便商品名稱仍是我說的「石鱸」。
3. 作為釣客，如果我只回覆代碼、還沒說過魚名，我想助手用候選的 `official_name` 建立草稿，以便草稿不是空的。
4. 作為釣客，如果代碼不屬於目前候選，我想助手再問一次，以便草稿不會被帶到錯的代碼。
5. 作為釣客，我想在候選 `official_name` 相同時才看到「（代碼 N）」，以便一般魚名不被代碼噪音干擾。
6. 作為釣客，我想在候選追問中看到「也可直接回覆代碼」，以便知道怎麼選。
7. 作為釣客，我想「其他...」名稱不被拆成通用名稱，以便我不會被帶到不相干的魚種。
8. 作為釣客，我想用「白蝦」查到「養殖白蝦」，以便用日常說法上架。
9. 作為釣客，我想忽略括號裡的野生／進口／冷凍／加工品質標記，以便用基底名稱查到官方代碼。
10. 作為釣客，我想在選了代碼後行情卡用該代碼查價，以便價格和候選一致。
11. 作為買家，我想用「青嘴仔」查到 2191，以便常見別名在行情問答也有效。
12. 作為買家，我想用「嘉鱲」查到現行官方名稱，以便舊別名不再失效。
13. 作為買家，我想「其他魚類/下雜魚」不會產生「下雜魚」候選，以便我不會查到錯的行情。
14. 作為買家，我想在候選同名時看到代碼，以便自己選對行情。
15. 作為買家，我想候選選擇後仍看到我使用的名稱，以便對話和行情卡一致。
16. 作為維護者，我想讓 `aliasesOf` 和名稱展開放在同一個模組，以便模組邊界和 spec 一致。
17. 作為維護者，我想讓字典查詢模組只組合常見別名，以便名稱展開與 API 組合各自有單一職責。
18. 作為維護者，我想移除沒有消費者的 `COMMON_ALIASES` 匯出，以便匯出清單反映真實使用。
19. 作為維護者，我想把後置括號與【】的重複分支收成一個 helper，以便兩種格式不會各自漂移。
20. 作為維護者，我想讓 UI spec 記載候選代碼文案，以便未來改畫面有依據。
21. 作為維護者，我想讓領域 spec 明說查詢名稱只在讀取時衍生、不落庫，以便它和資料模型不再矛盾。
22. 作為維護者，我想讓 ADR-0016 只說 `/api/market/quote` 接受名稱、`/api/market/prices` 只接受代碼，以便文件和程式一致。
23. 作為維護者，我想有「其他...」含分隔符的 HTTP 測試，以便這個規則不會回歸。
24. 作為維護者，我想有「養殖」前綴與四種品質標記的 HTTP 測試，以便所有規則都有反例。
25. 作為維護者，我想有後端測試證明模型就算亂改 `fish_species`，代碼回覆仍保留原文，以便安全網不依賴模型。
26. 作為維護者，我想有前端測試證明只靠字典 `aliases` 就能辨識常見別名，以便硬編清單不會回來。
27. 作為審查者，我想用 `npm test` 和既有 HTTP seam 驗證這個收尾，以便不需要新的 E2E 基礎設施。
28. 作為審查者，我想有一份文件 checklist 覆蓋 06-ui、02-domain／04-data-model、ADR-0016，以便文件與程式一起完成。
29. 作為 agent 實作者，我想在 spec 看到代碼回覆的四種情況（有原名、無原名、代碼無效、模型亂改），以便不用猜行為。
30. 作為 agent 實作者，我想在 Out of Scope 看到模糊比對、schema、快取與無關測試修正，以便不會擴大變更。
31. 作為買家，我想單一候選與查無魚種的既有流程不變，以便這次修正不影響一般行情查詢。
32. 作為釣客，我想多重候選仍不自動選，以便系統不會替我猜代碼。

## Implementation Decisions

### 代碼回覆契約

- 當釣客訊息含一個候選代碼，且草稿已有 `fish_species`：
  - 用草稿目前的魚種候選清單比對代碼；只有剛好一個候選符合時，設定 `species_code`，`fish_species` 保持不變。
  - 代碼不符合目前任何候選時，不改草稿；回覆要重新請釣客選擇。
- 當草稿還沒有 `fish_species`，但釣客只給代碼：用該候選的 `official_name` 建立 `fish_species`，並設定 `species_code`。
- 後端是契約的強制點：模型輸出若在代碼回覆時同時改 `fish_species`，後端丟棄該變更；不要只靠提示詞。
- 提示詞改成「釣客回覆代碼時，只更新 `species_code`；`fish_species` 保留原輸入；只有草稿沒有 `fish_species` 時才用 `official_name`」。
- `species_code` 仍由後端產生；模型不得直接把 `species_code` 寫進 `draft_changes`。listing 契約可以回傳後端產生的 `species_code`，前端照現有方式套用。
- 單一候選、查無魚種、多候選不自動選的既有行為不變。

### 「其他」前綴

- 名稱展開在處理 `、`、`/`、括號、【】與品質標記之前，先檢查 trim 後的名稱是否以「其他」開頭。
- 是的話，把完整名稱加入查詢名稱並停止，不再拆段、不再去品質標記。
- 規則同時套用在 `official_name` 與 `aliases`。
- 完整名稱仍可被查詢；不會產生「下雜魚」這類片段。
- 既有「其他鯛類」行為不變；差別在含分隔符的名稱。

### 常見別名單一來源

- 移除前端的硬編常見名稱清單。
- 前端只從完整字典回應的 `official_name` 與 `aliases` 辨識魚種；後端常見別名表仍是別名→官方名稱的唯一來源，並出現在 `/api/market/codes` 候選的 `aliases`。
- 字典不可用時，沿用既有的未知魚種 fallback；不要新增第二份硬編清單。
- 行情、上架與商品推薦流程都不再各自維護常見名稱。

### 名稱模組邊界

- 名稱展開模組擁有 `searchNames` 與 `aliasesOf`；`searchNames` 固定官方名稱第一，`aliasesOf` 排除官方名稱。
- 字典查詢模組負責把名稱展開結果與常見別名組成 `allNames`，供查詢與 API `aliases` 使用；API 行為不變。
- 移除沒有消費者的 `COMMON_ALIASES` 匯出。
- 後置括號與【】分支若仍重複，抽成一個 helper；這是 low priority，只有在不增加檔案複雜度且維持 200 行以下時才做。

### 文件

- UI 規格補上候選選擇：同名候選顯示「（代碼 N）」、追問含「也可直接回覆代碼」、回覆代碼後 `fish_species` 保留原輸入、只有沒有原名時才用 `official_name`。
- 領域規格把查詢名稱標為讀取時衍生、不寫回字典；資料模型規格維持不落庫，兩者不再矛盾。
- ADR-0016 修正 `/api/market/prices` 的敘述：只有 `/api/market/quote` 接受名稱；`/api/market/prices` 仍只接受 `species_code`。
- ADR-0016 補上代碼回覆契約，說明後端強制、`fish_species` 保留原文。
- 檢查 API、資料模型、GLOSSARY 與各 README 沒有第三種說法。

### 邊界與既有決策

- 不改 `market_species_catalog` schema、不加欄位、不做資料遷移。
- 不改 `/api/market/codes` 與 `/api/market/quote` 的回應形狀；`aliases` 仍包含衍生查詢名稱與常見別名。
- `/api/market/prices` 維持只接受 `code`；不要為了 ADR 的一句話改端點。
- 不做模糊比對、注音、錯字修正（行情路徑）。
- 所有修改的程式碼檔案維持 200 行以下。
- 這是 ADR-0016 的收尾，不是新 ADR；文件衝突以程式與 API spec 為準，並更新 ADR。

## Testing Decisions

### Seam

主要使用兩個既有 seam，不新增 Playwright：

1. **後端 HTTP seam**：`GET /api/market/codes`、`GET /api/market/quote`、`POST /api/ai/reply`（fake provider）。
2. **前端 assistant service seam**：`handleText`／`handlePhoto`（現有行情問答與上架測試）。

文件變更用 review checklist，不加 runtime seam。

### 什麼是好測試

- 只斷言外部行為：HTTP JSON、候選、`fish_species`、`species_code`、使用者可見文字與行情卡。
- 不斷言提示詞字串、函式名稱、檔案位置或內部呼叫順序；提示詞用「模型亂改時後端仍守住」的行為測試。
- 每個案例使用固定字典 fixture，不打下真實上游行情。
- 名稱規則用 HTTP seam；前端候選文案與 `fish_species` 保留用 assistant service seam。
- 文件用 checklist 逐項核對，不寫成脆弱的字串測試。

### 後端 HTTP 案例

1. `其他魚類/下雜魚`：完整名稱查到代碼；`下雜魚`、`其他魚類` 回 404。
2. `養殖白蝦`：`白蝦` 查到 4015；原字串仍可查。
3. 品質標記：`石斑魚(野生)`、`（進口）鮭魚`、`白蝦(冷凍)`、`虱目魚(加工)` 都查到基底名稱；括號內容不單獨查到。
4. 既有 `龍尖、青嘴`、`黃臘鰺(紅杉)`、`鮭魚頭/尾`、`草蝦海`／`草蝦養`、`赤海` 不拆、常見別名與反例維持綠。
5. 代碼回覆：草稿 `fish_species: "石鱸"`，使用者訊息 `1511`，fake model 回 `draft_changes: { fish_species: "金龍、石鱸" }`；結果 `fish_species` 仍是「石鱸」、`species_code` 是 1511。
6. 無原名：草稿 `fish_species: ""`，使用者訊息 `1511`；結果 `fish_species` 是候選 `official_name`、`species_code` 1511。
7. 無效代碼：草稿 `fish_species: "石鱸"`，使用者訊息 `9999`；草稿不變，回覆重新問候選。

### 前端 assistant service 案例

1. **行情問答**：字典 fixture 的候選 `aliases` 含 `青嘴仔`／`嘉鱲`；查詢這些別名時，行情 API 收到該別名，行情卡代碼正確。這證明不需要硬編常見名稱。
2. **上架候選**：同名候選顯示代碼與「也可直接回覆代碼」；回覆代碼後 `fish_species` 保留原輸入、`species_code` 設定；行情卡用該代碼。
3. **LLM 上架**：後端回傳的 `draft_changes` 含 `species_code` 且 `fish_species` 不變時，前端草稿照樣保留原文。
4. 既有單一候選、查無魚種、多候選不自動選的測試不變。

### Prior art

- 名稱規則：`backend/test/market-catalog-name-variants.test.js`（HTTP dictionary seam）。
- 上架魚種契約：`backend/test/ai-listing-species.test.js`（fake provider）。
- 行情問答／候選：`frontend/test/market-chat.test.js`。
- 上架行情與代碼選定：`frontend/test/listing-market.test.js`。
- LLM 上架套用：`frontend/test/ai-listing-species-flow.test.js`。

## Out of Scope

- 模糊字串、注音、錯字修正（行情路徑）。
- 枚舉所有地方俗名；只維護可審核的常見別名表。
- 商品列表以魚種別名篩選；目前仍比對 `fish_species` 字串。
- 把查詢名稱寫回字典或新增資料庫欄位、快取遷移。
- 改動 30 天字典同步範圍。
- 重新設計候選 UI 或新增 picker；聊天文字與代碼回覆已足夠。
- 讓 `/api/market/prices` 接受名稱；維持只接受 `code`。
- 新增 Playwright E2E；兩個既有 seam 已足夠。
- 進一步修正無關的日期相依測試（`ai-local-number-guard`）；它已在本次變更中處理，不再擴大。
- 測試 fixture 去重與 `candidateReply` 包裝函式重構；除非為了 200 行限制，否則不做。

## Further Notes

- 原始 spec 的 User Story 12「所有規則都有 HTTP 測試與反例」是這次的完成標準；這批補齊 `其他`、`養殖` 與品質標記。
- 代碼回覆的後端 guard 是本次最重要的行為變更；只改提示詞不夠，模型仍可能把 `fish_species` 改成 `official_name`。
- 文件與程式不一致視為缺陷（`AGENTS.md`）；文件 checklist 是 done 的一部分，不是額外工作。
- 不新增 ADR 編號；更新 ADR-0016，讓它同時涵蓋代碼回覆與 `/api/market/prices` 的邊界。
- 「其他」守衛只避免拆段，不會隱藏完整名稱；完整名稱仍可查。
- 移除前端硬編清單後，字典載入是常見別名辨識的前提；字典不可用時走既有未知魚種 fallback，這是刻意的取捨。
- 若實作時發現第三種說法，先停下來更新 spec，再改程式。
