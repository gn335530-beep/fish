/* 集合 → 資料表定義、主鍵與 doc 投影出的查詢欄位。doc 本身仍是唯一事實來源。 */

function textOrNull(value) {
  if (value === undefined || value === null) return null;
  return String(value);
}

function intOrNull(value) {
  if (value === undefined || value === null || value === "") return null;
  const number = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isInteger(number) ? number : null;
}

function bigintOrNull(value) {
  if (value === undefined || value === null || value === "") return null;
  const text = String(value).trim();
  return /^-?\d+$/.test(text) ? text : null;
}

function timestampOrNull(value) {
  if (value === undefined || value === null || value === "") return null;
  const time = typeof value === "number" ? value : Date.parse(String(value));
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function dateOrNull(value) {
  if (value === undefined || value === null) return null;
  const match = String(value).match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

function booleanOrNull(value) {
  return typeof value === "boolean" ? value : null;
}

function jsonOrNull(value) {
  if (value === undefined || value === null) return null;
  return JSON.stringify(value);
}

function clientRequestIdOrNull(value) {
  const text = textOrNull(value);
  return text ? text : null;
}

const TABLES = {
  users: {
    table: "users",
    key: "id",
    columns: [
      ["id", function (row) { return intOrNull(row.id); }],
      ["username", function (row) { return textOrNull(row.username); }]
    ]
  },
  products: {
    table: "products",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }],
      ["seller_id", function (row) { return intOrNull(row.seller_id); }],
      ["region", function (row) { return textOrNull(row.region); }],
      ["fish_species", function (row) { return textOrNull(row.fish_species); }],
      ["species_code", function (row) { return intOrNull(row.species_code); }],
      ["listed_at", function (row) { return timestampOrNull(row.listed_at); }],
      ["created_at", function (row) { return timestampOrNull(row.created_at); }],
      ["client_request_id", function (row) { return clientRequestIdOrNull(row.client_request_id); }]
    ]
  },
  counters: {
    table: "counters",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }],
      ["value", function (row) { return intOrNull(row.value); }]
    ]
  },
  conversations: {
    table: "conversations",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }],
      ["type", function (row) { return textOrNull(row.type); }],
      ["user_ids", function (row) { return jsonOrNull(row.user_ids); }],
      ["last_message_at", function (row) { return timestampOrNull(row.last_message_at); }]
    ]
  },
  messages: {
    table: "messages",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }],
      ["conversation_id", function (row) { return textOrNull(row.conversation_id); }],
      ["seq", function (row) { return bigintOrNull(row.seq); }],
      ["sender_id", function (row) { return textOrNull(row.sender_id); }],
      ["created_at", function (row) { return timestampOrNull(row.created_at); }]
    ]
  },
  market_prices: {
    table: "market_prices",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }],
      ["species_code", function (row) { return intOrNull(row.species_code); }],
      ["trade_date", function (row) { return dateOrNull(row.trade_date); }],
      ["market_name", function (row) { return textOrNull(row.market_name); }]
    ]
  },
  market_species_catalog: {
    table: "market_species_catalog",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }],
      ["species_code", function (row) { return intOrNull(row.species_code); }]
    ]
  },
  market_catalog_state: {
    table: "market_catalog_state",
    key: "id",
    columns: [
      ["id", function (row) { return textOrNull(row.id); }]
    ]
  },
  market_locations: {
    table: "market_locations",
    key: "market_name",
    columns: [
      ["market_name", function (row) { return textOrNull(row.market_name); }],
      ["region", function (row) { return textOrNull(row.region); }],
      ["verified", function (row) { return booleanOrNull(row.verified); }]
    ]
  },
  market_fetch_state: {
    table: "market_fetch_state",
    key: "species_code",
    columns: [
      ["species_code", function (row) { return intOrNull(row.species_code); }]
    ]
  }
};

/* 舊版 bootstrap 會 drop 這個已移除的集合；保留空集合語意。 */
const REMOVED_COLLECTIONS = ["species_market_codes"];

function tableNames() {
  return Object.keys(TABLES);
}

function definitionFor(collection) {
  if (REMOVED_COLLECTIONS.indexOf(collection) !== -1) return null;
  const definition = TABLES[collection];
  if (!definition) throw new Error("未知的資料集合：" + collection);
  return definition;
}

function columnNames(definition) {
  return definition.columns.map(function (column) { return column[0]; });
}

function project(definition, row) {
  const values = {};
  for (const column of definition.columns) {
    values[column[0]] = column[1](row || {});
  }
  return values;
}

function keyValue(definition, row) {
  const values = project(definition, row);
  return values[definition.key];
}

module.exports = {
  tableNames: tableNames,
  definitionFor: definitionFor,
  columnNames: columnNames,
  project: project,
  keyValue: keyValue
};
