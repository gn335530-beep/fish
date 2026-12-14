/* 行情按需抓取：TTL 快取、negative cache、in-flight 去重與 90 天清理。 */

const upstream = require("./upstream");
const repository = require("./repository");
const cache = require("./fetch-cache");
const { normalizeRows } = require("./normalize");
const { addDays, maxDate, todayIso } = require("./dates");

const KEEP_DAYS = 90;
const LATEST_WINDOW_DAYS = 14;
const DATE_LOOKBACK_DAYS = 7;

const inFlight = new Map();

/* 併發去重：同 key 的並行操作共用同一個 promise，settle 後移除。
   去重要在 async 讀取（如 getState）之前註冊，否則兩個並行請求會錯開空窗。 */
function dedupe(key, run) {
  const pending = inFlight.get(key);
  if (pending) return pending;
  const task = run();
  inFlight.set(key, task);
  const settle = function () {
    if (inFlight.get(key) === task) inFlight.delete(key);
  };
  task.then(settle, settle);
  return task;
}

async function performFetch(mapping, from, to, options) {
  const isLatest = options && options.latest === true;
  const timeoutMs = options && options.timeoutMs;
  const fetchedAt = new Date().toISOString();
  try {
    const raw = await upstream.fetchRows({
      code: mapping.code, from: from, to: to, timeoutMs: timeoutMs
    });
    const rows = normalizeRows(raw, mapping, fetchedAt);
    await repository.upsertPrices(rows);

    const previous = await repository.getState(mapping.code);
    const latest = rows.reduce(function (value, row) { return maxDate(value, row.trade_date); }, null);
    const status = rows.length > 0 ? "ok" : "no_data";
    const changes = {
      last_checked_at: fetchedAt,
      last_trade_date: maxDate(previous && previous.last_trade_date, latest),
      last_row_count: rows.length,
      last_status: status,
      last_error: null,
      last_error_at: null,
      last_range_from: from,
      last_range_to: to
    };
    if (isLatest) changes.last_latest_at = fetchedAt;
    await repository.saveState(mapping.code, changes);
    await repository.pruneOlderThan(KEEP_DAYS);
    cache.remember(mapping.code, from, to, fetchedAt, status);
    return { status: status, rows: rows, cached: false };
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    const timedOut = Boolean(err && (err.timedOut === true ||
      err.name === "TimeoutError" || err.name === "AbortError"));
    const changes = {
      last_checked_at: fetchedAt,
      last_status: "error",
      last_error: message,
      last_error_at: fetchedAt
    };
    if (isLatest) changes.last_latest_at = fetchedAt;
    await repository.saveState(mapping.code, changes);
    /* 逾時不進 negative cache：下一次查詢要能重新嘗試並回報 LLM_TIMEOUT。 */
    if (!timedOut) cache.remember(mapping.code, from, to, fetchedAt, "error");
    return { status: "error", error: message, timedOut: timedOut, rows: [], cached: false };
  }
}

function ensureLatest(mapping, options) {
  const to = todayIso();
  const from = addDays(to, -LATEST_WINDOW_DAYS);
  return dedupe(cache.key(mapping.code, from, to), async function () {
    const state = await repository.getState(mapping.code);
    if (state && cache.isFresh(state.last_latest_at) &&
      await cache.hasBackingData(state, mapping, from, to)) {
      return cache.result(state.last_status);
    }
    return performFetch(mapping, from, to, {
      latest: true, timeoutMs: options && options.timeoutMs
    });
  });
}

/* 指定日若無資料（週末、休市），往回抓一週補上最近交易日；查詢仍只取 <= date。 */
function ensureDate(mapping, date, options) {
  const from = addDays(date, -DATE_LOOKBACK_DAYS);
  return dedupe(cache.key(mapping.code, from, date), async function () {
    if (await repository.hasPricesForCodeDate(mapping.code, date)) {
      return cache.result("ok");
    }
    const state = await repository.getState(mapping.code);
    if (cache.stateCovers(state, from, date) &&
      await cache.hasBackingData(state, mapping, from, date)) {
      return cache.result(state.last_status);
    }
    const cachedEntry = cache.entry(mapping.code);
    if (cachedEntry && cache.covers(cachedEntry, from, date) &&
      await cache.hasRangeData(cachedEntry, mapping, from, date)) {
      return cache.result(cachedEntry.status);
    }
    return performFetch(mapping, from, date, { timeoutMs: options && options.timeoutMs });
  });
}

/* 行情卡歷史：從 endDate 往回抓 N 個日曆日；抓取範圍多留 7 天緩衝。 */
function ensureHistory(mapping, endDate, days, options) {
  const to = endDate || todayIso();
  const from = addDays(to, -(days - 1 + DATE_LOOKBACK_DAYS));
  return dedupe(cache.key(mapping.code, from, to), async function () {
    const state = await repository.getState(mapping.code);
    if (cache.stateCovers(state, from, to) &&
      await cache.hasBackingData(state, mapping, from, to)) {
      return cache.result(state.last_status);
    }
    const cachedEntry = cache.entry(mapping.code);
    if (cachedEntry && cache.covers(cachedEntry, from, to) &&
      await cache.hasRangeData(cachedEntry, mapping, from, to)) {
      return cache.result(cachedEntry.status);
    }
    return performFetch(mapping, from, to, { timeoutMs: options && options.timeoutMs });
  });
}

/* force 一律打上游，但仍共用 in-flight 去重，避免同時查詢重複下載。 */
function forceFetch(mapping, options) {
  if (options.days) {
    const to = options.date || todayIso();
    const from = addDays(to, -(options.days - 1 + DATE_LOOKBACK_DAYS));
    return dedupe(cache.key(mapping.code, from, to), function () {
      return performFetch(mapping, from, to, { timeoutMs: options.timeoutMs });
    });
  }
  if (options.date) {
    const from = addDays(options.date, -DATE_LOOKBACK_DAYS);
    return dedupe(cache.key(mapping.code, from, options.date), function () {
      return performFetch(mapping, from, options.date, { timeoutMs: options.timeoutMs });
    });
  }
  const to = todayIso();
  const from = addDays(to, -LATEST_WINDOW_DAYS);
  return dedupe(cache.key(mapping.code, from, to), function () {
    return performFetch(mapping, from, to, {
      latest: true, timeoutMs: options.timeoutMs
    });
  });
}

/* CLI 與查詢服務共用同一套「最近／指定日期／歷史」選擇。 */
async function ensureFor(mapping, options) {
  const opts = options || {};
  if (opts.force) return forceFetch(mapping, opts);
  if (opts.days) return ensureHistory(mapping, opts.date || todayIso(), opts.days, opts);
  if (opts.date) return ensureDate(mapping, opts.date, opts);
  return ensureLatest(mapping, opts);
}

function resetCache() {
  cache.reset();
  inFlight.clear();
}

module.exports = {
  TTL_MS: cache.TTL_MS,
  ensureLatest: ensureLatest,
  ensureDate: ensureDate,
  ensureHistory: ensureHistory,
  ensureFor: ensureFor,
  resetCache: resetCache
};
