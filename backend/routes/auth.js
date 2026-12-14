/* 會員：註冊、登入、目前會員、個人檔案。 */

const express = require("express");
const { all, insert, patch, nextNumericId, findById, transaction } = require("../lib/store");
const { publicUser, issueToken, requireUser } = require("../lib/auth");
const { asyncHandler } = require("../lib/async-handler");
const { normalizeRegion } = require("../lib/regions");
const { ok, created, fail } = require("../lib/http");

const router = express.Router();

function newUser(id, data, city) {
  return {
    id: id,
    username: String(data.username),
    password: String(data.password),
    display_name: String(data.display_name),
    avatar_url: "",
    city: city,
    district: "",
    address_line: "",
    bank_code: "",
    bank_account: "",
    bank_account_name: ""
  };
}

router.post("/api/auth/register", asyncHandler(async function (req, res) {
  const body = req.body || {};
  if (!body.username || !body.password || !body.display_name) {
    fail(res, 400, "MISSING_FIELDS", "電話、密碼和暱稱為必填欄位");
    return;
  }
  const rawCity = String(body.city || "").trim();
  if (!rawCity) {
    fail(res, 400, "MISSING_REGION", "請選擇縣市");
    return;
  }
  const city = normalizeRegion(rawCity);
  if (!city) {
    fail(res, 400, "INVALID_REGION", "請選擇有效的縣市");
    return;
  }

  let user = null;
  try {
    user = await transaction(async function (tx) {
      const id = await tx.nextNumericId("users");
      const duplicate = (await tx.all("users")).some(function (row) {
        return row.username === body.username;
      });
      if (duplicate) return null;
      return tx.insert("users", newUser(id, body, city));
    });
  } catch (error) {
    if (error && error.code === "23505") {
      fail(res, 409, "DUPLICATE_PHONE", "此電話號碼已註冊");
      return;
    }
    throw error;
  }
  if (!user) {
    fail(res, 409, "DUPLICATE_PHONE", "此電話號碼已註冊");
    return;
  }
  created(res, { token: issueToken(user), user: publicUser(user) }, "註冊成功");
}));

const signIn = asyncHandler(async function (req, res) {
  const body = req.body || {};
  const users = await all("users");
  const user = users.find(function (row) {
    return row.username === body.username && row.password === body.password;
  });
  if (!user) {
    fail(res, 401, "INVALID_CREDENTIALS", "電話號碼或密碼錯誤");
    return;
  }
  ok(res, { token: issueToken(user), user: publicUser(user) }, "登入成功");
});

router.post("/api/auth/login", signIn);
router.post("/api/auth/signin", signIn);

router.get("/api/auth/me", requireUser, function (req, res) {
  ok(res, publicUser(req.user), "取得會員資料成功");
});

const PROFILE_TEXT_FIELDS = ["city", "district", "address_line", "bank_code", "bank_account", "bank_account_name"];
const PROFILE_LIMITS = { city: 20, district: 20, address_line: 100, bank_code: 10, bank_account: 30, bank_account_name: 30 };
const PHONE_RE = /^09\d{8}$/;
const AVATAR_RE = /^\/uploads\/[A-Za-z0-9._-]+$/;

/* 電話是登入帳號；修改後 token 仍綁 user id，下一次登入才用新號碼。 */
async function validPhone(body, user, res) {
  if (body.phone === undefined) return true;
  const value = String(body.phone).trim();
  if (!PHONE_RE.test(value)) {
    fail(res, 400, "INVALID_PHONE", "電話需為 09 開頭共 10 碼");
    return false;
  }
  const duplicate = (await all("users")).some(function (row) {
    return row.username === value && String(row.id) !== String(user.id);
  });
  if (duplicate) {
    fail(res, 409, "PHONE_TAKEN", "此電話號碼已被使用");
    return false;
  }
  body.phone = value;
  return true;
}

function validAvatar(body, res) {
  if (body.avatar_url === undefined) return true;
  const value = String(body.avatar_url).trim();
  if (value && !AVATAR_RE.test(value)) {
    fail(res, 400, "INVALID_AVATAR", "頭像網址必須是 /uploads/ 開頭");
    return false;
  }
  body.avatar_url = value;
  return true;
}

router.put("/api/users/profile", requireUser, asyncHandler(async function (req, res) {
  const body = req.body || {};
  const changes = {};

  const nickname = body.display_name || body.nickname;
  if (typeof nickname === "string" && nickname.trim()) {
    const value = nickname.trim();
    if (value.length < 2 || value.length > 20) {
      fail(res, 400, "INVALID_NICKNAME", "暱稱需為 2 到 20 字");
      return;
    }
    changes.display_name = value;
  }

  if (!(await validPhone(body, req.user, res)) || !validAvatar(body, res)) return;
  if (body.phone !== undefined) changes.username = body.phone;
  if (body.avatar_url !== undefined) changes.avatar_url = body.avatar_url;

  for (const field of PROFILE_TEXT_FIELDS) {
    if (body[field] === undefined) continue;
    const value = String(body[field]).trim();
    if (value.length > PROFILE_LIMITS[field]) {
      fail(res, 400, "FIELD_TOO_LONG", field + " 長度超過上限");
      return;
    }
    if (field === "city") {
      const normalized = value ? normalizeRegion(value) : "";
      if (!normalized) {
        fail(res, 400, "INVALID_REGION", value ? "請選擇有效的縣市" : "請選擇縣市");
        return;
      }
      changes.city = normalized;
      continue;
    }
    changes[field] = value;
  }

  if (Object.keys(changes).length === 0) {
    fail(res, 400, "NO_CHANGES", "沒有可更新的欄位");
    return;
  }

  let updated;
  try {
    updated = (await patch("users", req.user.id, changes)) || (await findById("users", req.user.id));
  } catch (error) {
    if (error && error.code === "23505" && changes.username) {
      fail(res, 409, "PHONE_TAKEN", "此電話號碼已被使用");
      return;
    }
    throw error;
  }
  ok(res, publicUser(updated), "個人檔案已更新");
}));

module.exports = router;
