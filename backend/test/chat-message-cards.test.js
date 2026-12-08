/* 訊息卡片白名單：只接受現行四種卡片，已移除與未知型別回 400。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens } = require("./client");

const ALLOWED = [
  { type: "draft", draft: { fish_species: "花枝" } },
  { type: "market_quote", species_name: "花枝", price_per_taijin: 200 },
  { type: "draft_cancel" },
  { type: "sources", sources: [] }
];

const REJECTED = [
  "product", "deal", "deal_cancelled", "review", "legal_consent", "future_card"
];

async function newRoom() {
  const result = await call("POST", "/api/conversations/assistant", { token: tokens.buyer });
  return result.body.data.id;
}

function send(conversationId, fields) {
  return call("POST", "/api/chat/message", {
    token: tokens.buyer,
    body: Object.assign({ conversation_id: conversationId }, fields)
  });
}

test.before(start);
test.after(stop);

test("現行四種卡片都能寫入", async function () {
  const room = await newRoom();
  for (const card of ALLOWED) {
    const result = await send(room, { card: card });
    assert.equal(result.status, 201, card.type);
    assert.equal(result.body.data.type, "card", card.type);
    assert.equal(result.body.data.card.type, card.type, card.type);
  }
});

test("已移除與未知卡片型別回 400 CARD_TYPE_NOT_ALLOWED", async function () {
  const room = await newRoom();
  for (const type of REJECTED) {
    const result = await send(room, { card: { type: type } });
    assert.equal(result.status, 400, type);
    assert.equal(result.body.code, "CARD_TYPE_NOT_ALLOWED", type);
  }
});

test("card 必須是物件且帶 type", async function () {
  const room = await newRoom();
  const invalid = ["draft", [], {}, { type: "" }, 42];
  for (const card of invalid) {
    const result = await send(room, { card: card });
    assert.equal(result.status, 400, JSON.stringify(card));
    assert.equal(result.body.code, "CARD_TYPE_NOT_ALLOWED", JSON.stringify(card));
  }
});

test("純文字、圖片與 AI 訊息不受卡片白名單影響", async function () {
  const room = await newRoom();

  const text = await send(room, { text: "我要賣魚" });
  assert.equal(text.status, 201);
  assert.equal(text.body.data.type, "text");

  const image = await send(room, { image_url: "/uploads/a.jpg" });
  assert.equal(image.status, 201);
  assert.equal(image.body.data.type, "image");

  const ai = await send(room, {
    sender_type: "ai",
    text: "請確認草稿",
    card: { type: "draft_cancel" }
  });
  assert.equal(ai.status, 201);
  assert.equal(ai.body.data.type, "card");
  assert.equal(ai.body.data.card.type, "draft_cancel");
});
