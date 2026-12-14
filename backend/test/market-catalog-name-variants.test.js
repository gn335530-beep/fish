/* 官方名稱正規化：列舉、替代名、括號、品質標記、常見別名與不該拆的名稱。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop } = require("./client");
const { raw, seedCatalog, resetCatalog, getCodes } = require("./market-catalog-helpers");

const ROWS = [
  raw({ "品種代碼": 2191, "魚貨名稱": "龍尖、青嘴" }),
  raw({ "品種代碼": 1181, "魚貨名稱": "黃臘鰺(紅杉)" }),
  raw({ "品種代碼": 2341, "魚貨名稱": "（日本）白帶魚" }),
  raw({ "品種代碼": 2351, "魚貨名稱": "鱝(魴仔)" }),
  raw({ "品種代碼": 1174, "魚貨名稱": "珍珠龍膽/龍虎斑" }),
  raw({ "品種代碼": 2781, "魚貨名稱": "鮭魚" }),
  raw({ "品種代碼": 2782, "魚貨名稱": "鮭魚頭/尾" }),
  raw({ "品種代碼": 4011, "魚貨名稱": "草蝦海" }),
  raw({ "品種代碼": 4012, "魚貨名稱": "草蝦養" }),
  raw({ "品種代碼": 5012, "魚貨名稱": "牡蠣養" }),
  raw({ "品種代碼": 5021, "魚貨名稱": "文蛤(海)" }),
  raw({ "品種代碼": 5022, "魚貨名稱": "文蛤養" }),
  raw({ "品種代碼": 5042, "魚貨名稱": "血蚶(養)" }),
  raw({ "品種代碼": 1601, "魚貨名稱": "烏母(養)" }),
  raw({ "品種代碼": 2601, "魚貨名稱": "烏母" }),
  raw({ "品種代碼": 1086, "魚貨名稱": "三角仔、金錢仔【養】" }),
  raw({ "品種代碼": 2086, "魚貨名稱": "三角仔、金錢仔" }),
  raw({ "品種代碼": 2570, "魚貨名稱": "剝皮魚（黑達仔）" }),
  raw({ "品種代碼": 2571, "魚貨名稱": "剝皮魚" }),
  raw({ "品種代碼": 2572, "魚貨名稱": "剝皮魚去頭" }),
  raw({ "品種代碼": 1041, "魚貨名稱": "虱目魚" }),
  raw({ "品種代碼": 1042, "魚貨名稱": "虱目魚肚" }),
  raw({ "品種代碼": 1043, "魚貨名稱": "虱目魚頭" }),
  raw({ "品種代碼": 1164, "魚貨名稱": "紅鰽" }),
  raw({ "品種代碼": 2031, "魚貨名稱": "赤海" }),
  raw({ "品種代碼": 2048, "魚貨名稱": "紅鰽海" }),
  raw({ "品種代碼": 1169, "魚貨名稱": "其他鯛類" }),
  raw({ "品種代碼": 2019, "魚貨名稱": "其他鯛類" }),
  raw({ "品種代碼": 1161, "魚貨名稱": "加鱲" }),
  raw({ "品種代碼": 2011, "魚貨名稱": "加鱲" }),
  raw({ "品種代碼": 2074, "魚貨名稱": "巴闌" }),
  raw({ "品種代碼": 1011, "魚貨名稱": "吳郭魚" }),
  raw({ "品種代碼": 1012, "魚貨名稱": "尼羅紅魚" })
];

async function codesOf(query) {
  const res = await getCodes(query);
  assert.equal(res.status, 200, query);
  return res.body.data.candidates.map(function (row) { return row.species_code; });
}

async function notFound(query) {
  const res = await getCodes(query);
  assert.equal(res.status, 404, query);
  assert.equal(res.body.code, "SPECIES_NOT_FOUND", query);
}

async function isolated(rows) {
  await resetCatalog();
  await seedCatalog(rows);
}

test.before(start);
test.after(stop);
test.beforeEach(async function () {
  await resetCatalog();
  await seedCatalog(ROWS);
});

test("「、」列舉的各段都能查到同一個代碼", async function () {
  assert.deepEqual(await codesOf("龍尖"), [2191]);
  assert.deepEqual(await codesOf("青嘴"), [2191]);

  const candidate = (await getCodes("青嘴")).body.data.candidates[0];
  assert.equal(candidate.official_name, "龍尖、青嘴");
  assert.ok(candidate.aliases.indexOf("龍尖") !== -1);
  assert.ok(candidate.aliases.indexOf("青嘴") !== -1);
});

test("常見別名與候選 aliases 都會對到官方代碼", async function () {
  assert.deepEqual(await codesOf("青嘴仔"), [2191]);
  assert.deepEqual(await codesOf("龍占"), [2191]);
  assert.deepEqual(await codesOf("尖嘴仔"), [2191]);
  assert.deepEqual(await codesOf("青嘴龍占"), [2191]);

  const all = await getCodes();
  const candidate = all.body.data.candidates.find(function (row) {
    return row.species_code === 2191;
  });
  assert.ok(candidate.aliases.indexOf("青嘴仔") !== -1);
});

test("括號別名與前置品質標記", async function () {
  assert.deepEqual(await codesOf("紅杉"), [1181]);
  assert.deepEqual(await codesOf("黃臘鰺"), [1181]);
  assert.deepEqual(await codesOf("魴仔"), [2351]);
  assert.deepEqual(await codesOf("白帶魚"), [2341]);
  await notFound("日本");
});

test("後置括號品質標記只留基底名稱", async function () {
  assert.deepEqual(await codesOf("烏母"), [1601, 2601]);
  assert.deepEqual(await codesOf("文蛤"), [5021, 5022]);
  assert.deepEqual(await codesOf("血蚶"), [5042]);
});

test("斜線替代名與部位接續", async function () {
  assert.deepEqual(await codesOf("珍珠龍膽"), [1174]);
  assert.deepEqual(await codesOf("龍虎斑"), [1174]);
  assert.deepEqual(await codesOf("鮭魚頭"), [2782]);
  assert.deepEqual(await codesOf("鮭魚尾"), [2782]);
  assert.deepEqual(await codesOf("鮭魚"), [2781]);
  await notFound("頭");
  await notFound("尾");
});

test("尾端品質標記：4xxx／5xxx 的海與養會拆，2xxx 的海不拆", async function () {
  assert.deepEqual(await codesOf("草蝦"), [4011, 4012]);
  assert.deepEqual(await codesOf("牡蠣"), [5012]);
  assert.deepEqual(await codesOf("紅鰽"), [1164]);
  assert.deepEqual(await codesOf("赤海"), [2031]);
  await notFound("赤");
});

test("列舉共用段對到多個代碼時回傳候選，不自動選", async function () {
  assert.deepEqual(await codesOf("金錢仔"), [1086, 2086]);
  assert.deepEqual(await codesOf("三角仔"), [1086, 2086]);
  const first = (await getCodes("金錢仔")).body.data.candidates[0];
  assert.equal(first.official_name, "三角仔、金錢仔【養】");
  assert.deepEqual(first.aliases, ["三角仔", "金錢仔"]);
});

test("其他類別、部位與加工名稱不拆成通用名稱", async function () {
  assert.deepEqual(await codesOf("其他鯛類"), [1169, 2019]);
  await notFound("鯛類");

  assert.deepEqual(await codesOf("虱目魚"), [1041]);
  assert.deepEqual(await codesOf("虱目魚肚"), [1042]);
  assert.deepEqual(await codesOf("虱目魚頭"), [1043]);
  assert.deepEqual(await codesOf("剝皮魚"), [2570, 2571]);
  assert.deepEqual(await codesOf("剝皮魚去頭"), [2572]);
});

test("常見別名表的現行名稱也能查到", async function () {
  assert.deepEqual(await codesOf("嘉鱲"), [1161, 2011]);
  assert.deepEqual(await codesOf("加鱲"), [1161, 2011]);
  assert.deepEqual(await codesOf("竹筴魚"), [2074]);
  assert.deepEqual(await codesOf("巴闌"), [2074]);
  assert.deepEqual(await codesOf("吳郭魚"), [1011]);
  assert.deepEqual(await codesOf("尼羅紅魚"), [1012]);
});

test("「其他」開頭的名稱不拆段，完整名稱仍可查", async function () {
  await isolated([raw({ "品種代碼": 1169, "魚貨名稱": "其他魚類/下雜魚" })]);

  assert.deepEqual(await codesOf("其他魚類/下雜魚"), [1169]);
  await notFound("其他魚類");
  await notFound("下雜魚");
});

test("「養殖」前綴展開成基底名稱，原字串仍可查", async function () {
  await isolated([raw({ "品種代碼": 4015, "魚貨名稱": "養殖白蝦" })]);

  assert.deepEqual(await codesOf("白蝦"), [4015]);
  assert.deepEqual(await codesOf("養殖白蝦"), [4015]);
});

test("括號裡的品質標記不單獨成為查詢名稱", async function () {
  await isolated([
    raw({ "品種代碼": 2203, "魚貨名稱": "石斑魚(野生)" }),
    raw({ "品種代碼": 1022, "魚貨名稱": "（進口）鮭魚" }),
    raw({ "品種代碼": 4014, "魚貨名稱": "白蝦(冷凍)" }),
    raw({ "品種代碼": 1044, "魚貨名稱": "虱目魚(加工)" })
  ]);

  assert.deepEqual(await codesOf("石斑魚"), [2203]);
  assert.deepEqual(await codesOf("鮭魚"), [1022]);
  assert.deepEqual(await codesOf("白蝦"), [4014]);
  assert.deepEqual(await codesOf("虱目魚"), [1044]);
  await notFound("野生");
  await notFound("進口");
  await notFound("冷凍");
  await notFound("加工");
});

test("不做部分字串比對", async function () {
  await notFound("青");
  await notFound("魚");
  await notFound("嘴");
});
