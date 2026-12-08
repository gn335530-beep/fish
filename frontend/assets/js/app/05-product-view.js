/* 商品（products API）的顯示轉換與個人頁直式商品卡。 */

/* 格式化集中於 shared/format.js；這裡用延遲取值，classic 腳本不依賴載入順序。 */
function productEscape(value) { return window.HaisenFormat.escapeHtml(value); }
function productMoney(value) { return window.HaisenFormat.money(value); }

/* location 是完整地址，正常以 region 開頭；避免再串一次 region 造成重複縣市。 */
function placeOf(p) {
  var region = normalizeCityName(p.region).trim();
  var location = normalizeCityName(p.location).trim();
  if (!region || !location) return "地區未提供";
  if (location.indexOf(region) === 0) return location;
  return region + "　" + location;
}

/* 處理方式太長時縮小字級；超長時改用膠囊，避免文字擠出圓框。 */
function conditionClass(condition) {
  if (condition.length > 6) return " catch-card__condition--xlong";
  if (condition.length > 4) return " catch-card__condition--long";
  return "";
}

var PRODUCT_STATUS = {
  ACTIVE: { label: "上架中", className: "active" },
  DELISTED: { label: "已下架", className: "delisted" }
};

function productStatusBadge(p) {
  var status = PRODUCT_STATUS[p.status] || { label: p.status || "未知狀態", className: "unknown" };
  return '<span class="listing__badge listing__badge--' + status.className + '">' +
    productEscape(status.label) + '</span>';
}

function profileAction(action, p, label) {
  return '<button class="listing__btn listing__btn--' + action + '" type="button" data-profile-action="' +
    action + '" data-product-id="' + productEscape(p.id) + '">' + label + '</button>';
}

function manageControls(p) {
  var buttons = [];
  if (p.status === "DELISTED") {
    buttons.push(profileAction("relist", p, "重新上架"));
    buttons.push(profileAction("delete", p, "刪除"));
  } else {
    buttons.push(profileAction("delist", p, "下架"));
  }
  return '<div class="catch-card__acts catch-card__acts--profile">' + productStatusBadge(p) +
    '<div class="listing__acts">' + buttons.join("") + '</div></div>';
}

/* 個人頁商品卡：公開頁純展示；自己的頁面顯示狀態徽章，管理模式才出現動作。 */
function productCardHTML(p, options) {
  var opts = options || {};
  var photo = window.HaisenAPI.photoUrl(p.photo_url);
  var species = p.fish_species || "商品資訊未提供";
  var condition = p.condition || "未提供";
  var media = photo
    ? '<img class="catch-card__backdrop" src="' + productEscape(photo) + '" alt="" aria-hidden="true">' +
      '<img class="catch-card__photo" src="' + productEscape(photo) + '" alt="' + productEscape(species) + '">'
    : '<div class="media-empty">沒有照片</div>';
  var actions = opts.manage
    ? manageControls(p)
    : (opts.own ? '<div class="catch-card__acts catch-card__acts--profile">' + productStatusBadge(p) + '</div>' : "");

  return '<article class="card catch-card">' +
    '<div class="card__media">' + media + '</div>' +
    '<div class="card__body">' +
    '<div class="catch-card__head">' +
    '<h3 class="card__title">' + productEscape(species) + '</h3>' +
    '<span class="catch-card__condition' + conditionClass(condition) + '"><small>處理方式</small><b>' +
    productEscape(condition) + '</b></span>' +
    '</div>' +
    '<p class="catch-card__qty">共 ' + Number(p.quantity || 0) + ' 尾</p>' +
    '<div class="catch-card__prices">' +
    (p.price_per_taijin != null
      ? '<p>每台斤售價：' + productMoney(p.price_per_taijin) + '</p>'
      : '') +
    '<p>整批售價：' + productMoney(p.price) + '</p>' +
    '</div>' +
    '<p class="catch-card__place">' + productEscape(placeOf(p)) + '</p>' +
    actions +
    '</div></article>';
}
