/* 常見說法對到官方名稱；官方名稱可能隨日期變動，因此值可以放多個名稱。 */

const COMMON_ALIASES = {
  "土魠魚": ["土魠"],
  "嘉鱲": ["加鱲", "嘉鱲", "真鯛"],
  "赤鯮": ["赤宗", "赤鯮"],
  "海鱸": ["七星鱸", "海鱸"],
  "竹筴魚": ["巴闌", "巴攏", "竹筴魚"],
  "石斑": ["石斑魚", "龍膽石斑", "其他石斑魚"],
  "吳郭魚": ["吳郭魚", "尼羅紅魚", "尼羅魚"],
  "鮭魚": ["鮭魚", "大西洋鮭"],
  "青嘴仔": ["龍尖、青嘴", "青嘴", "龍尖"],
  "龍占": ["龍尖、青嘴", "龍尖"],
  "尖嘴仔": ["龍尖、青嘴", "龍尖"],
  "青嘴龍占": ["龍尖、青嘴", "青嘴"]
};

function targetsOf(name) {
  return COMMON_ALIASES[String(name === undefined || name === null ? "" : name).trim()] || [];
}

/* 反查：某個官方名稱有哪些常見說法。 */
function aliasesFor(officialName) {
  const target = String(officialName === undefined || officialName === null ? "" : officialName).trim();
  if (!target) return [];
  return Object.keys(COMMON_ALIASES).filter(function (alias) {
    return COMMON_ALIASES[alias].indexOf(target) !== -1;
  });
}

module.exports = {
  targetsOf: targetsOf,
  aliasesFor: aliasesFor
};
