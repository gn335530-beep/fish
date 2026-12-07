/* 助手暫存縣市與海域：按對話隔離、30 分鐘過期；只存記憶體，重啟後遺失。 */

const TTL_MS = 30 * 60 * 1000;
const store = new Map();

function timeOf(at) {
  return Number.isFinite(at) ? at : Date.now();
}

function rowOf(conversationId, at) {
  const key = String(conversationId);
  const row = store.get(key);
  if (!row) return null;
  if (row.expiresAt <= timeOf(at)) {
    store.delete(key);
    return null;
  }
  return row;
}

/* 以現有列為底合併欄位，避免縣市、海域與等待狀態互相覆蓋。 */
function saveRow(conversationId, at, patch) {
  const key = String(conversationId);
  const time = timeOf(at);
  const row = rowOf(key, time) || {};
  store.set(key, {
    city: patch.city !== undefined ? patch.city : row.city || "",
    seaArea: patch.seaArea !== undefined ? patch.seaArea : row.seaArea || "",
    pending: patch.pending !== undefined ? patch.pending : row.pending === true,
    expiresAt: time + TTL_MS
  });
}

function rememberCity(conversationId, city, at) {
  saveRow(conversationId, at, { city: city, pending: false });
}

/* 使用者回答的海域也只暫存在目前對話，不寫回個人設定。 */
function rememberSeaArea(conversationId, seaArea, at) {
  saveRow(conversationId, at, { seaArea: seaArea, pending: false });
}

function cityOf(conversationId, at) {
  const row = rowOf(conversationId, at);
  return row ? row.city : "";
}

function seaAreaOf(conversationId, at) {
  const row = rowOf(conversationId, at);
  return row ? row.seaArea || "" : "";
}

function markAsked(conversationId, at) {
  saveRow(conversationId, at, { pending: true });
}

function wasAsked(conversationId, at) {
  const row = rowOf(conversationId, at);
  return Boolean(row && row.pending);
}

function clearAsked(conversationId) {
  const key = String(conversationId);
  const row = store.get(key);
  if (row) row.pending = false;
}

function forget(conversationId) {
  store.delete(String(conversationId));
}

function clear() {
  store.clear();
}

module.exports = {
  TTL_MS: TTL_MS,
  rememberCity: rememberCity,
  rememberSeaArea: rememberSeaArea,
  cityOf: cityOf,
  seaAreaOf: seaAreaOf,
  markAsked: markAsked,
  wasAsked: wasAsked,
  clearAsked: clearAsked,
  forget: forget,
  clear: clear
};
