/* 後端入口：先完成資料庫初始化才開始 listen，DB 未就緒時不接收請求。 */

const path = require("node:path");
const { loadEnv } = require("./lib/env");
const { createPool } = require("./lib/db");
const { initializeDatabase } = require("./lib/startup");

loadEnv(path.join(__dirname, "..", ".env"));
loadEnv();

async function start() {
  const port = Number(process.env.PORT) || 3001;
  const pool = createPool();
  try {
    await initializeDatabase(pool);
  } catch (error) {
    try { await pool.end(); } catch (endError) { /* 保留初始化錯誤 */ }
    throw error;
  }
  const app = require("./app");
  return new Promise(function (resolve, reject) {
    const server = app.listen(port, function () {
      console.log("FishMatch backend is running at http://localhost:" + port);
      resolve(server);
    });
    server.on("error", reject);
  });
}

if (require.main === module) {
  start().catch(function (error) {
    console.error(error && error.message ? error.message : error);
    process.exitCode = 1;
  });
}

module.exports = { start: start };
