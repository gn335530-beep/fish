/* 以 seed 示範帳號登入；登入頁流程也是要驗證的使用者行為。 */

const { expect } = require("@playwright/test");

const DEMO = Object.freeze({
  userId: 4,
  phone: "0900000000",
  password: "000000",
  displayName: "釣客"
});

async function loginAs(page, account) {
  const user = account || DEMO;
  await page.goto("/pages/login.html");
  await page.locator("#li-phone").fill(user.phone);
  await page.locator("#li-pass").fill(user.password);
  await page.locator("#li-submit").click();
  await expect(page.locator("#auth-modal")).toHaveClass(/show/);
  await page.locator("#auth-go").click();
  await expect(page).toHaveURL(/\/pages\/profile\.html\?id=\d+$/);
  await expect(page.locator(".nav-user__name")).toHaveText(user.displayName);
}

function loginAsDemo(page) {
  return loginAs(page, DEMO);
}

module.exports = {
  DEMO: DEMO,
  loginAs: loginAs,
  loginAsDemo: loginAsDemo
};
