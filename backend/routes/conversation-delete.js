/* 對話刪除：移除房間與訊息。 */

const express = require("express");
const { remove, bumpStableCode } = require("../lib/store");
const { requireUser } = require("../lib/auth");
const { requireRoom, messagesOf } = require("../lib/conversations");
const { ok } = require("../lib/http");
const regionStore = require("../lib/ai/region-store");

const router = express.Router();

router.delete("/api/conversations/:id", requireUser, function (req, res) {
  const conversation = requireRoom(req, res);
  if (!conversation) return;

  messagesOf(conversation.id).forEach(function (message) {
    remove("messages", message.id);
  });
  bumpStableCode("conversations", "conv", conversation.id);
  regionStore.forget(conversation.id);
  remove("conversations", conversation.id);

  ok(res, { deleted: true }, "對話已刪除");
});

module.exports = router;
