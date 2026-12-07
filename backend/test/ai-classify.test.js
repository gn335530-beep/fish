/* 第一輪工具分類：平台意圖不強制、在地天氣用條件工具、商品查平台。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { forceToolFor } = require("../lib/ai/classify");

const web = { webEnabled: true };
const noWeb = { webEnabled: false };

test("台灣天氣與海況強制在地條件工具；國外地點與時效性問題上網", function () {
  assert.equal(forceToolFor("今天台南天氣如何？", web), "get_local_conditions");
  assert.equal(forceToolFor("現在氣溫幾度", web), "get_local_conditions");
  assert.equal(forceToolFor("高雄今天海況如何？", web), "get_local_conditions");
  assert.equal(forceToolFor("今天適合釣魚嗎？", web), "get_local_conditions");
  assert.equal(forceToolFor("東北部海面浪況如何？", web), "get_local_conditions");
  assert.equal(forceToolFor("今天海上情況如何？", web), "get_local_conditions");
  assert.equal(forceToolFor("海象如何？", web), "get_local_conditions");
  assert.equal(forceToolFor("浪大嗎？", web), "get_local_conditions");
  assert.equal(forceToolFor("浪高嗎？", web), "get_local_conditions");
  assert.equal(forceToolFor("浪小嗎？", web), "get_local_conditions");
  assert.equal(forceToolFor("最新漁業新聞", web), "web_search");
  assert.equal(forceToolFor("東京天氣如何？", web), "web_search");
  assert.equal(forceToolFor("溫哥華天氣如何？", web), "web_search");
  assert.equal(forceToolFor("東京和高雄的天氣如何？", web), "web_search");
  assert.equal(forceToolFor("東京和高雄的天氣如何？", noWeb), null);
  assert.equal(forceToolFor("今天台南天氣如何？", noWeb), "get_local_conditions");
});

test("商品推薦與找魚問題強制 search_products", function () {
  assert.equal(forceToolFor("有什麼適合乾煎、500 元以內的白肉魚？", web), "search_products");
  assert.equal(forceToolFor("我想找石斑", web), "search_products");
  assert.equal(forceToolFor("附近有什麼魚", web), "search_products");
  assert.equal(forceToolFor("推薦一下今天的魚", web), "search_products");
});

test("平台意圖與一般知識不強制工具", function () {
  assert.equal(forceToolFor("我要賣花枝", web), null);
  assert.equal(forceToolFor("今天花枝行情", web), null);
  assert.equal(forceToolFor("花枝多少錢", web), null);
  assert.equal(forceToolFor("吳郭魚口感如何？", web), null);
  assert.equal(forceToolFor("吳郭魚怎麼煎？", web), null);
});

test("時效性字眼不再強制網路搜尋，交給模型判斷", function () {
  assert.equal(forceToolFor("今天發生什麼事", web), null);
  assert.equal(forceToolFor("現在發生什麼事", noWeb), null);
});

test("單獨的浪或海面不當成海況", function () {
  assert.equal(forceToolFor("這樣很浪費", web), null);
  assert.notEqual(forceToolFor("海面活動有什麼", web), "get_local_conditions");
});
