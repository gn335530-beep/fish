/* 版本化 SQL migration runner：依檔名排序，逐檔交易套用，已套用版本記錄在 schema_migrations。 */

const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");

const MIGRATIONS_DIR = path.join(__dirname, "..", "migrations");

function migrationFiles(dir) {
  return fs.readdirSync(dir)
    .filter(function (name) { return name.endsWith(".sql"); })
    .sort();
}

function versionOf(file) {
  return file.replace(/\.sql$/, "");
}

async function ensureTable(client) {
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (" +
    "version TEXT PRIMARY KEY, " +
    "name TEXT NOT NULL, " +
    "applied_at TIMESTAMPTZ NOT NULL DEFAULT now())"
  );
}

async function applyMigration(client, dir, file) {
  const version = versionOf(file);
  const sql = fs.readFileSync(path.join(dir, file), "utf8");
  await client.query("BEGIN");
  try {
    await client.query(sql);
    await client.query(
      "INSERT INTO schema_migrations (version, name) VALUES ($1, $2)",
      [version, file]
    );
    await client.query("COMMIT");
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch (rollbackError) { /* 保留原始錯誤 */ }
    throw new Error("migration " + file + " 失敗：" + error.message, { cause: error });
  }
  return version;
}

async function migrate(pool, options) {
  const dir = (options && options.dir) || MIGRATIONS_DIR;
  const ownsClient = pool instanceof Pool;
  const client = ownsClient ? await pool.connect() : pool;
  try {
    await ensureTable(client);
    const applied = await client.query("SELECT version FROM schema_migrations");
    const done = new Set(applied.rows.map(function (row) { return row.version; }));
    const newlyApplied = [];
    for (const file of migrationFiles(dir)) {
      if (done.has(versionOf(file))) continue;
      newlyApplied.push(await applyMigration(client, dir, file));
    }
    return newlyApplied;
  } finally {
    if (ownsClient) client.release();
  }
}

module.exports = {
  MIGRATIONS_DIR: MIGRATIONS_DIR,
  migrationFiles: migrationFiles,
  migrate: migrate
};
