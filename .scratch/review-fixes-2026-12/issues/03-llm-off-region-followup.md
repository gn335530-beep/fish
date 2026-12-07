# 03: LLM 關閉時的縣市／海域追問

**What to build:** LLM 關閉或缺少金鑰時，天氣／海況／潮汐仍能先反問縣市或海域；使用者只回縣市或海域名稱時得到「已記住」確認，不再被當成非在地問題回 `LLM_DISABLED`；之後再問天氣／海況仍直回。上架草稿與平台意圖的優先順序不變。

**Blocked by:** 01（在地問題分類器）

**Status:** resolved

- [x] LLM 關閉、沒有縣市時問天氣：先回「你所在的縣市是哪裡？」，不呼叫模型。
- [x] 接著只回「高雄市」：回「已記住」確認，不是 `LLM_DISABLED`；再問天氣仍直回。
- [x] LLM 關閉、需要海域時，只回海域名稱也得到確認，之後問海況仍直回。
- [x] 縣市回答只暫存在目前助手房，不寫回個人設定；平台意圖與上架草稿不受影響。
- [x] 流程與 API 規格同步；`npm test` 全綠；新增或修改檔案 ≤ 200 行。

## Comments

- `local-context.isDirectCapable` 接受對話 ID：等待縣市／海域回答時，單純縣市或海域名稱視為可直回的前置回覆；服務層設定錯誤檢查改傳對話 ID。
- `region-store` 新增暫存海域（與縣市同房、同 30 分鐘期限）；反問海域時標記等待，回答後回「已記住」；後續海況優先使用明確海域、其次縣市主要海域、最後暫存海域。
- 新增 `backend/test/ai-llm-off-region-followup.test.js`，涵蓋 LLM 關閉／缺金鑰、縣市與海域回答、平台優先與無等待時維持 fallback。
- 已同步 `docs/spec/03-flows.md`、`docs/spec/05-api.md`、`backend/README.md`、`docs/adr/0013`、`GLOSSARY.md` 與 overview。
- `npm test`：991 pass／0 fail；相關檔案皆 ≤ 200 行（`service.js` 剛好 200 行）。
