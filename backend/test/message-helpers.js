/* 測試用訊息建立：寫入訊息並同步更新 last_message_at；只給測試使用。 */

const { insert, patch, nextCode, nextSeq, transaction } = require("../lib/store");

async function addMessage(conversationId, fields) {
  const now = new Date().toISOString();
  return transaction(async function (tx) {
    const message = await tx.insert("messages", Object.assign({
      id: await tx.nextCode("messages", "msg"),
      seq: await tx.nextSeq("messages"),
      conversation_id: conversationId,
      image_url: null,
      card: null,
      created_at: now
    }, fields));
    await tx.patch("conversations", conversationId, { last_message_at: now });
    return message;
  });
}

module.exports = { addMessage: addMessage };
