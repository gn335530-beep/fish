/* 手動 CLI：代碼或名稱查詢、過去日期快取、--status 顯示狀態。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { createTestDatabase } = require("./test-db");
const store = require("../lib/store");
const repository = require("../lib/market/repository");
const catalogStore = require("../lib/market/catalog-store");
const { rocToIso } = require("../lib/market/dates");

const ROOT = path.join(__dirname, "..", "..");
let server = null;
let base = "";
let requests = 0;
const databases = [];

const SAMPLE = [{
  "交易日期": "1151022",
  "品種代碼": 2201,
  "魚貨名稱": "石斑魚",
  "市場名稱": "岡山",
  "上價": 200,
  "中價": 150,
  "下價": 100,
  "交易量": 10,
  "平均價": 1237
}];

test.before(async function () {
  server = http.createServer(function (req, res) {
    requests += 1;
    const url = new URL(req.url, "http://127.0.0.1");
    const from = rocToIso(url.searchParams.get("StartDate"));
    const to = rocToIso(url.searchParams.get("EndDate"));
    const rows = SAMPLE.filter(function (row) {
      const date = rocToIso(row["交易日期"]);
      return (!from || date >= from) && (!to || date <= to);
    });
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(rows));
  });
  await new Promise(function (resolve) { server.listen(0, resolve); });
  base = "http://127.0.0.1:" + server.address().port + "/";
});

test.after(async function () {
  for (const db of databases) {
    await db.drop();
  }
  await new Promise(function (resolve) { server.close(resolve); });
});

function run(args, db) {
  return new Promise(function (resolve, reject) {
    const child = spawn(process.execPath, [path.join(ROOT, "backend", "scripts", "market-fetch.js")].concat(args), {
      cwd: ROOT,
      env: Object.assign({}, process.env, {
        DATABASE_URL: db.url,
        FISHMATCH_MARKET_UPSTREAM: base
      })
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", function (chunk) { stdout += chunk.toString(); });
    child.stderr.on("data", function (chunk) { stderr += chunk.toString(); });
    child.on("error", reject);
    child.on("close", function (code) {
      resolve({ status: code, stdout: stdout, stderr: stderr });
    });
  });
}

async function seededDb() {
  const db = await createTestDatabase();
  databases.push(db);
  store.setPool(db.pool);
  await catalogStore.replace([{
    id: "msc_2201",
    species_code: 2201,
    official_name: "石斑魚",
    aliases: [],
    category: "2",
    is_aquaculture: false,
    last_seen_date: "2026-10-22"
  }]);
  await catalogStore.saveState({
    last_status: "ok",
    last_synced_at: new Date().toISOString(),
    last_attempt_at: new Date().toISOString(),
    last_row_count: 1,
    last_error: null,
    last_error_at: null
  });
  return db;
}

test("CLI 用代碼抓行情、重跑不重複打上游、--status 可看狀態", async function () {
  const db = await seededDb();
  const first = await run(["2201", "--date", "2026-10-22"], db);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /"status": "ok"/);
  assert.match(first.stdout, /"species_code": 2201/);
  assert.match(first.stdout, /"official_name": "石斑魚"/);

  store.setPool(db.pool);
  const prices = await repository.allPrices();
  const state = await repository.getState(2201);
  assert.equal(prices.length, 1);
  assert.equal(prices[0].trade_date, "2026-10-22");
  assert.equal(prices[0].price_per_kg_avg, 1237);
  assert.equal(prices[0].species_code, 2201);
  assert.equal("species_id" in prices[0], false);
  assert.equal(state.last_status, "ok");
  assert.equal(state.last_row_count, 1);
  assert.equal(state.species_code, 2201);
  assert.equal("species_id" in state, false);

  const afterFirst = requests;
  const second = await run(["2201", "--date", "2026-10-22"], db);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(requests, afterFirst, "過去日期已有行情時不應再打上游");

  const status = await run(["--status"], db);
  assert.equal(status.status, 0, status.stderr);
  assert.match(status.stdout, /2201/);
  assert.match(status.stdout, /ok/);
});

test("CLI 指定星期日會回補最近交易日", async function () {
  const coldDb = await seededDb();
  const before = requests;
  const result = await run(["2201", "--date", "2026-10-25"], coldDb);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /"status": "ok"/);
  assert.match(result.stdout, /"last_trade_date": "2026-10-22"/);
  assert.ok(requests > before);

  store.setPool(coldDb.pool);
  const prices = await repository.allPrices();
  assert.equal(prices.length, 1);
  assert.equal(prices[0].trade_date, "2026-10-22");
});

test("CLI 可用名稱查詢", async function () {
  const named = await run(["石斑魚", "--date", "2026-10-22"], await seededDb());
  assert.equal(named.status, 0, named.stderr);
  assert.match(named.stdout, /"species_code": 2201/);
});

test("CLI 拒絕未知魚種與無效日期", async function () {
  const db = await seededDb();
  const unknown = await run(["9999"], db);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /查無魚種/);

  const badDate = await run(["2201", "--date", "2026/10/22"], db);
  assert.equal(badDate.status, 1);
  assert.match(badDate.stderr, /YYYY-MM-DD/);
});
