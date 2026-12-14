/* 處理方式自由文字：提示詞只舉例，回答照原樣記錄，不再做同義詞對照。 */

import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = {
  HaisenAPI: {
    request: async function (path) {
      if (path.indexOf("/api/market/codes") === 0) {
        return {
          data: {
            query: null,
            candidates: [
              { species_code: 2201, official_name: "石斑魚", aliases: ["石斑"] }
            ]
          }
        };
      }
      throw new Error("unexpected path: " + path);
    }
  }
};

const { loadCatalog } = await import("../assets/js/demo/ai/species-catalog.js");
await loadCatalog();
const { extractSlots } = await import("../assets/js/demo/ai/slots.js");
const { beginEdit } = await import("../assets/js/demo/ai/editing.js");
const service = await import("../assets/js/demo/ai/service.js");

const USER = { };

function textOf(result) {
  return result.replies.map(function (reply) { return reply.text || ""; }).join("\n");
}

test("詢問處理方式時只舉例活體與放血冰鎮", async function () {
  const started = await service.handleText(null, "我要賣魚", USER);
  const asked = await service.handleText(started.context, "石斑 3公斤 2尾", USER);
  const text = textOf(asked);
  assert.match(text, /活體、放血冰鎮/);
  assert.doesNotMatch(text, /三去處理/);
  assert.doesNotMatch(text, /冷凍/);
});

test("使用者的回答照原樣記錄，不做活魚→活體對照", async function () {
  const started = await service.handleText(null, "我要賣魚", USER);
  const asked = await service.handleText(started.context, "石斑 3公斤 2尾", USER);
  const answered = await service.handleText(asked.context, "活魚", USER);
  assert.equal(answered.context.draft.condition, "活魚");
});

test("規則模式接受 10 字處理方式", async function () {
  const started = await service.handleText(null, "我要賣魚", USER);
  const asked = await service.handleText(started.context, "石斑 3公斤 2尾", USER);
  const answered = await service.handleText(asked.context, "處".repeat(10), USER);
  assert.equal(answered.context.draft.condition, "處".repeat(10));
});

test("規則模式超過 10 字處理方式被回問並顯示字數", async function () {
  const started = await service.handleText(null, "我要賣魚", USER);
  const asked = await service.handleText(started.context, "石斑 3公斤 2尾", USER);
  const answered = await service.handleText(asked.context, "處".repeat(11), USER);
  assert.equal(answered.context.draft.condition, "");
  assert.match(textOf(answered), /最多 10 字/);
});

test("冷凍、自行處理等自由文字都能進草稿", function () {
  assert.equal(extractSlots("冷凍。", "condition").condition, "冷凍");
  assert.equal(extractSlots("我自己處理", "condition").condition, "我自己處理");
  assert.equal(extractSlots("放血冰鎮", "condition").condition, "放血冰鎮");
});

test("處理方式作答時剝掉「我要／我想要／我想」意圖前綴", function () {
  assert.equal(extractSlots("我要放血冰鎮", "condition").condition, "放血冰鎮");
  assert.equal(extractSlots("我想要 活體", "condition").condition, "活體");
  assert.equal(extractSlots("我想 冷凍", "condition").condition, "冷凍");
});

test("處理方式作答時句尾的意圖語也被剝掉", function () {
  assert.equal(extractSlots("放血冰鎮 我要", "condition").condition, "放血冰鎮");
  assert.equal(extractSlots("活體 我想", "condition").condition, "活體");
});

test("規則對話回答處理方式時也剝除開頭與句尾意圖語", async function () {
  const started = await service.handleText(null, "我要賣魚", USER);
  const asked = await service.handleText(started.context, "石斑 3公斤 2尾", USER);
  const head = await service.handleText(asked.context, "我要放血冰鎮", USER);
  const tail = await service.handleText(asked.context, "放血冰鎮 我要", USER);
  assert.equal(head.context.draft.condition, "放血冰鎮");
  assert.equal(tail.context.draft.condition, "放血冰鎮");
});

test("自由句子殘留的「我要」不寫進處理方式", function () {
  const found = extractSlots("石斑 2尾 我要", null);
  assert.equal(found.fish_species, "石斑");
  assert.equal(found.condition, undefined);
});

test("魚種作答時「我要」不滲進魚名", function () {
  assert.equal(extractSlots("我要石斑", "fish_species").fish_species, "石斑");
});

test("未知魚種猜測不夾帶意圖前綴", function () {
  assert.equal(extractSlots("我要鱸鰻", "fish_species").fish_species, "鱸鰻");
});

test("一般句子仍可抽出處理方式與其他欄位", function () {
  const found = extractSlots("石斑 3公斤 2尾 冷凍", null);
  assert.equal(found.fish_species, "石斑");
  assert.equal(found.weight_kg, undefined);
  assert.equal(found.quantity, 2);
  assert.equal(found.condition, "冷凍");

  const live = extractSlots("石斑 3公斤 2尾 活魚", null);
  assert.equal(live.condition, "活魚");

  const killed = extractSlots("石斑 3公斤 2尾 已經殺好了", null);
  assert.equal(killed.condition, "殺好");
});

test("處理方式保留原句片段，不截成白名單第一個詞", function () {
  const found = extractSlots("3公斤 2尾 放血後冰鎮", null);
  assert.equal(found.condition, "放血後冰鎮");

  const full = extractSlots("我要賣石斑 3公斤 2尾 放血後冰鎮", null);
  assert.equal(full.condition, "放血後冰鎮");
});

test("未知說法保留原句，不丟棄也不改成白名單", function () {
  const found = extractSlots("石斑 3公斤 2尾 我自己處理", null);
  assert.equal(found.condition, "我自己處理");
});

test("常見處理說法仍可辨識", function () {
  assert.equal(extractSlots("石斑 3公斤 2尾 活體", null).condition, "活體");
  assert.equal(extractSlots("石斑 3公斤 2尾 放血冰鎮", null).condition, "放血冰鎮");
  assert.equal(extractSlots("石斑 3公斤 2尾 三去處理", null).condition, "三去處理");
});

test("處理方式在魚種前後都不會夾帶魚種名稱", function () {
  assert.equal(extractSlots("活體石斑 3公斤 2尾", null).condition, "活體");
  assert.equal(extractSlots("冰鎮石斑 3公斤 2尾", null).condition, "冰鎮");
});

test("處理方式不會夾帶後面的裸數字", function () {
  const found = extractSlots("石斑 3公斤 2尾 放血後冰鎮 500", "price");
  assert.equal(found.condition, "放血後冰鎮");
});

test("草稿卡完整顯示處理方式原句", async function () {
  const { renderCard } = await import("../assets/js/demo/views/cards.js");
  const html = renderCard({
    type: "draft",
    draft: {
      fish_species: "石斑", weight_kg: 3, quantity: 2,
      condition: "放血後冰鎮", price: 1000, price_per_taijin: null
    }
  });
  assert.match(html, /放血後冰鎮/);
});

test("修改草稿的處理方式提示也不再列固定選項", function () {
  const result = beginEdit({
    mode: "listing",
    draft: { fish_species: "石斑", condition: "活體" }
  }, "condition");
  assert.match(textOf(result), /例如：活體、放血冰鎮/);
  assert.doesNotMatch(textOf(result), /三去處理|冷凍/);
});
