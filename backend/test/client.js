/* 測試用伺服器：每個測試檔建立獨立 Postgres 測試庫、灌 fixture、啟動 app 並登入測試帳號。 */

const { createTestDatabase } = require("./test-db");
const { seedFixture } = require("./fixture");
const store = require("../lib/store");
const { seedMarketMappings } = require("../lib/market/bootstrap");
const { normalizeProductData } = require("../lib/product-data");
const app = require("../app");

let server = null;
let base = "";
let database = null;
const tokens = {};

async function call(method, suffix, options) {
  const opts = options || {};
  const headers = {};
  if (opts.token) headers.Authorization = "Bearer " + opts.token;
  if (opts.body) headers["Content-Type"] = "application/json";
  const response = await fetch(base + suffix, {
    method: method,
    headers: headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  return { status: response.status, body: await response.json() };
}

async function start() {
  database = await createTestDatabase();
  store.setPool(database.pool);
  await seedFixture();
  await seedMarketMappings();
  await normalizeProductData();
  await new Promise(function (resolve) {
    server = app.listen(0, resolve);
  });
  base = "http://127.0.0.1:" + server.address().port;

  const accounts = [
    ["buyer", "0922222222", 2],
    ["seller", "0911111111", 1],
    ["third", "0933333333", 3],
    ["otherSeller", "0944444444", 4]
  ];
  for (const account of accounts) {
    const result = await call("POST", "/api/auth/login", {
      body: { username: account[1], password: "pw" + account[2] }
    });
    tokens[account[0]] = result.body.data.token;
  }
}

async function stop() {
  if (server) {
    const current = server;
    server = null;
    await new Promise(function (resolve) {
      current.close(resolve);
      if (typeof current.closeAllConnections === "function") current.closeAllConnections();
    });
  }
  if (database) {
    const current = database;
    database = null;
    await current.drop();
  }
}

function databaseUrl() {
  return database ? database.url : "";
}

function databasePool() {
  return database ? database.pool : null;
}

module.exports = {
  start: start,
  stop: stop,
  call: call,
  tokens: tokens,
  databaseUrl: databaseUrl,
  databasePool: databasePool
};
