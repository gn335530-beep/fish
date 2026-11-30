/* 官方魚種名稱的查詢名稱：把官方名稱的列舉、替代名與品質標記展開成可精確比對的名稱。 */

const ENUM = "、";
const SLASH = "/";
const OTHER_PREFIX = "其他";
const FARM_PREFIX = "養殖";
const FARM_SUFFIX = "養";
const SEA_SUFFIX = "海";

/* 括號或【】裡的品質標記；不是魚名的一部分。 */
const QUALIFIERS = new Set(["養", "海", "野生", "進口", "冷凍", "加工"]);

/* 斜線後接的部位；要接回前一段的基底，例如「鮭魚頭/尾」→「鮭魚尾」。 */
const BODY_PARTS = new Set(["頭", "尾", "片", "切", "肉", "骨", "卵", "皮", "肚"]);
const BODY_END = /[頭尾片切肉骨卵皮肚]$/;

const LEADING_PAREN = /^[（(]([^）)]+)[）)]\s*(.+)$/;
const TRAILING_PAREN = /^(.+?)[（(]([^）)]+)[）)]$/;
const TRAILING_BRACKET = /^(.+?)【([^】]+)】$/;

function clean(value) {
  return String(value === undefined || value === null ? "" : value).trim();
}

function categoryOf(row) {
  const category = clean(row && row.category);
  if (category) return category.charAt(0);
  return clean(row && row.species_code).charAt(0);
}

/* 後置括號與【】共用：展開基底名稱，內容不是品質標記時才當別名。 */
function expandWrapped(base, content, category, out, depth) {
  expand(clean(base), category, out, depth + 1);
  if (!QUALIFIERS.has(clean(content))) expand(content, category, out, depth + 1);
}

function expand(raw, category, out, depth) {
  if (depth > 4) return;
  const text = clean(raw);
  if (!text) return;

  /* 「其他...」是類別名稱；整串保留，不拆列舉、斜線或品質標記。 */
  if (text.indexOf(OTHER_PREFIX) === 0) {
    out.add(text);
    return;
  }

  if (text.indexOf(ENUM) !== -1) {
    text.split(ENUM).forEach(function (part) {
      expand(part, category, out, depth + 1);
    });
    return;
  }

  if (text.indexOf(SLASH) !== -1) {
    const parts = text.split(SLASH).map(clean).filter(Boolean);
    parts.forEach(function (part, index) {
      if (index > 0 && BODY_PARTS.has(part)) {
        const base = parts[0].replace(BODY_END, "");
        if (base) out.add(base + part);
        return;
      }
      expand(part, category, out, depth + 1);
    });
    return;
  }

  const leading = LEADING_PAREN.exec(text);
  if (leading) {
    expand(leading[2], category, out, depth + 1);
    return;
  }

  const trailing = TRAILING_PAREN.exec(text);
  if (trailing) {
    expandWrapped(trailing[1], trailing[2], category, out, depth);
    return;
  }

  const bracket = TRAILING_BRACKET.exec(text);
  if (bracket) {
    expandWrapped(bracket[1], bracket[2], category, out, depth);
    return;
  }

  if (text.indexOf(FARM_PREFIX) === 0 && text.length > FARM_PREFIX.length) {
    out.add(text.slice(FARM_PREFIX.length));
    return;
  }
  if (text.endsWith(FARM_SUFFIX) && text.length > 2) {
    out.add(text.slice(0, -FARM_SUFFIX.length));
    return;
  }
  if (text.endsWith(SEA_SUFFIX) && text.length > 2 &&
    (category === "4" || category === "5")) {
    out.add(text.slice(0, -SEA_SUFFIX.length));
    return;
  }

  out.add(text);
}

/* 回傳官方名稱與所有衍生的查詢名稱；官方名稱固定排第一。 */
function searchNames(row) {
  const official = clean(row && row.official_name);
  const out = new Set();
  if (official) out.add(official);

  const category = categoryOf(row);
  expand(official, category, out, 0);
  const aliases = Array.isArray(row && row.aliases) ? row.aliases : [];
  aliases.forEach(function (alias) {
    expand(alias, category, out, 0);
  });

  return [...out];
}

/* 衍生查詢名稱，排除官方名稱；字典查詢模組再補上常見別名。 */
function aliasesOf(row) {
  const official = clean(row && row.official_name);
  return searchNames(row).filter(function (name) {
    return name !== official;
  });
}

module.exports = {
  searchNames: searchNames,
  aliasesOf: aliasesOf
};
