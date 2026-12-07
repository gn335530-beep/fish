/* 評價資料只供舊資料讀取；評價端點與重算已移除。 */

const { all } = require("./store");
const { round1 } = require("./round");

function reviewsFor(userId) {
  return all("reviews").filter(function (review) {
    return String(review.target_user_id) === String(userId);
  });
}

/* 平均星等：公開列表與舊資料共用同一份換算。 */
function averageRating(rows) {
  const count = rows.length;
  if (!count) return { count: 0, score: 0 };
  const total = rows.reduce(function (sum, review) { return sum + Number(review.rating || 0); }, 0);
  return { count: count, score: round1(total / count) };
}

/* 角色別評分：作為釣客＝買家給的評價（reviewer_role buyer）；作為買家＝釣客給的評價。 */
function ratingBreakdown(userId) {
  const rows = reviewsFor(userId);
  return {
    overall: averageRating(rows),
    as_seller: averageRating(rows.filter(function (review) {
      return review.reviewer_role === "buyer";
    })),
    as_buyer: averageRating(rows.filter(function (review) {
      return review.reviewer_role === "seller";
    }))
  };
}

module.exports = {
  reviewsFor: reviewsFor,
  averageRating: averageRating,
  ratingBreakdown: ratingBreakdown
};
