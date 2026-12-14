/* 交易輔助：取得單一 client，BEGIN → fn(txApi) → COMMIT／ROLLBACK → 釋放。 */

async function runTransaction(pool, buildApi, fn) {
  if (!pool || typeof pool.connect !== "function") {
    throw new Error("store 尚未初始化");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const api = buildApi(client);
    const result = await fn(api);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      /* 保留原始錯誤；連線已失效時由 release 處理。 */
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { runTransaction: runTransaction };
