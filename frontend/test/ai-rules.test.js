/* 規則意圖：問法不誤判成賣魚，明確的平台用語仍正確。 */

import test from "node:test";
import assert from "node:assert/strict";
import { detectIntent, isCancelListing } from "../assets/js/demo/ai/rules.js";
import { INTENT } from "../assets/js/demo/ai/intents.js";

test("怎麼賣與怎麼買是問法，不會啟動上架", function () {
  assert.equal(detectIntent("這怎麼賣"), INTENT.UNKNOWN);
  assert.equal(detectIntent("這個怎麼買"), INTENT.UNKNOWN);
});

test("明確賣魚、行情與取消仍對應正確意圖", function () {
  assert.equal(detectIntent("我要賣花枝"), INTENT.SELL);
  assert.equal(detectIntent("今天花枝行情如何"), INTENT.MARKET);
  assert.equal(detectIntent("算了"), INTENT.CANCEL);
  assert.equal(isCancelListing("取消上架"), true);
});
