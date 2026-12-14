#!/usr/bin/env node
/* 清空所有資料表並從 db.seed.json 灌入 5 個種子集合：npm run db:seed */

const path = require("node:path");
const { loadEnv } = require("../lib/env");
const { createPool } = require("../lib/db");
const { seedDatabase, SEEDED_COLLECTIONS } = require("../lib/seed");

loadEnv(path.join(__dirname, "..", "..", ".env"));
loadEnv();

const SEED_FILE = path.join(__dirname, "..", "db.seed.json");

async function run() {
  const pool = createPool();
  try {
    const result = await seedDatabase(pool, SEED_FILE);
    const summary = SEEDED_COLLECTIONS.map(function (collection) {
      return collection + " " + result.counts[collection];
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
