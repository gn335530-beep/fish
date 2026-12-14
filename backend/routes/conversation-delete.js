/* 對話刪除：移除房間與訊息。 */

const express = require("express");
const { transaction } = require("../lib/store");
const { requireUser } = require("../lib/auth");
const { asyncHandler } = require("../lib/async-handler");
const { requireRoom } = require("../lib/conversations");
const { ok } = require("../lib/http");
const regionStore = require("../lib/ai/region-store");

const router = express.Router();

router.delete("/api/conversations/:id", requireUser, asyncHandler(async function (req, res) {
  const conversation = await requireRoom(req, res);
  if (!conversation) return;

  await transaction(async function (tx) {
    const messages = (await tx.all("messages")).filter(function (message) {
      return String(message.conversation_id) === String(conversation.id);
    });
    for (const message of messages) {
      await tx.remove("messages", message.id);
    }
    await tx.bumpStableCode("conversations", "conv", conversation.id);
    await tx.remove("conversations", conversation.id);
  });
  regionStore.forget(conversation.id);

  ok(res, { deleted: true }, "對話已刪除");
}));

module.exports = router;
