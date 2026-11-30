# 01: 對話行情卡名稱一致（規則式＋LLM）

**What to build:** 買家在助手房查行情時，不論回覆來自規則式或模型（`CHAT`／`WEB`），行情卡都顯示這次查詢使用的魚名。候選代碼回覆保留追問時的原始魚名；候選名稱或別名回覆顯示該名稱；純代碼查詢才用官方名稱；名稱與代碼同句時名稱優先。官方全名仍保留在 `official_name` 與卡片 `title`。移除前端對工具結果 `species_name` 的依賴，並把 UI／資料模型的對話卡規則改成同一條。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] 規則式名稱查詢：問「青嘴」→ 卡片 `species_name`「青嘴」、`official_name`「龍尖、青嘴」，查價用名稱。
- [x] 規則式別名查詢：問「青嘴仔」→ 卡片 `species_name`「青嘴仔」。
- [x] 候選代碼回覆：先問「石鱸」取得 1511／2511 候選，回「1511」→ 卡片 `species_name`「石鱸」、`official_name`「金龍、石鱸」，查價 `code=1511`。
- [x] 候選名稱回覆：先問「石斑」，回「龍膽石斑」→ 卡片 `species_name`「龍膽石斑」，查價 `code=2202`。
- [x] 候選別名回覆：候選清單中只有一個候選含該別名時，回覆該別名 → 卡片顯示該別名。
- [x] 純代碼查詢：問「2191 多少錢」→ 卡片 `species_name`「龍尖、青嘴」，不是「2191」。
- [x] 名稱與代碼同句：問「青嘴 2191 多少錢」→ 卡片 `species_name`「青嘴」；只鎖顯示名稱，不鎖查價方式。
- [x] LLM `CHAT` 名稱 slot：`slots.fish_species` 是魚名 → 卡片顯示該名稱，`title` 有「官方名稱：」前綴。
- [x] LLM `CHAT` 數字 slot：`slots.fish_species` 是代碼 → 卡片顯示官方名稱，不是代碼。
- [x] LLM `CHAT` 空 slot：`slots: {}` → 卡片顯示官方名稱。
- [x] LLM `CHAT` 名稱與代碼同時：`slots.fish_species` 是魚名、`species_code` 有值 → 卡片顯示魚名。
- [x] LLM `WEB` 行情卡套用同一名稱規則，來源卡不影響魚種名稱。
- [x] 工具結果 fixture 不再帶 `species_name`，卡片仍用 slot 或官方名稱，證明前端不依賴不存在的欄位。
- [x] UI 規格行情卡段改成「使用名稱優先；純代碼查詢才用官方名稱」，並保留 `title`／前綴／截斷描述。
- [x] 資料模型規格對話行情卡的 `species_name` 來源改成「本次使用名稱；純代碼用官方名稱」。
- [x] 檢查 `02-domain`、`03-flows`、`GLOSSARY` 與各 README 沒有第三種顯示說法；名詞定義（查詢名稱）不動。
- [x] 既有名稱查詢、別名查詢、候選名稱選擇、查無行情測試維持綠。
- [x] `npm test` 全綠，修改的程式碼檔案低於 200 行。

**Source:** `.scratch/market-card-display-name/spec.md` 的「Solution」、「User Stories 1–14、18–21、23、25–27」與「Testing Decisions」的前端 assistant service／LLM 案例。

## Comments

目前工作區已有部分實作（規則式名稱查詢、`title`、LLM 名稱 slot）。以本 ticket 的驗收條件為準補齊候選代碼、純代碼、LLM 數字 slot 與文件，不重寫已通過的行為。

2026-12-01 完成。候選代碼回覆改用追問時的原始魚名；候選名稱／別名回覆取回覆中符合候選名稱的那一段；純代碼查詢回退官方名稱；名稱與代碼同句（含候選代碼）以名稱為顯示名稱。LLM `CHAT`／`WEB` 改用 `fish_species` slot，純數字 slot 視為代碼並回退官方名稱；移除對工具結果 `species_name` 的依賴。`npm test` 915 全綠；新增 `market-chat-display-name.test.js` 與 `market-card-display-name.test.js`；`06-ui`、`04-data-model` 已同步，02／03／GLOSSARY／README 沒有第三種說法。修改檔案皆低於 200 行。

2026-12-01 review 修正。`MARKET` 回合若模型只給 `species_code`、沒給 `fish_species`，改從使用者句子抽取顯示名稱；文件補上模型 slot 的 fallback。移除呼叫端多餘的 `official_name` fallback，讓建構器維持唯一 fallback。空 slot 測試改為直接斷言卡片魚種元素。`selectedName` 與 `matchCandidate` 的包含比對收成同一個 helper；`market-card.test.js` 的顯示名稱測試移到 `market-card-display-name.test.js`，該檔降至 178 行。`npm test` 916 全綠。
