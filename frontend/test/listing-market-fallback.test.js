/* 上架行情卡 fallback：草稿只有代碼、沒有魚名時回退官方名稱。 */

import test from "node:test";
import assert from "node:assert/strict";
import { resetFixture } from "./listing-market-fixtures.js";

const { quoteForDraft } = await import("../assets/js/demo/ai/listing-market.js");

test.beforeEach(resetFixture);

test("草稿沒有魚名時，行情卡回退官方名稱", async function () {
  const result = await quoteForDraft(
    { species_code: 2166, fish_species: "" },
    { city: "高雄市" }
  );

  assert.ok(result.card, "應有行情卡");
  assert.equal(result.card.species_name, "花枝");
  assert.equal(result.card.official_name, "花枝");
});
