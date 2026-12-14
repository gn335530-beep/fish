/* 每個測試檔建立獨立命名的 Postgres 測試庫：CREATE DATABASE → migrate → 使用 → DROP。 */

const { Client, Pool } = require("pg");
const { databaseUrl } = require("../lib/db");
const { migrate } = require("../lib/migrate");

function adminUrl() {
  const url = new URL(databaseUrl());
  url.pathname = "/postgres";
  return url.toString();
}

function urlForDatabase(name) {
  const url = new URL(databaseUrl());
  url.pathname = "/" + name;
  return url.toString();
}

function uniqueName() {
  const raw = "fishmatch_test_" + process.pid + "_" + Date.now().toString(36) +
    "_" + Math.random().toString(36).slice(2, 8);
  return raw.toLowerCase().replace(/[^a-z0-9_]/g, "");
}

async function withAdmin(fn) {
  const client = new Client({ connectionString: adminUrl() });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function dropDatabase(name) {
  await withAdmin(function (client) {
    return client.query('DROP DATABASE IF EXISTS "' + name + '" WITH (FORCE)');
  });
}

async function createTestDatabase(options) {
  const settings = options || {};
  const name = settings.name || uniqueName();
  await withAdmin(function (client) {
    return client.query('CREATE DATABASE "' + name + '"');
  });
  const url = urlForDatabase(name);
  const pool = new Pool({ connectionString: url, max: 5 });
  try {
    if (settings.migrate !== false) await migrate(pool);
  } catch (error) {
    await pool.end();
    await dropDatabase(name);
    throw error;
  }
  let dropped = false;
  return {
    name: name,
    url: url,
    pool: pool,
    drop: async function () {
      if (dropped) return;
      dropped = true;
      await pool.end();
      await dropDatabase(name);
    }
  };
}

module.exports = {
  createTestDatabase: createTestDatabase,
  urlForDatabase: urlForDatabase
};
