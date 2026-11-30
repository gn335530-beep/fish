/* 首頁助手區：四個分頁、真實卡面、鍵盤操作、面板標題與視覺基準。 */

const { test, expect } = require("@playwright/test");
const { VISUAL_BASELINE } = require("../config");
const { loginAsBuyer } = require("../helpers/auth");
const { expectNoHorizontalOverflow, waitForFonts } = require("../helpers/layout");
const { preparePage } = require("../helpers/prepare-page");

test.beforeEach(async function ({ page }) {
  await preparePage(page);
});

test("首頁預設上架工具與草稿卡，切換分頁顯示真正的卡面", async function ({ page }) {
  await page.goto("/pages/index.html");

  await expect(page.locator("#ha-tab-listing")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ha-status")).toHaveText("上架工具");
  await expect(page.locator("#ha-panel")).toHaveAttribute("aria-labelledby", "ha-tab-listing");
  await expect(page.locator("#ha-body .fm-card--draft")).toBeVisible();
  await expect(page.locator("#ha-body")).toContainText("資料都齊了，請確認內容後按『確認上架』。");

  const panelBox = await page.locator("#ha-panel").boundingBox();
  const viewport = page.viewportSize();
  if (viewport.width > 1080) {
    expect(panelBox.width).toBeCloseTo(420, 0);
    expect(panelBox.height).toBeGreaterThanOrEqual(560);
  }
  const draftWidth = await page.locator("#ha-body .fm-card--draft").evaluate(function (node) {
    return node.getBoundingClientRect().width;
  });
  expect(draftWidth).toBeCloseTo(329, 0);
  await expect(page.locator("#ha-body .fm-card--draft button").first()).toHaveAttribute("tabindex", "-1");

  await page.locator("#ha-tab-find").click();
  await expect(page.locator("#ha-tab-find")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ha-tab-listing")).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#ha-status")).toHaveText("找魚");
  await expect(page.locator("#ha-panel")).toHaveAttribute("aria-labelledby", "ha-tab-find");
  await expect(page.locator("#ha-body .fm-card--product")).toBeVisible();
  await expect(page.locator("#ha-body")).toContainText("澎湖縣找到 1 個商品。");
  const productWidth = await page.locator("#ha-body .fm-card--product").evaluate(function (node) {
    return node.getBoundingClientRect().width;
  });
  expect(productWidth).toBeCloseTo(329, 0);

  await page.locator("#ha-tab-market").click();
  await expect(page.locator("#ha-tab-market")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ha-status")).toHaveText("問行情");
  await expect(page.locator("#ha-body .fm-card--market")).toBeVisible();
  const marketWidth = await page.locator("#ha-body .fm-card--market").evaluate(function (node) {
    return node.getBoundingClientRect().width;
  });
  expect(marketWidth).toBeCloseTo(295, 0);
  await expect(page.locator("#ha-body .fm-card--market input").first()).toHaveAttribute("tabindex", "-1");

  await page.locator("#ha-tab-weather").click();
  await expect(page.locator("#ha-tab-weather")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ha-status")).toHaveText("問天氣");
  await expect(page.locator("#ha-body")).toContainText("天氣：");
  await expect(page.locator("#ha-body")).toContainText("海況：");
  await expect(page.locator("#ha-body")).toContainText("潮汐：");
  await expect(page.locator("#ha-body")).toContainText("釣魚建議：");

  await expectNoHorizontalOverflow(page);
});

test("分頁支援方向鍵切換並同步面板副標", async function ({ page }) {
  await page.goto("/pages/index.html");

  await page.locator("#ha-tab-listing").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ha-tab-find")).toBeFocused();
  await expect(page.locator("#ha-tab-find")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ha-status")).toHaveText("找魚");

  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#ha-tab-market")).toBeFocused();
  await expect(page.locator("#ha-tab-market")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ha-status")).toHaveText("問行情");

  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ha-tab-weather")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ha-tab-listing")).toBeFocused();
  await expect(page.locator("#ha-tab-listing")).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#ha-tab-weather")).toBeFocused();
  await expect(page.locator("#ha-tab-weather")).toHaveAttribute("aria-selected", "true");
  await expectNoHorizontalOverflow(page);
});

test("浮動助手面板標題與 aria-label 都是 AI 上架小幫手", async function ({ page }) {
  await page.goto("/pages/index.html");
  await page.locator("#fm-toggle").click();
  await expect(page.locator("#fm-panel")).toBeVisible();
  await expect(page.locator("#fm-title")).toHaveText("AI 上架小幫手");
  await expect(page.locator("#fm-panel")).toHaveAttribute("aria-label", "AI 上架小幫手");
  await expectNoHorizontalOverflow(page);
});

test("未登入按 CTA 開啟真正的助手並顯示登入引導", async function ({ page }) {
  await page.goto("/pages/index.html");
  await page.locator("#ha-cta").click();
  await expect(page.locator("#fm-panel")).toBeVisible();
  await expect(page.locator("#fm-body")).toContainText("登入後就能用對話買魚、賣魚。");
});

test("登入後 CTA 從收件匣切回助手房並帶入目前範例問題", async function ({ page }) {
  await loginAsBuyer(page);
  await page.goto("/pages/index.html");
  await page.locator("#fm-toggle").click();
  await page.locator('#fm-panel [data-action="inbox"]').click();
  await expect(page.locator("#fm-body")).toContainText("收件匣");
  await page.locator('#fm-panel [data-action="close"]').click();

  await page.locator("#ha-cta").click();
  await expect(page.locator("#fm-panel")).toBeVisible();
  await expect(page.locator("#fm-title")).toHaveText("AI 上架小幫手");
  await expect(page.locator("#fm-form")).toBeVisible();
  await expect(page.locator("#fm-input")).toHaveValue("我要賣魚，紅魽 3 尾，放血冰鎮，整批 9000");

  await page.locator('#fm-panel [data-action="close"]').click();
  await page.locator("#ha-tab-find").click();
  await expect(page.locator("#ha-cta")).toHaveAttribute("data-ha-prompt", "我想找今天澎湖釣的紅魽");
  await page.locator("#ha-cta").click();
  await expect(page.locator("#fm-input")).toHaveValue("我想找今天澎湖釣的紅魽");
});

test("首頁助手區視覺基準", async function ({ page }) {
  if (!VISUAL_BASELINE) return;

  await page.goto("/pages/index.html");
  await expect(page.locator("#ha-body .fm-card--draft")).toBeVisible();
  await waitForFonts(page);
  await page.waitForFunction(function () {
    return Array.prototype.every.call(document.images, function (image) { return image.complete; });
  });

  await expect(page.locator("#assistant")).toHaveScreenshot("home-assistant.png");
});
