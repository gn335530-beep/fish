/* market_prices 與 market_fetch_state 的存取；兩者都以 species_code 為鍵。 */

const { all, findById, insert, patch, remove } = require("../store");
const { addDays, maxDate, todayIso } = require("./dates");

async function upsertPrices(rows) {
  let written = 0;
  for (const row of rows) {
    const existing = await findById("market_prices", row.id);
    if (existing) {
      await patch("market_prices", existing.id, row);
    } else {
      await insert("market_prices", row);
    }
    written += 1;
  }
  return written;
}

async function getState(code) {
  return findById("market_fetch_state", code);
}

async function saveState(code, changes) {
  const existing = await getState(code);
  if (existing) return patch("market_fetch_state", code, changes);
  return insert("market_fetch_state", Object.assign({
    species_code: Number(code),
    last_checked_at: null,
    last_trade_date: null,
    last_row_count: 0,
    last_status: "",
    last_error: null,
    last_error_at: null,
    last_range_from: null,
    last_range_to: null,
    last_latest_at: null
  }, changes));
}

function allStates() {
  return all("market_fetch_state");
}

function allPrices() {
  return all("market_prices");
}

async function pricesForCode(code, tradeDate) {
  const rows = await allPrices();
  return rows.filter(function (row) {
    return Number(row.species_code) === Number(code) && row.trade_date === tradeDate;
  });
}

async function hasPricesForCodeDate(code, tradeDate) {
  const rows = await allPrices();
  return rows.some(function (row) {
    return Number(row.species_code) === Number(code) && row.trade_date === tradeDate;
  });
}

async function hasPricesInCodeRange(code, from, to) {
  if (!from || !to) return false;
  const rows = await allPrices();
  return rows.some(function (row) {
    return Number(row.species_code) === Number(code) && row.trade_date >= from && row.trade_date <= to;
  });
}

async function latestTradeDateForCode(code, onOrBefore) {
  let latest = null;
  for (const row of await allPrices()) {
    if (Number(row.species_code) !== Number(code)) continue;
    if (onOrBefore && row.trade_date > onOrBefore) continue;
    latest = maxDate(latest, row.trade_date);
  }
  return latest;
}

async function tradeDatesForCode(code, onOrBefore) {
  const dates = new Set();
  for (const row of await allPrices()) {
    if (Number(row.species_code) !== Number(code)) continue;
    if (onOrBefore && row.trade_date > onOrBefore) continue;
    dates.add(row.trade_date);
  }
  return [...dates].sort();
}

async function pruneOlderThan(days) {
  const cutoff = addDays(todayIso(), -days);
  let removed = 0;
  for (const row of await allPrices()) {
    if (row.trade_date < cutoff) {
      await remove("market_prices", row.id);
      removed += 1;
    }
  }
  for (const state of await allStates()) {
    const lastChecked = String(state.last_checked_at || "");
    if (!lastChecked || lastChecked.slice(0, 10) < cutoff) {
      await remove("market_fetch_state", state.species_code);
      removed += 1;
    }
  }
  return removed;
}

module.exports = {
  upsertPrices: upsertPrices,
  getState: getState,
  saveState: saveState,
  allStates: allStates,
  allPrices: allPrices,
  pricesForCode: pricesForCode,
  hasPricesForCodeDate: hasPricesForCodeDate,
  hasPricesInCodeRange: hasPricesInCodeRange,
  latestTradeDateForCode: latestTradeDateForCode,
  tradeDatesForCode: tradeDatesForCode,
  pruneOlderThan: pruneOlderThan
};
