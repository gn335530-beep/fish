/* 訊息建立：供測試與內部注入訊息使用；同步更新 last_message_at。 */

const { insert, patch, nextCode, nextSeq } = require("./store");

function addMessage(conversationId, fields) {
  const now = new Date().toISOString();
  const message = insert("messages", Object.assign({
    id: nextCode("messages", "msg"),
    seq: nextSeq("messages"),
    conversation_id: conversationId,
    image_url: null,
    card: null,
    created_at: now
  }, fields));
  patch("conversations", conversationId, { last_message_at: now });
  return message;
}

module.exports = { addMessage: addMessage };
