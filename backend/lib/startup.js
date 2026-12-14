/* 啟動初始化順序：連線 → migration → 市場對照同步 → 商品正規化；完成後才可接收請求。 */

const store = require("./store");
const { migrate } = require("./migrate");
const { seedMarketMappings } = require("./market/bootstrap");
const { normalizeProductData } = require("./product-data");

async function initializeDatabase(pool) {
  store.setPool(pool);
  await pool.query("SELECT 1");
  await migrate(pool);
  await seedMarketMappings();
  await normalizeProductData();
}

module.exports = { initializeDatabase: initializeDatabase };
