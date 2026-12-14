#!/usr/bin/env node
/* 手動行情 CLI：npm run market:fetch -- <代碼或魚種> [--date YYYY-MM-DD] [--days 7|30]
   或 npm run market:fetch -- --status */

const path = require("node:path");
const { loadEnv } = require("../lib/env");
const { createPool } = require("../lib/db");
const { initializeDatabase } = require("../lib/startup");
const fetchService = require("../lib/market/fetch");
const repository = require("../lib/market/repository");
const { resolveCode, resolveName } = require("../lib/market/catalog-mapping");
const { parseIsoDate } = require("../lib/market/dates");

loadEnv(path.join(__dirname, "..", "..", ".env"));
loadEnv();

function parseArgs(argv) {
  const out = { species: null, date: null, days: null, status: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--status") out.status = true;
    else if (arg === "--date") out.date = argv[i += 1] || null;
    else if (arg === "--days") out.days = Number(argv[i += 1]);
    else if (arg.indexOf("--") !== 0 && !out.species) out.species = arg;
  }
  return out;
}

async function printStatus() {
  const rows = (await repository.allStates()).sort(function (a, b) {
    return Number(a.species_code) - Number(b.species_code);
  });
  if (rows.length === 0) {
    console.log("尚無行情抓取紀錄");
    return;
  }
  console.log("代碼\t狀態\t最後交易日\t筆數\t最後檢查\t錯誤");
  for (const row of rows) {
    console.log([
      row.species_code,
      row.last_status || "",
      row.last_trade_date || "",
      row.last_row_count === undefined ? "" : row.last_row_count,
      row.last_checked_at || "",
      row.last_error || ""
    ].join("\t"));
  }
}

async function resolveSpecies(value) {
  if (/^\d+$/.test(value)) {
    const result = await resolveCode(value);
    if (result.error === "CATALOG_UNAVAILABLE") throw new Error("官方魚種代碼字典尚未同步");
    if (result.error) throw new Error("查無魚種：" + value);
    return result;
  }
  const result = await resolveName(value);
  if (result.error === "AMBIGUOUS_SPECIES") {
    const labels = result.candidates.map(function (row) {
      return row.official_name + "(" + row.species_code + ")";
    }).join("、");
    throw new Error("魚種名稱對到多個代碼：" + labels);
  }
  if (result.error === "CATALOG_UNAVAILABLE") throw new Error("官方魚種代碼字典尚未同步");
  if (result.error) throw new Error("查無魚種：" + value);
  return result;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const pool = createPool();
  try {
    await initializeDatabase(pool);
    if (args.status) {
      await printStatus();
      return 0;
    }
    if (!args.species) {
      console.error("用法：npm run market:fetch -- <代碼或魚種> [--date YYYY-MM-DD] [--days 7|30]");
      return 1;
    }
    if (args.date && !parseIsoDate(args.date)) {
      console.error("日期格式必須是 YYYY-MM-DD：" + args.date);
      return 1;
    }
    if (args.days !== null && args.days !== 7 && args.days !== 30) {
      console.error("--days 只接受 7 或 30");
      return 1;
    }

    const resolved = await resolveSpecies(args.species);
    const mapping = resolved.mapping;
    const result = await fetchService.ensureFor(mapping, {
      date: args.date,
      days: args.days
    });

    const state = await repository.getState(mapping.code);
    const summary = {
      species_code: mapping.code,
      official_name: mapping.official_name,
      status: result.status,
      rows: result.rows.length,
      last_trade_date: state ? state.last_trade_date : null,
      error: result.error || null
    };
    console.log(JSON.stringify(summary, null, 2));
    return result.status === "error" ? 1 : 0;
  } finally {
    await pool.end();
  }
}

run().then(function (code) {
  process.exitCode = code;
}).catch(function (err) {
  console.error(err && err.message ? err.message : err);
  process.exitCode = 1;
});
