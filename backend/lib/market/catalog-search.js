/* 官方代碼字典查詢：精確官方名稱、衍生查詢名稱、常見別名或純數字代碼；不做模糊比對。 */

const catalogStore = require("./catalog-store");
const { aliasesOf } = require("./catalog-names");
const commonAliases = require("./catalog-common-aliases");

function allAliases(row) {
  const names = aliasesOf(row);
  commonAliases.aliasesFor(row && row.official_name).forEach(function (name) {
    if (names.indexOf(name) === -1) names.push(name);
  });
  return names;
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

function sortedRows() {
  return catalogStore.allCodes().slice().sort(function (a, b) {
    return Number(a.species_code) - Number(b.species_code);
  });
}

/* 回傳候選；同名多代碼時全部回傳，順序固定為代碼由小到大。 */
function lookup(query) {
  const text = String(query === undefined || query === null ? "" : query).trim();
  const rows = sortedRows();
  if (!text) return { candidates: rows.map(candidate) };

  if (/^\d+$/.test(text)) {
    return {
      candidates: rows.filter(function (row) {
        return String(row.species_code) === text;
      }).map(candidate)
    };
  }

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
