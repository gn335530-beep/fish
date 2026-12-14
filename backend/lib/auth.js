/* 登入憑證與會員資料輸出。Token 只存在記憶體，重啟後需重新登入。 */

const crypto = require("node:crypto");
const { fail } = require("./http");

const tokens = new Map();

function publicUser(user) {
  if (!user) return null;
  const safe = Object.assign({}, user);
  delete safe.password;
  delete safe.bank_code;
  delete safe.bank_account;
  delete safe.bank_account_name;
  delete safe.role;
  delete safe.completed_orders;
  delete safe.seller_terms_accepted_at;
  delete safe.is_verified;
  delete safe.rating_score;
  delete safe.review_count;
  delete safe.completed_deals;
  delete safe.no_show_count;
  delete safe.is_blacklisted;
  safe.display_address = [safe.city, safe.district, safe.address_line].filter(Boolean).join("");
  safe.region = safe.city || "";
  safe.avatar_url = safe.avatar_url || "";
  return safe;
}

function issueToken(user) {
  const token = crypto.randomUUID();
  tokens.set(token, user.id);
  return token;
}

function readToken(req) {
  const authorization = req.get("Authorization") || "";
  return authorization.indexOf("Bearer ") === 0 ? authorization.slice(7) : "";
}

async function currentUser(req) {
  const userId = tokens.get(readToken(req));
  if (!userId) return null;
  const { findById } = require("./store");
  return findById("users", userId);
}

async function requireUser(req, res, next) {
  try {
    const user = await currentUser(req);
    if (!user) {
      fail(res, 401, "UNAUTHORIZED", "請先登入或重新登入");
      return;
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

async function optionalUser(req) {
  return currentUser(req);
}

module.exports = {
  publicUser: publicUser,
  issueToken: issueToken,
  requireUser: requireUser,
  optionalUser: optionalUser
};
