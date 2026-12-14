/* 測試與 e2e 共用的資料庫管理：名稱消毒、admin／目標 URL 建構、建立與刪除資料庫。 */

const { Client } = require("pg");
const { databaseUrl } = require("./db");

const MAX_NAME_LENGTH = 63;

function sanitizeDatabaseName(name) {
  const value = String(name == null ? "" : name)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
  if (!value) throw new Error("資料庫名稱無效：" + String(name));
  if (value.length > MAX_NAME_LENGTH) throw new Error("資料庫名稱過長：" + value);
  return value;
}

function resolveBase(baseUrl) {
  return baseUrl || databaseUrl();
}

function adminUrl(baseUrl) {
  const url = new URL(resolveBase(baseUrl));
  url.pathname = "/postgres";
  return url.toString();
}

function urlForDatabase(name, baseUrl) {
  const url = new URL(resolveBase(baseUrl));
  url.pathname = "/" + sanitizeDatabaseName(name);
  return url.toString();
}

async function withAdmin(baseUrl, fn) {
  const client = new Client({ connectionString: adminUrl(baseUrl) });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function createDatabase(name, baseUrl) {
  const safe = sanitizeDatabaseName(name);
  await withAdmin(baseUrl, function (client) {
    return client.query('CREATE DATABASE "' + safe + '"');
  });
}

async function dropDatabase(name, baseUrl) {
  const safe = sanitizeDatabaseName(name);
  await withAdmin(baseUrl, function (client) {
    return client.query('DROP DATABASE IF EXISTS "' + safe + '" WITH (FORCE)');
  });
}

async function recreateDatabase(name, baseUrl) {
  const safe = sanitizeDatabaseName(name);
  await dropDatabase(safe, baseUrl);
  await createDatabase(safe, baseUrl);
}

function uniqueDatabaseName() {
  const raw = "fishmatch_test_" + process.pid + "_" + Date.now().toString(36) +
    "_" + Math.random().toString(36).slice(2, 8);
  return sanitizeDatabaseName(raw);
}

module.exports = {
  sanitizeDatabaseName: sanitizeDatabaseName,
  adminUrl: adminUrl,
  urlForDatabase: urlForDatabase,
  createDatabase: createDatabase,
  dropDatabase: dropDatabase,
  recreateDatabase: recreateDatabase,
  uniqueDatabaseName: uniqueDatabaseName
};
