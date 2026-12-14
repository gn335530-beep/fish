/* 每次 e2e 都建立獨立 PostgreSQL 測試庫並從 seed 重建，避免污染開發資料。 */

const path = require("node:path");
const { Client } = require("pg");
const { loadEnv } = require("../../backend/lib/env");
const { databaseUrl, createPool } = require("../../backend/lib/db");
const { migrate } = require("../../backend/lib/migrate");
const { seedDatabase } = require("../../backend/lib/seed");

const SEED_FILE = path.join(__dirname, "..", "..", "backend", "db.seed.json");

async function prepareDatabase() {
  loadEnv(path.join(__dirname, "..", "..", ".env"));
  loadEnv();
  const baseUrl = databaseUrl();
  const name = process.env.E2E_DATABASE_NAME || "fishmatch_e2e";
  const target = new URL(baseUrl);
  target.pathname = "/" + name;
  const admin = new URL(baseUrl);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    await client.query('DROP DATABASE IF EXISTS "' + name + '" WITH (FORCE)');
    await client.query('CREATE DATABASE "' + name + '"');
  } finally {
    await client.end();
  }
  process.env.DATABASE_URL = target.toString();
  const pool = createPool(process.env.DATABASE_URL);
  try {
    await migrate(pool);
    await seedDatabase(pool, SEED_FILE);
  } finally {
    await pool.end();
  }
}

async function main() {
  await prepareDatabase();
  process.env.PORT = process.env.PORT || "3101";
  /* E2E 一律走規則引擎，避免本機 .env 讓測試打真實外部服務。 */
  process.env.LLM_ENABLED = "false";
  process.env.LLM_WEB_SEARCH = "false";
  const { start } = require("../../backend/server.js");
  await start();
}

main().catch(function (error) {
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
});
