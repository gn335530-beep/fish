/* 官方代碼字典查詢：官方名稱與衍生查詢名稱優先，其次常見別名或純數字代碼；不做模糊比對。 */

const catalogStore = require("./catalog-store");
const { searchNames } = require("./catalog-names");
const commonAliases = require("./catalog-common-aliases");

function allAliases(row) {
  const official = String((row && row.official_name) || "").trim();
  const names = searchNames(row).filter(function (name) { return name !== official; });
  commonAliases.aliasesFor(official).forEach(function (name) {
    if (names.indexOf(name) === -1) names.push(name);
  });
  return names;
}

/* 官方名稱與它衍生出的查詢名稱；不含常見別名。 */
function matchesOfficial(row, text) {
  return searchNames(row).indexOf(text) !== -1;
}

function allNames(row) {
  const official = String((row && row.official_name) || "").trim();
  return official ? [official].concat(allAliases(row)) : allAliases(row);
}

function candidate(row) {
  return {
    species_code: row.species_code,
    official_name: row.official_name,
    aliases: allAliases(row),
    category: row.category,
    is_aquaculture: row.is_aquaculture === true,
    last_seen_date: row.last_seen_date
  };
}

async function sortedRows() {
  const rows = await catalogStore.allCodes();
  return rows.slice().sort(function (a, b) {
    return Number(a.species_code) - Number(b.species_code);
  });
}

/* 回傳候選；同名多代碼時全部回傳，順序固定為代碼由小到大。 */
async function lookup(query) {
  const text = String(query === undefined || query === null ? "" : query).trim();
  const rows = await sortedRows();
  if (!text) return { candidates: rows.map(candidate) };

  if (/^\d+$/.test(text)) {
    return {
      candidates: rows.filter(function (row) {
        return String(row.species_code) === text;
      }).map(candidate)
    };
  }

  /* 官方名稱與其衍生名稱優先；常見別名只在沒有官方名稱命中時才使用。 */
  const official = rows.filter(function (row) { return matchesOfficial(row, text); });
  if (official.length > 0) return { candidates: official.map(candidate) };

  const wanted = new Set([text].concat(commonAliases.targetsOf(text)));
  return {
    candidates: rows.filter(function (row) {
      return allNames(row).some(function (name) { return wanted.has(name); });
    }).map(candidate)
  };
}

module.exports = {
  lookup: lookup
};
