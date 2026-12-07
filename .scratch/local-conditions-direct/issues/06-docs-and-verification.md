# 06: 文件與完整驗證

**What to build:** 把這次行為同步到文件，並用完整測試確認沒有回歸：後端與 root README 的期限／輸出／預填設定、流程與 API 規格、API README、ADR-0013、詞彙表的「在地模式」與「地區問題」。確認沒有前端 asset 變更，不需要更新快取版號或跑 e2e。

**Blocked by:** 01、02、03、04、05

**Status:** ready-for-agent

- [ ] 後端與 root README 的環境變數表列出 `LLM_TIMEOUT_MS=15000`、`LLM_ADVICE_TIMEOUT_MS=12000`、`LOCAL_TIMEOUT_MS=6000`、`LLM_PREFILL_TOOL` 預設 true 與 `maxOutputTokens=1024`。
- [ ] 流程規格與 API 規格描述天氣／海況／潮汐直回契約、`tool_results.local`、缺少資料文字與釣魚建議後備。
- [ ] API README 與 ADR-0013 的後續變更同步「天氣／海況／潮汐由後端直回；釣魚建議仍由模型依在地模式回覆」。
- [ ] 詞彙表的「在地模式」與「地區問題」反映直回與釣魚建議的分工；不需要新增的行話不新增。
- [ ] 若路線圖有相關驗收條件，已同步更新。
- [ ] `npm test` 全數通過；新增與修改的程式碼檔案皆 ≤200 行，超過時已依職責拆檔。
- [ ] 確認沒有前端 asset 變更；未更新 `?v=` 快取版號，也未新增 e2e。
- [ ] 文件與程式一致，沒有殘留「8 秒」「天氣／海況走模型」等舊描述。
