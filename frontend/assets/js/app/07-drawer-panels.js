/* 個人抽屜的內容：只保留上架紀錄；個人資料改由設定頁維護。 */

function profileHTML(){
  return `
  <button class="drawer__entry" type="button" id="dr-listings" data-open-listings>
    <b>上架紀錄</b><span>上架中與已下架的商品 →</span>
  </button>`;
}

function bindDrawerBody(){
  const listings = document.getElementById("dr-listings");
  if(listings) listings.addEventListener("click", openListings);
  bindListingHistory();
}

function initUserMenu(){
  ensureDrawer();
  refreshNavAvatar();
}
