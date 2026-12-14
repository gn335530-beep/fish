/* 可讀 ID、每日穩定流水號與訊息序號；需要交易鎖的函式都在同一個 client 上執行。 */

const { all } = require("./store-sql");
const { definitionFor } = require("./store-tables");

function pad3(n) {
  return String(n).padStart(3, "0");
}

function todayCode() {
  const local = new Date(Date.now() + 8 * 3600 * 1000);
  return local.toISOString().slice(0, 10).replace(/-/g, "");
}

function maxSuffix(rows, base) {
  return rows.reduce(function (max, row) {
    const id = String(row.id || "");
    if (id.indexOf(base) !== 0) return max;
    return Math.max(max, Number(id.slice(base.length)) || 0);
  }, 0);
}

async function lockCodeScope(client, scope) {
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtext($1)::bigint)",
    ["store-code:" + scope]
  );
}

/* 產生 prd_20261024_001 這類可讀流水號（掃描當日現有資料，不寫計數器）。 */
async function nextCode(client, collection, prefix) {
  definitionFor(collection);
  await lockCodeScope(client, collection);
  const rows = await all(client, collection);
  const base = prefix + "_" + todayCode() + "_";
  return base + pad3(maxSuffix(rows, base) + 1);
}

async function lockCounter(client, key) {
  const initial = JSON.stringify({ id: key, value: 0 });
  await client.query(
    "INSERT INTO counters (id, value, doc) VALUES ($1, 0, $2) ON CONFLICT (id) DO NOTHING",
    [key, initial]
  );
  const result = await client.query(
    "SELECT value, doc FROM counters WHERE id = $1 FOR UPDATE",
    [key]
  );
  return result.rows[0];
}

async function saveCounter(client, key, counter, value) {
  const doc = Object.assign({}, counter.doc, { id: key, value: value });
  await client.query(
    "UPDATE counters SET value = $1, doc = $2 WHERE id = $3",
    [value, JSON.stringify(doc), key]
  );
}

/* 硬刪後仍不重用 ID：每日流水號另存 counters，讀最大值與寫回受資料列鎖保護。 */
async function nextStableCode(client, collection, prefix) {
  definitionFor(collection);
  const day = todayCode();
  const base = prefix + "_" + day + "_";
  const key = collection + "_" + day;
  const counter = await lockCounter(client, key);
  const existingMax = maxSuffix(await all(client, collection), base);
  const next = Math.max(existingMax, Number(counter && counter.value) || 0) + 1;
  await saveCounter(client, key, counter, next);
  return base + pad3(next);
}

function nextProductCode(client) {
  return nextStableCode(client, "products", "prd");
}

/* 硬刪房間時把當日計數器推到至少該序號，避免舊資料引用被新 ID 撞上。 */
async function bumpStableCode(client, collection, prefix, id) {
  definitionFor(collection);
  const day = todayCode();
  const base = prefix + "_" + day + "_";
  const text = String(id || "");
  if (text.indexOf(base) !== 0) return;
  const key = collection + "_" + day;
  const counter = await lockCounter(client, key);
  const next = Math.max(
    Number(text.slice(base.length)) || 0,
    Number(counter && counter.value) || 0
  );
  await saveCounter(client, key, counter, next);
}

async function nextNumericId(client, collection) {
  definitionFor(collection);
  await lockCodeScope(client, "numeric:" + collection);
  const rows = await all(client, collection);
  return rows.reduce(function (max, row) {
    return Math.max(max, Number(row.id) || 0);
  }, 0) + 1;
}

/* 訊息序號由 Postgres SEQUENCE 提供；其他集合維持掃描最大值。 */
async function nextSeq(client, collection) {
  definitionFor(collection);
  if (collection === "messages") {
    const result = await client.query("SELECT nextval('messages_seq') AS value");
    return Number(result.rows[0].value);
  }
  const rows = await all(client, collection);
  return rows.reduce(function (max, row) {
    return Math.max(max, Number(row.seq) || 0);
  }, 0) + 1;
}

module.exports = {
  nextCode: nextCode,
  nextStableCode: nextStableCode,
  nextProductCode: nextProductCode,
  bumpStableCode: bumpStableCode,
  nextNumericId: nextNumericId,
  nextSeq: nextSeq
};
