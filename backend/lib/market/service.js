/* 行情查詢服務：呼叫端要求時每次都抓上游，再以本機資料組回應。 */

const fetchService = require("./fetch");
const query = require("./query");
const { todayIso } = require("./dates");

async function getMarketPrice(options) {
  const mapping = options.mapping;
  const fetchOptions = options.includeHistory
    ? {
      date: options.date || todayIso(),
      days: options.days || 7,
      force: options.force === true,
      timeoutMs: options.timeoutMs
    }
    : { date: options.date, force: options.force === true, timeoutMs: options.timeoutMs };
  const fetched = await fetchService.ensureFor(mapping, fetchOptions);

  const result = await query.buildResult(Object.assign({}, options, { mapping: mapping }));
  if (fetched.status === "error" && !result.found) {
    return {
      found: false,
      reason: fetched.timedOut ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNAVAILABLE",
      species_code: mapping.code,
      official_name: mapping.official_name || null,
      is_aquaculture: mapping.is_aquaculture === true
    };
  }
  return result;
}

module.exports = { getMarketPrice: getMarketPrice };
