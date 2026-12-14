#!/usr/bin/env node
/* 套用版本化 schema migration：npm run db:migrate */

const path = require("node:path");
const { loadEnv } = require("../lib/env");
const { createPool } = require("../lib/db");
const { migrate } = require("../lib/migrate");

loadEnv(path.join(__dirname, "..", "..", ".env"));
loadEnv();

async function run() {
  const pool = createPool();
  try {
    const applied = await migrate(pool);
    if (applied.length === 0) {
      console.log("資料庫 schema 已是最新");
    } else {
      console.log("已套用 migration：" + applied.join("、"));
    }
  } finally {
    await pool.end();
  }
}

run().catch(function (error) {
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
});
