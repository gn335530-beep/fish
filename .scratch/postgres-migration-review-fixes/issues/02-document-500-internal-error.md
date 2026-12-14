# 02: 500 INTERNAL_ERROR 錯誤契約文件化

**What to build:** 讓全域 500 `INTERNAL_ERROR` 回應成為明確文件化的錯誤契約，並讓回滾測試的斷言與文件一致。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `docs/spec/05-api.md` 的錯誤碼清單補上 500 `INTERNAL_ERROR`。
- [x] `postgres-migration` spec 的錯誤回應描述同步納入 500 `INTERNAL_ERROR`。
- [x] 回滾測試（商品／訊息注入失敗）斷言 500 `INTERNAL_ERROR`，與文件契約一致。
- [x] 修改檔案 ≤ 200 行。

## Comments

- 2026-12-15：`docs/spec/05-api.md` 新增「錯誤回應」章節（4xx 與 500 `INTERNAL_ERROR`）；同步 `.scratch/postgres-migration/spec.md` user story 11 與 `backend/README.md` API 契約段落。`backend/test/transaction.test.js` 既有的商品／訊息回滾斷言已符合 500 `INTERNAL_ERROR`。`npm run docs:check` 通過。
