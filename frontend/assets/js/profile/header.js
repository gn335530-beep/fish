/* 個人資訊頁標題列：頭像、名字與地區；自己的頁面提供上架與設定入口。 */

import { avatarHTML, escapeHtml } from "./settings-form.js";
import { mediaSrc } from "./media.js";

export function profileHeaderHTML(user, options) {
  const person = user || {};
  const settings = options || {};
  const name = person.display_name || "會員";
  const region = person.region
    ? '<span class="profile-meta__region">' + escapeHtml(person.region) + "</span>"
    : "";
  const action = settings.isSelf
    ? '<button class="btn btn--primary" type="button" data-start-listing>上架</button>' +
      '<a class="btn btn--ghost" href="settings.html">編輯個人資訊</a>'
    : "";

  return '<header class="profile-head">' +
    '<div class="profile-head__main">' +
    avatarHTML(name, mediaSrc(person.avatar_url), "profile-head__avatar") +
    "<div>" +
    '<h1 class="profile-head__name">' + escapeHtml(name) + "</h1>" +
    '<div class="profile-meta">' + region + "</div>" +
    "</div></div>" +
    '<div class="profile-actions">' + action + "</div>" +
    "</header>";
}
