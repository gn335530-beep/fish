/* 首頁 smoke：兩個 viewport 都沒有水平溢出，助手面板可開關且幾何固定。 */

const { test, expect } = require("@playwright/test");
const { VISUAL_BASELINE } = require("../config");
const { expectNoHorizontalOverflow, waitForFonts } = require("../helpers/layout");
const { preparePage } = require("../helpers/prepare-page");

test.beforeEach(async function ({ page }) {
  await preparePage(page);
});

test("首頁沒有水平溢出，助手面板可開啟與關閉", async function ({ page }) {
  await page.goto("/pages/index.html");
  await expect(page.locator("#ha-panel")).toBeVisible();
  await expect(page.locator("#today-catch")).toHaveCount(0);
  await waitForFonts(page);
  await expectNoHorizontalOverflow(page);

  const toggle = page.locator("#fm-toggle");
  const panel = page.locator("#fm-panel");
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#fm-body")).toContainText("登入後就能用對話上架漁獲");

  const box = await panel.boundingBox();
  const viewport = page.viewportSize();
  const mobile = viewport.width <= 760;
  const expectedWidth = mobile
    ? viewport.width
    : Math.min(400, Math.max(320, (viewport.width - 64) / 3));
  const expectedHeight = mobile
    ? viewport.height
    : Math.min(520, viewport.height - 120);
  expect(box.width).toBeCloseTo(expectedWidth, 0);
  expect(box.height).toBeCloseTo(expectedHeight, 0);

  if (VISUAL_BASELINE) {
    await expect(panel).toHaveScreenshot("assistant-panel-open.png");
  }

  await page.locator('#fm-panel [data-action="close"]').click();
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expectNoHorizontalOverflow(page);
});
