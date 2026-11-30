/* 代碼回覆：草稿魚名的候選代碼只由後端解析，魚名保留釣客原文。 */

const species = require("./listing-species");

const CODE_IN_TEXT = /(?:^|[^\d])(\d{4,6})(?:[^\d]|$)/;
const CODE_ONLY = /^\s*(\d{4,6})\s*$/;
const CODE_LABEL = "（代碼 ";

function clean(value) {
  return String(value === undefined || value === null ? "" : value).trim();
}

function codeIn(text) {
  const match = CODE_IN_TEXT.exec(String(text || ""));
  return match ? match[1] : null;
}

function codeOnly(text) {
  const match = CODE_ONLY.exec(String(text || ""));
  return match ? match[1] : null;
}

/* 同名候選才附代碼；一般魚名不顯示代碼噪音。 */
function labelsOf(candidates) {
  const counts = {};
  candidates.forEach(function (row) {
    const name = clean(row.official_name);
    counts[name] = (counts[name] || 0) + 1;
  });
  return candidates.map(function (row) {
    const name = clean(row.official_name);
    return counts[name] > 1 ? name + CODE_LABEL + row.species_code + "）" : name;
  });
}

function questionOf(name, candidates, prefix) {
  const labels = labelsOf(candidates);
  const hint = labels.some(function (label) {
    return label.indexOf(CODE_LABEL) !== -1;
  }) ? "；也可直接回覆代碼。" : "";
  return (prefix || "") + "搜尋到多種" + name + "，請問是哪一種" + name +
    "？請選擇：" + labels.join("、") + hint;
}

/* 回傳 selected（選定代碼）、invalid（代碼不在目前候選）或 null（不是代碼回覆）。 */
async function resolve(text, draft, timeoutMs) {
  const source = clean(text);
  const code = codeIn(source);
  if (!code) return null;

  const name = clean(draft && draft.fish_species);
  if (name) {
    const found = await species.lookup(name, timeoutMs);
    if (!found.available) return null;
    const matched = found.candidates.filter(function (row) {
      return String(row.species_code) === code;
    });
    if (matched.length === 1) {
      return { selected: { species_code: matched[0].species_code } };
    }
    if (matched.length === 0 && found.candidates.length > 1) {
      return {
        invalid: {
          code: code,
          name: name,
          message: questionOf(name, found.candidates, "代碼 " + code + " 不在目前候選中，請重新選擇：")
        }
      };
    }
    return null;
  }

  if (!codeOnly(source)) return null;
  const found = await species.lookup(code, timeoutMs);
  if (found.candidates.length !== 1) return null;
  return {
    selected: {
      species_code: found.candidates[0].species_code,
      fish_species: found.candidates[0].official_name
    }
  };
}

module.exports = {
  resolve: resolve
};
