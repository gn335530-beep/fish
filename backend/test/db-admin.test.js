/* 測試庫名稱消毒與 URL 建構：名稱含白名單外字元時不得原樣進入 DDL。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const dbAdmin = require("../lib/db-admin");

test("資料庫名稱轉小寫並只保留白名單字元", function () {
  assert.equal(dbAdmin.sanitizeDatabaseName("FishMatch_E2E"), "fishmatch_e2e");
  assert.equal(
    dbAdmin.sanitizeDatabaseName('fish"; DROP TABLE x; --'),
    "fishdroptablex"
  );
});

test("資料庫名稱消毒後為空時拒絕", function () {
  assert.throws(function () { return dbAdmin.sanitizeDatabaseName('"; --'); });
  assert.throws(function () { return dbAdmin.sanitizeDatabaseName(""); });
});

test("admin 與目標資料庫 URL 依 base URL 建構", function () {
  const base = "postgres://user:pass@localhost:5432/fishmatch";
  assert.equal(dbAdmin.adminUrl(base), "postgres://user:pass@localhost:5432/postgres");
  assert.equal(
    dbAdmin.urlForDatabase("Fish_E2E", base),
    "postgres://user:pass@localhost:5432/fish_e2e"
  );
});
