/* 對話的共用查詢與摘要；目前只有助手房一種對話。 */

const { all, findById } = require("./store");
const { fail } = require("./http");

const AI_PEER = { id: "ai", display_name: "小幫手", username: "" };

function isParticipant(conversation, userId) {
  return (conversation.user_ids || []).some(function (id) {
    return String(id) === String(userId);
  });
}

async function messagesOf(conversationId) {
  const rows = await all("messages");
  return rows.filter(function (m) {
    return String(m.conversation_id) === String(conversationId);
  });
}

function countUnread(messages, conversation, userId) {
  const readAt = (conversation.read_at || {})[String(userId)] || "";
  return messages.filter(function (m) {
    if (String(m.sender_id) === String(userId)) return false;
    if (m.type === "system") return false;
    return !readAt || m.created_at > readAt;
  }).length;
}

async function unreadCount(conversation, userId) {
  return countUnread(await messagesOf(conversation.id), conversation, userId);
}

async function summary(conversation, user) {
  const messages = await messagesOf(conversation.id);
  return {
    id: conversation.id,
    type: conversation.type,
    mode: conversation.mode,
    context: conversation.context,
    peer: AI_PEER,
    last_message: messages.length ? messages[messages.length - 1] : null,
    unread_count: countUnread(messages, conversation, user.id),
    deletable: true,
    created_at: conversation.created_at,
    last_message_at: conversation.last_message_at || null
  };
}

/* 取得房間並檢查權限；失敗時直接回應並回傳 null。 */
async function requireRoom(req, res) {
  const conversation = await findById("conversations", req.params.id);
  if (!conversation) {
    fail(res, 404, "CONVERSATION_NOT_FOUND", "找不到對話");
    return null;
  }
  if (!isParticipant(conversation, req.user.id)) {
    fail(res, 403, "FORBIDDEN", "你沒有這段對話的權限");
    return null;
  }
  return conversation;
}

module.exports = {
  AI_PEER: AI_PEER,
  isParticipant: isParticipant,
  messagesOf: messagesOf,
  summary: summary,
  unreadCount: unreadCount,
  requireRoom: requireRoom
};
