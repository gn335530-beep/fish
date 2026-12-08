/* 已移除的交易與評價端點一律回 404。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens } = require("./client");

const REMOVED = [
  ["POST", "/api/deals/initiate-channel"],
  ["POST", "/api/deals/initiate-room"],
  ["GET", "/api/deals"],
  ["GET", "/api/deals/deal_1"],
  ["POST", "/api/deals/items"],
  ["POST", "/api/deals/items/batch"],
  ["PATCH", "/api/deals/items/itm_1"],
  ["DELETE", "/api/deals/items/itm_1"],
  ["DELETE", "/api/deals/items"],
  ["POST", "/api/deals/propose"],
  ["POST", "/api/deals/respond"],
  ["POST", "/api/deals/cancel"],
  ["POST", "/api/deals/reinitiate"],
  ["POST", "/api/reviews/submit"],
  ["GET", "/api/reviews"]
];

test.before(start);
test.after(stop);

test("交易與評價端點全部回 404", async function () {
  for (const entry of REMOVED) {
    const result = await call(entry[0], entry[1], { token: tokens.buyer });
    assert.equal(result.status, 404, entry.join(" "));
    assert.equal(result.body.code, "NOT_FOUND", entry.join(" "));
  }
});
