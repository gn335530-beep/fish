/* 公開個人資訊：只輸出公開欄位白名單。 */

const express = require("express");
const { findById } = require("../lib/store");
const { asyncHandler } = require("../lib/async-handler");
const { ok, fail } = require("../lib/http");

const router = express.Router();

router.get("/api/users/:id", asyncHandler(async function (req, res) {
  const user = await findById("users", req.params.id);
  if (!user) {
    fail(res, 404, "USER_NOT_FOUND", "找不到這個使用者");
    return;
  }

  ok(res, {
    id: user.id,
    display_name: user.display_name,
    avatar_url: user.avatar_url || "",
    region: user.city || ""
  }, "取得個人資訊成功");
}));

module.exports = router;
