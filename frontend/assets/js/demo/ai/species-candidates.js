/* 候選魚種：官方名稱相同時附代碼；選擇時接受名稱、別名或代碼。 */

function labelsOf(candidates) {
  const counts = {};
  (candidates || []).forEach(function (row) {
    const name = String(row.official_name || "");
    counts[name] = (counts[name] || 0) + 1;
  });
  return (candidates || []).map(function (row) {
    const name = String(row.official_name || "");
    if (counts[name] > 1) return name + "（代碼 " + row.species_code + "）";
    return name;
  });
}

/* 候選追問文字；有代碼時提醒可以直接回代碼。 */
export function candidateQuestion(name, candidates) {
  const labels = labelsOf(candidates);
  const hint = labels.some(function (label) {
    return label.indexOf("（代碼 ") !== -1;
  }) ? "；也可直接回覆代碼。" : "";
  return "搜尋到多種" + name + "，請問是哪一種" + name +
    "？請選擇：" + labels.join("、") + hint;
}

function namesOf(row) {
  return [row.official_name].concat(row.aliases || []);
}

/* 先比代碼；再比完整名稱；最後才接受句子中包含唯一候選名稱。 */
export function matchCandidate(text, candidates) {
  const source = String(text || "").trim();
  const list = candidates || [];

  const code = /(?:^|[^\d])(\d{4,6})(?:[^\d]|$)/.exec(source);
  if (code) {
    const byCode = list.filter(function (row) {
      return String(row.species_code) === code[1];
    });
    if (byCode.length === 1) return byCode[0];
  }

  const exact = list.filter(function (row) {
    return namesOf(row).some(function (name) { return name === source; });
  });
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;

  const contained = list.filter(function (row) {
    return namesOf(row).some(function (name) { return source.indexOf(name) !== -1; });
  });
  return contained.length === 1 ? contained[0] : null;
}
