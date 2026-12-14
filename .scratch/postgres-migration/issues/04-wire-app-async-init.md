# 04: App 接線：async 初始化＋移除 json-server

**What to build:** 讓 app 啟動改為顯式 async 初始化，並移除 json-server、改由 express 直接服務。DB 未就緒時不開始接收請求。

**Blocked by:** 03

**Status:** resolved

- [x] app 啟動是顯式 async 初始化（連線 → migration → 市場對照 → 商品正規化），DB 未就緒時不開始接收請求
- [x] 移除 `json-server` 依賴；`express` 直接服務、body parsing 改用 Express 內建 JSON 解析
- [x] 移除「第一次啟動把 seed 複製成執行時 `db.json`」的機制；`backend/db.json` 不再使用
- [x] 商品正規化與市場對照同步改成 async，順序符合 spec

## Comments

- 2026-12-15：新增 `backend/lib/startup.js`（連線 → migration → 市場對照 → 商品正規化）；`server.js` 初始化成功才 listen，失敗時關閉 pool 並結束。`app.js` 改用 Express 與 `express.json()`；移除 `json-server`、`db-file.js` 與對應舊測試。此環境無 Postgres，僅完成語法檢查。
