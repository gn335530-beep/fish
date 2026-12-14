# 03: 收編範圍蔓延文件（AI 助手 spec 與 docs:check）

**What to build:** 把本次遷移一併新增的 AI 助手 spec 與文件一致性檢查工具正式納入文件索引與說明，讓它們可被發現、可被維護。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `docs/spec/08-ai-assistant.md` 列在 `docs/spec/README.md` 索引與文件同步清單中。
- [x] `tools/check-docs.js` 與 `docs:check` script 記錄在對應 README，說明用途與執行方式。
- [x] `npm run docs:check` 可執行且輸出結果符合文件描述。
- [x] 修改檔案 ≤ 200 行。

## Comments

- 2026-12-15：`docs/spec/README.md` 既有閱讀順序與檔案地圖已含 `08-ai-assistant.md`；在 `.scratch/postgres-migration/spec.md` 的「文件同步清單」補列 `08-ai-assistant.md`。根 `README.md` 補上 `npm run docs:check` 的用途與輸出說明（唯讀、發現問題仍 exit 0）。`npm run docs:check` 執行通過，未發現問題。
