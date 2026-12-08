/* 對話與會員 API；目前只有助手房。 */

import { request as call } from "../api/request.js";

export function isLoggedIn() {
  return !!window.HaisenAPI && !!window.HaisenAPI.getToken();
}

export function logout() {
  if (window.HaisenAPI) window.HaisenAPI.logout();
}

export function fetchMe() {
  return call("/api/auth/me");
}

export function createAssistant() {
  return call("/api/conversations/assistant", { method: "POST" });
}

export function listConversations() {
  return call("/api/conversations");
}

export function listMessages(conversationId, afterSeq) {
  const query = "?after_seq=" + (Number(afterSeq) || 0) + "&limit=100";
  return call("/api/conversations/" + encodeURIComponent(conversationId) + "/messages" + query);
}

export function sendMessage(conversationId, payload) {
  const body = Object.assign({ conversation_id: conversationId }, payload || {});
  return call("/api/chat/message", { method: "POST", body: body });
}

/* AI 回覆端點：使用剛寫入的使用者訊息 id，不重送文字內容。 */
export function aiReply(conversationId, messageId, context) {
  return call("/api/ai/reply", {
    method: "POST",
    body: { conversation_id: conversationId, message_id: messageId, context: context || {} }
  });
}

export function updateContext(conversationId, patch) {
  return call("/api/conversations/" + encodeURIComponent(conversationId) + "/context", {
    method: "PUT",
    body: patch
  });
}

export function markRead(conversationId) {
  return call("/api/conversations/" + encodeURIComponent(conversationId) + "/read", { method: "POST" });
}

export function clearConversation(conversationId, keepFromSeq) {
  return call("/api/conversations/" + encodeURIComponent(conversationId) + "/clear", {
    method: "POST",
    body: { keep_from_seq: keepFromSeq }
  });
}

export function deleteConversation(conversationId) {
  return call("/api/conversations/" + encodeURIComponent(conversationId), { method: "DELETE" });
}
