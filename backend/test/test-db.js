/* 每個測試檔建立獨立命名的 Postgres 測試庫：CREATE DATABASE → migrate → 使用 → DROP。 */

const { Pool } = require("pg");
const { migrate } = require("../lib/migrate");
const dbAdmin = require("../lib/db-admin");

async function createTestDatabase() {
  const name = dbAdmin.uniqueDatabaseName();
  await dbAdmin.createDatabase(name);
  const url = dbAdmin.urlForDatabase(name);
  const pool = new Pool({ connectionString: url, max: 5 });
  try {
    await migrate(pool);
  } catch (error) {
    await pool.end();
    await dbAdmin.dropDatabase(name);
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
      await dbAdmin.dropDatabase(name);
    }
  };
}

module.exports = {
  createTestDatabase: createTestDatabase
};
