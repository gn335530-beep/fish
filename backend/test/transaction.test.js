/* 交易邊界：commit／rollback、商品與訊息寫入失敗回滾，以及併發流水號不重複。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, call, tokens, databasePool } = require("./client");
const store = require("../lib/store");

test.before(start);
test.after(stop);

function productFields(overrides) {
  return Object.assign({
    fish_species: "石斑",
    quantity: 1,
    condition: "活體",
    photo_url: "/uploads/tx.jpg",
    price: 1000,
    region: "高雄市"
  }, overrides || {});
}

test("transaction 成功時提交", async function () {
  await store.setAll("products", []);
  const result = await store.transaction(async function (tx) {
    await tx.insert("products", {
      id: "prd_tx_commit",
      seller_id: 1,
      title: "石斑（1尾 / 活體）",
      fish_species: "石斑",
      quantity: 1,
      price: 1000,
      created_at: new Date().toISOString(),
      listed_at: new Date().toISOString(),
      delisted_at: null
    });
    return "committed";
  });
  assert.equal(result, "committed");
  assert.ok(await store.findById("products", "prd_tx_commit"));
});

test("transaction 丟錯時全部回滾", async function () {
  await store.setAll("products", []);
  await assert.rejects(
    store.transaction(async function (tx) {
      await tx.insert("products", {
        id: "prd_tx_rollback",
        seller_id: 1,
        title: "石斑（1尾 / 活體）",
        fish_species: "石斑",
        quantity: 1,
        price: 1000
      });
      throw new Error("boom");
    }),
    /boom/
  );
  assert.equal(await store.findById("products", "prd_tx_rollback"), null);
});

test("商品建立中途失敗會回滾商品與流水號", async function () {
  await store.setAll("products", []);
  await store.setAll("counters", []);
  const pool = databasePool();
  await pool.query(
    "CREATE OR REPLACE FUNCTION test_fail_product_insert() RETURNS trigger AS $$ " +
    "BEGIN IF NEW.doc->>'fish_species' = '__inject_fail__' THEN " +
    "RAISE EXCEPTION 'injected product failure'; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql"
  );
  await pool.query("DROP TRIGGER IF EXISTS test_fail_product_insert ON products");
  await pool.query(
    "CREATE TRIGGER test_fail_product_insert BEFORE INSERT ON products " +
    "FOR EACH ROW EXECUTE FUNCTION test_fail_product_insert()"
  );
  let failed;
  try {
    failed = await call("POST", "/api/products/create", {
      token: tokens.seller,
      body: productFields({ fish_species: "__inject_fail__", client_request_id: "tx_fail_product" })
    });
  } finally {
    await pool.query("DROP TRIGGER IF EXISTS test_fail_product_insert ON products");
    await pool.query("DROP FUNCTION IF EXISTS test_fail_product_insert()");
  }

  assert.equal(failed.status, 500);
  assert.equal(failed.body.code, "INTERNAL_ERROR");
  assert.equal((await store.all("products")).length, 0);
  assert.equal((await store.all("counters")).length, 0);

  const retried = await call("POST", "/api/products/create", {
    token: tokens.seller,
    body: productFields({ client_request_id: "tx_fail_product" })
  });
  assert.equal(retried.status, 201);
});

test("訊息寫入中途失敗會回滾訊息與房間更新", async function () {
  const room = (await call("POST", "/api/conversations/assistant", { token: tokens.buyer })).body.data;
  const beforeRoom = await store.findById("conversations", room.id);
  const beforeCount = (await store.all("messages")).length;
  const pool = databasePool();
  await pool.query(
    "CREATE OR REPLACE FUNCTION test_fail_message_insert() RETURNS trigger AS $$ " +
    "BEGIN IF NEW.doc->>'text' = '__inject_fail__' THEN " +
    "RAISE EXCEPTION 'injected message failure'; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql"
  );
  await pool.query("DROP TRIGGER IF EXISTS test_fail_message_insert ON messages");
  await pool.query(
    "CREATE TRIGGER test_fail_message_insert BEFORE INSERT ON messages " +
    "FOR EACH ROW EXECUTE FUNCTION test_fail_message_insert()"
  );
  let failed;
  try {
    failed = await call("POST", "/api/chat/message", {
      token: tokens.buyer,
      body: { conversation_id: room.id, text: "__inject_fail__" }
    });
  } finally {
    await pool.query("DROP TRIGGER IF EXISTS test_fail_message_insert ON messages");
    await pool.query("DROP FUNCTION IF EXISTS test_fail_message_insert()");
  }

  assert.equal(failed.status, 500);
  assert.equal(failed.body.code, "INTERNAL_ERROR");
  assert.equal((await store.all("messages")).length, beforeCount);
  const afterRoom = await store.findById("conversations", room.id);
  assert.equal(afterRoom.last_message_at, beforeRoom.last_message_at);
  assert.deepEqual(afterRoom.read_at, beforeRoom.read_at);

  const sent = await call("POST", "/api/chat/message", {
    token: tokens.buyer,
    body: { conversation_id: room.id, text: "正常訊息" }
  });
  assert.equal(sent.status, 201);
});

test("併發建立商品不產生重複 ID", async function () {
  const results = await Promise.all([1, 2, 3, 4, 5, 6].map(function () {
    return call("POST", "/api/products/create", {
      token: tokens.seller,
      body: productFields()
    });
  }));
  for (const result of results) assert.equal(result.status, 201, JSON.stringify(result.body));
  const ids = results.map(function (result) { return result.body.data.id; });
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^prd_\d{8}_\d{3}$/);
});

test("併發送出訊息不產生重複訊息 ID 或序號", async function () {
  const room = (await call("POST", "/api/conversations/assistant", { token: tokens.buyer })).body.data;
  const results = await Promise.all([1, 2, 3, 4].map(function (index) {
    return call("POST", "/api/chat/message", {
      token: tokens.buyer,
      body: { conversation_id: room.id, text: "併發訊息 " + index }
    });
  }));
  for (const result of results) assert.equal(result.status, 201, JSON.stringify(result.body));
  const ids = results.map(function (result) { return result.body.data.id; });
  const seqs = results.map(function (result) { return result.body.data.seq; });
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(seqs).size, seqs.length);
});
