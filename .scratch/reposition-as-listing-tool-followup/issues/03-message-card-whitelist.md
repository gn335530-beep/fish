# 03: 訊息卡片白名單與 product 文件淘汰

**What to build:** 訊息 API 只接受現行卡片型別，並讓文件承認 `product` 卡已淘汰。完成後，任何人都不能再把已移除的交易、評價或商品推薦卡寫進對話。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `POST /api/chat/message` 的 `card` 必須是物件且帶 `type`。
- [x] 收到 `product`、`deal`、`deal_cancelled`、`review`、`legal_consent` 或未知型別時回 400 `CARD_TYPE_NOT_ALLOWED`。
- [x] `draft`、`market_quote`、`draft_cancel`、`sources` 仍可寫入；純文字、圖片、系統訊息與 AI 在伺服器端寫入訊息的路徑不受影響。
- [x] 名詞表、資料模型、領域文件與舊重新定位 spec 的允許卡片清單移除 `product`，只列四種現行卡片，並註明 `product` 已淘汰。
- [x] 後端測試涵蓋每個被拒絕與被允許的型別；這一輪不深入驗證各卡片 payload 的欄位結構。

## Comments

- 2026-12-08：已實作。`POST /api/chat/message` 新增卡片白名單，只接受 `draft`、`market_quote`、`draft_cancel`、`sources`；非物件、缺 `type`、已移除與未知型別一律回 400 `CARD_TYPE_NOT_ALLOWED`。新增 `backend/test/chat-message-cards.test.js` 覆蓋四種允許型別、五種已移除型別、未知型別、非物件卡片、純文字與圖片訊息。`GLOSSARY.md`、`docs/spec/02`、`docs/spec/04`、`docs/spec/05`、`docs/api/README.md`、`backend/README.md` 與舊重新定位 spec 已同步標明 `product` 淘汰。`npm test` 739 通過、`npm run test:e2e` 46 通過。
