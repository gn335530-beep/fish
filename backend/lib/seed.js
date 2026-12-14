/* 清空所有資料表並從 db.seed.json 灌入 5 個種子集合；db:seed 與 e2e 共用。 */

const fs = require("node:fs");
const store = require("./store");
const { tableNames } = require("./store-tables");

const SEEDED_COLLECTIONS = ["users", "products", "conversations", "messages", "counters"];

async function seedDatabase(pool, seedFile) {
  const seed = JSON.parse(fs.readFileSync(seedFile, "utf8"));
  store.setPool(pool);
  await store.transaction(async function (tx) {
    for (const table of tableNames()) {
      await tx.dropCollection(table);
    }
    for (const collection of SEEDED_COLLECTIONS) {
      await tx.setAll(collection, seed[collection] || []);
    }
  });
  return {
    counts: SEEDED_COLLECTIONS.reduce(function (out, collection) {
      out[collection] = (seed[collection] || []).length;
      return out;
    }, {})
  };
}

module.exports = {
  SEEDED_COLLECTIONS: SEEDED_COLLECTIONS,
  seedDatabase: seedDatabase
};
