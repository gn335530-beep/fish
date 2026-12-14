/* 資料存取層的 SQL 實作；所有函式接受帶 query 的 pool/client，交易內傳入 tx client。 */

const {
  definitionFor,
  columnNames,
  project
} = require("./store-tables");

function quote(name) {
  return '"' + String(name).replace(/"/g, '""') + '"';
}

function tableSql(definition) {
  return quote(definition.table);
}

function keyMatch(definition, param) {
  return quote(definition.key) + "::text = " + param;
}

async function all(client, collection) {
  const definition = definitionFor(collection);
  if (!definition) return [];
  const result = await client.query(
    "SELECT doc FROM " + tableSql(definition) + " ORDER BY row_order ASC"
  );
  return result.rows.map(function (row) { return row.doc; });
}

async function findById(client, collection, id) {
  const definition = definitionFor(collection);
  if (!definition) return null;
  const result = await client.query(
    "SELECT doc FROM " + tableSql(definition) + " WHERE " + keyMatch(definition, "$1") + " LIMIT 1",
    [String(id)]
  );
  return result.rows[0] ? result.rows[0].doc : null;
}

function insertManySql(definition, rows) {
  const names = columnNames(definition);
  const params = [];
  const tuples = rows.map(function (row) {
    const projected = project(definition, row);
    const slots = names.map(function (name) {
      params.push(projected[name]);
      return "$" + params.length;
    });
    params.push(JSON.stringify(row));
    slots.push("$" + params.length);
    return "(" + slots.join(", ") + ")";
  });
  return {
    text: "INSERT INTO " + tableSql(definition) +
      " (" + names.map(quote).join(", ") + ", doc) VALUES " + tuples.join(", "),
    values: params
  };
}

async function insert(client, collection, row) {
  const definition = definitionFor(collection);
  const statement = insertManySql(definition, [row]);
  await client.query(statement.text, statement.values);
  return row;
}

async function syncMessagesSequence(client) {
  const result = await client.query("SELECT COALESCE(MAX(seq), 0) AS max FROM messages");
  const next = Number(result.rows[0].max) + 1;
  await client.query("SELECT setval('messages_seq', $1, false)", [next]);
}

const REPLACE_BATCH_SIZE = 500;

async function replaceAll(client, collection, rows) {
  const definition = definitionFor(collection);
  if (!definition) return rows;
  await client.query("DELETE FROM " + tableSql(definition));
  const list = rows || [];
  for (let start = 0; start < list.length; start += REPLACE_BATCH_SIZE) {
    const batch = list.slice(start, start + REPLACE_BATCH_SIZE);
    const statement = insertManySql(definition, batch);
    await client.query(statement.text, statement.values);
  }
  if (collection === "messages") await syncMessagesSequence(client);
  return rows;
}

async function dropCollection(client, collection) {
  const definition = definitionFor(collection);
  if (!definition) return;
  await client.query("DELETE FROM " + tableSql(definition));
}

async function remove(client, collection, id) {
  const definition = definitionFor(collection);
  if (!definition) return;
  await client.query(
    "DELETE FROM " + tableSql(definition) + " WHERE " + keyMatch(definition, "$1"),
    [String(id)]
  );
}

async function patch(client, collection, id, changes) {
  const definition = definitionFor(collection);
  if (!definition) return null;
  const existing = await client.query(
    "SELECT doc FROM " + tableSql(definition) +
    " WHERE " + keyMatch(definition, "$1") + " FOR UPDATE",
    [String(id)]
  );
  if (!existing.rows.length) return null;
  const next = Object.assign({}, existing.rows[0].doc, changes);
  const values = project(definition, next);
  const names = columnNames(definition);
  const params = names.map(function (name) { return values[name]; });
  const assignments = names.map(function (name, index) {
    return quote(name) + " = $" + (index + 1);
  });
  params.push(JSON.stringify(next));
  assignments.push("doc = $" + params.length);
  params.push(String(id));
  await client.query(
    "UPDATE " + tableSql(definition) + " SET " + assignments.join(", ") +
    " WHERE " + keyMatch(definition, "$" + params.length),
    params
  );
  return next;
}

module.exports = {
  all: all,
  findById: findById,
  insert: insert,
  replaceAll: replaceAll,
  dropCollection: dropCollection,
  patch: patch,
  remove: remove
};
