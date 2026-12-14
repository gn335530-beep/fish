/* PostgreSQL 連線設定與連線池建立；其他模組透過注入取得 store，不直接持有 pool。 */

const { Pool } = require("pg");

const DEFAULT_DATABASE_URL = "postgres://fishmatch:fishmatch@localhost:5432/fishmatch";

function databaseUrl(explicit) {
  return explicit || process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
}

function createPool(explicit) {
  return new Pool({ connectionString: databaseUrl(explicit) });
}

module.exports = {
  DEFAULT_DATABASE_URL: DEFAULT_DATABASE_URL,
  databaseUrl: databaseUrl,
  createPool: createPool
};
