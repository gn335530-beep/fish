/* 對話：助手房建立、對話清單、訊息讀取。 */

const express = require("express");
const { all, transaction, nextCode, nextStableCode, nextSeq } = require("../lib/store");
const { requireUser } = require("../lib/auth");
const { asyncHandler } = require("../lib/async-handler");
const { isParticipant, messagesOf, summary, requireRoom } = require("../lib/conversations");
const { ok } = require("../lib/http");

const router = express.Router();

router.get("/api/conversations", requireUser, asyncHandler(async function (req, res) {
  const rows = await all("conversations");
  const data = [];
  for (const conversation of rows) {
    if (conversation.type !== "assistant" || !isParticipant(conversation, req.user.id)) continue;
    data.push(await summary(conversation, req.user));
  }
  data.sort(function (a, b) {
    return new Date(b.last_message_at || b.created_at) - new Date(a.last_message_at || a.created_at);
  });
  ok(res, data, "取得對話清單成功");
}));

/* 助手房：每次呼叫建立一間新的獨立房間並留下招呼語。 */
router.post("/api/conversations/assistant", requireUser, asyncHandler(async function (req, res) {
  const user = req.user;
  const now = new Date().toISOString();
  const marked = await transaction(async function (tx) {
    const conversation = await tx.insert("conversations", {
      id: await tx.nextStableCode("conversations", "conv"),
      type: "assistant",
      user_ids: [user.id],
      mode: "AI",
      context: { mode: "idle", draft: null },
      archived: false,
      read_at: {},
      created_at: now,
      last_message_at: now
    });

    await tx.insert("messages", {
      id: await tx.nextCode("messages", "msg"),
      seq: await tx.nextSeq("messages"),
      conversation_id: conversation.id,
      sender_id: "ai",
      type: "text",
      text: "你好，我是小幫手。想上架就說「我要賣魚」，也可以問行情、天氣或一般問題。",
      image_url: null,
      card: null,
      created_at: now
    });

    return tx.patch("conversations", conversation.id, { read_at: { [user.id]: now } });
  });
  ok(res, await summary(marked, user), "已建立助手房");
}));

router.get("/api/conversations/:id/messages", requireUser, asyncHandler(async function (req, res) {
  const conversation = await requireRoom(req, res);
  if (!conversation) return;

  const afterSeq = Number(req.query.after_seq) || 0;
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const floor = Math.max(afterSeq, Number(conversation.cleared_before_seq) || 0);
  const data = (await messagesOf(conversation.id))
    .filter(function (m) { return Number(m.seq || 0) > floor; })
    .sort(function (a, b) { return Number(a.seq) - Number(b.seq); })
    .slice(0, limit);

  ok(res, data, "取得訊息成功");
}));

module.exports = router;
