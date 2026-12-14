#!/usr/bin/env node
/* 清空所有資料表並從 db.seed.json 灌入 5 個種子集合：npm run db:seed */

const fs = require("node:fs");
const path = require("node:path");
const { loadEnv } = require("../lib/env");
const { createPool } = require("../lib/db");
const store = require("../lib/store");
const { tableNames } = require("../lib/store-tables");

loadEnv(path.join(__dirname, "..", "..", ".env"));
loadEnv();

const SEED_FILE = path.join(__dirname, "..", "db.seed.json");
const SEEDED_COLLECTIONS = ["users", "products", "conversations", "messages", "counters"];

async function run() {
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
  const pool = createPool();
  store.setPool(pool);
  try {
    await store.transaction(async function (tx) {
      for (const table of tableNames()) {
        await tx.dropCollection(table);
      }
      for (const collection of SEEDED_COLLECTIONS) {
        await tx.setAll(collection, seed[collection] || []);
      }
    });
    const summary = SEEDED_COLLECTIONS.map(function (collection) {
      return collection + " " + (seed[collection] || []).length;
    }).join("、");
    console.log("已灌入種子資料：" + summary);
  } finally {
    await pool.end();
  }
}

run().catch(function (error) {
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
});
