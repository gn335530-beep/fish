# 02: LLM 上架代碼回覆保留 fish_species

**What to build:** 助手房用模型驅動上架時，釣客回覆候選代碼會選定正確的 `species_code`，但商品仍保留釣客原本輸入的 `fish_species`；只有草稿還沒有魚名時才用候選的 `official_name`。代碼無效時重新問候選；模型就算想改魚名，後端也會守住契約。

**Blocked by:** None

**Status:** resolved

- [x] 草稿已有 `fish_species` 時，釣客回覆目前候選中的代碼：結果設定 `species_code`，`fish_species` 不變。
- [x] 草稿還沒有 `fish_species` 時，釣客只回覆代碼：結果用該候選的 `official_name` 建立 `fish_species`，並設定 `species_code`。
- [x] 代碼不屬於目前候選時，草稿不變，回覆重新請釣客選擇。
- [x] 模型在代碼回覆時若同時改 `fish_species`，後端丟棄該變更；`species_code` 只由後端產生，模型不得直接寫入。
- [x] 提示詞只要求模型更新 `species_code` 並保留原魚名；不要指示模型把 `fish_species` 改成 `official_name`。
- [x] 前端套用後端回傳的 `species_code` 時，草稿仍顯示釣客原本的魚名；既有 1511／2511 deterministic 流程維持綠。
- [x] UI 規格記載同名候選的「（代碼 N）」、追問的「也可直接回覆代碼」，以及回覆代碼後保留原魚名。
- [x] ADR-0016 補上代碼回覆契約：後端強制、保留原文、只有沒有原名時才用 `official_name`。
- [x] 修改的程式碼檔案都低於 200 行。

**Source:** `.scratch/species-name-normalization-followup/spec.md` 的「代碼回覆契約」與「文件」。

## Comments

2026-11-30 完成。新增 `backend/lib/ai/listing-code-reply.js` 解析候選代碼，並把結果組裝與防護拆到 `backend/lib/ai/listing-result.js`，讓 `listing.js` 回到 200 行以下。代碼回覆時後端刪除模型對 `fish_species` 的變更、只設定 `species_code`；草稿沒有魚名時才帶入候選 `official_name`；無效代碼清空本輪變更並用候選文案重新詢問。提示詞改成只更新 `species_code`、保留原輸入，並禁止模型寫 `species_code`。`ai-listing-code-reply.test.js` 覆蓋三種後端案例，`ai-listing-species-flow.test.js` 補前端套用後保留原魚名；UI 規格、ADR-0016、API 規格與 backend README 同步。
