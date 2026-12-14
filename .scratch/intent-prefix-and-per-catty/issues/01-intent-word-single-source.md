# 01: Prefactor：意圖詞表單一來源

**What to build:** 把前端的意圖詞（「我要／我想要／我想」等）收斂成單一來源，供處理方式開頭剝除、句尾剝除、自由句清理、未知魚種猜測四個抽出點共用。純重構，不改變任何對外行為；後續 ticket 增減意圖詞時只改一處。

**Blocked by:** None（可立即開始）

**Status:** resolved

- [x] 意圖詞（含「我要」「我想要」「我想」）只在一份共用清單維護，四個抽出點都取用同一來源。
- [x] 重構前後外部可觀察行為不變，既有測試全綠。
- [x] 新增或修改的程式檔案 ≤ 200 行。

## Comments

- 新增 `frontend/assets/js/demo/ai/intent-words.js`：集中意圖前綴、情境／填充詞與 `wordPattern`；`conditions.js` 的開頭／句尾剝除、自由句清理與未知魚種猜測都改用同一來源。
- `npm test`：753 pass／0 fail。
