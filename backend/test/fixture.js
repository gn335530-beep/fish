/* 測試用資料庫：每個測試檔一份暫存 db.json，避免動到開發資料。 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function user(id, username, displayName) {
  return {
    id: id,
    username: username,
    password: "pw" + id,
    display_name: displayName,
    city: "新北市",
    district: "",
    address_line: "",
    bank_code: "",
    bank_account: "",
    bank_account_name: ""
  };
}

function product(id, sellerId, name, quantity, price) {
  return {
    id: id,
    seller_id: sellerId,
    title: name + "（" + quantity + "尾 / 活體）",
    fish_species: name,
    species_code: null,
    weight_kg: 2,
    quantity: quantity,
    condition: "活體",
    photo_url: "/uploads/" + id + ".jpg",
    price: price,
    region: "新北市",
    location: "新北市瑞芳區",
    catch_time: "2026-10-25T05:00:00+08:00",
    created_at: "2026-10-25T05:00:00.000Z"
  };
}

function createDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fishmatch-"));
  const file = path.join(dir, "db.json");
  const data = {
    users: [
      user(1, "0911111111", "使用者甲"),
      user(2, "0922222222", "使用者乙"),
      user(3, "0933333333", "使用者丙"),
      user(4, "0944444444", "使用者丁")
    ],
    products: [
      product("prd_a", 1, "石斑", 2, 2800),
      product("prd_b", 1, "黑鯛", 2, 3060),
      product("prd_c", 4, "花枝", 1, 500)
    ],
    conversations: [],
    messages: []
  };
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  return file;
}

module.exports = { createDb: createDb };
