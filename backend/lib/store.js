/* PostgreSQL 資料存取集中層：函式名稱與語意沿用原 lowdb store，全部改為 async。 */

const sql = require("./store-sql");
const ids = require("./store-ids");
const { runTransaction } = require("./store-transaction");

let pool = null;

function setPool(instance) {
  pool = instance;
}

function requirePool() {
  if (!pool) throw new Error("store 尚未初始化");
  return pool;
}

function apiFor(client) {
  return {
    all: function (collection) { return sql.all(client, collection); },
    findById: function (collection, id) { return sql.findById(client, collection, id); },
    insert: function (collection, row) { return sql.insert(client, collection, row); },
    setAll: function (collection, rows) { return sql.replaceAll(client, collection, rows); },
    dropCollection: function (collection) { return sql.dropCollection(client, collection); },
    patch: function (collection, id, changes) { return sql.patch(client, collection, id, changes); },
    remove: function (collection, id) { return sql.remove(client, collection, id); },
    nextCode: function (collection, prefix) { return ids.nextCode(client, collection, prefix); },
    nextStableCode: function (collection, prefix) {
      return ids.nextStableCode(client, collection, prefix);
    },
    nextProductCode: function () { return ids.nextProductCode(client); },
    bumpStableCode: function (collection, prefix, id) {
      return ids.bumpStableCode(client, collection, prefix, id);
    },
    nextNumericId: function (collection) { return ids.nextNumericId(client, collection); },
    nextSeq: function (collection) { return ids.nextSeq(client, collection); }
  };
}

function all(collection) {
  return sql.all(requirePool(), collection);
}

function findById(collection, id) {
  return sql.findById(requirePool(), collection, id);
}

function insert(collection, row) {
  return sql.insert(requirePool(), collection, row);
}

function dropCollection(collection) {
  return sql.dropCollection(requirePool(), collection);
}

function remove(collection, id) {
  return sql.remove(requirePool(), collection, id);
}

/* 下列操作含多個 SQL 步驟，公開呼叫時各自包一層交易；交易介面內則共用外層 client。 */
function transaction(fn) {
  return runTransaction(requirePool(), apiFor, fn);
}

function setAll(collection, rows) {
  return transaction(function (tx) { return tx.setAll(collection, rows); });
}

function patch(collection, id, changes) {
  return transaction(function (tx) { return tx.patch(collection, id, changes); });
}

function nextCode(collection, prefix) {
  return transaction(function (tx) { return tx.nextCode(collection, prefix); });
}

function nextStableCode(collection, prefix) {
  return transaction(function (tx) { return tx.nextStableCode(collection, prefix); });
}

function nextProductCode() {
  return nextStableCode("products", "prd");
}

function bumpStableCode(collection, prefix, id) {
  return transaction(function (tx) { return tx.bumpStableCode(collection, prefix, id); });
}

function nextNumericId(collection) {
  return transaction(function (tx) { return tx.nextNumericId(collection); });
}

function nextSeq(collection) {
  return ids.nextSeq(requirePool(), collection);
}

module.exports = {
  setPool: setPool,
  transaction: transaction,
  all: all,
  findById: findById,
  insert: insert,
  setAll: setAll,
  dropCollection: dropCollection,
  patch: patch,
  remove: remove,
  nextCode: nextCode,
  nextStableCode: nextStableCode,
  nextProductCode: nextProductCode,
  bumpStableCode: bumpStableCode,
  nextNumericId: nextNumericId,
  nextSeq: nextSeq
};
