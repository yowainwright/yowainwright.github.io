import { expect, test } from "playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", (route) => {
    const isLocal = route.request().url().startsWith(`${baseURL}/`);
    const response = isLocal ? route.continue() : route.abort();
    return response;
  });
});

test("hydrates the theme toggle", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => localStorage.getItem("darkMode") !== null);
  const initialDarkMode = await page
    .locator("body")
    .evaluate((body) => body.classList.contains("js-is-darkmode"));
  await page.getByTitle("Toggle Darkmode").click();
  await page.waitForFunction(
    (previous) => document.body.classList.contains("js-is-darkmode") !== previous,
    initialDarkMode,
  );
});

test("opens and searches the portal dialog", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => localStorage.getItem("darkMode") !== null);
  await page.locator(".search-trigger").click();
  await page.locator(".search-input").fill("pastoralist");
  await expect(page.locator('.search-result[href="/why-pastoralist/"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".search-input")).toHaveCount(0);
});

test("moves only trailing links into More as the header resizes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const nav = page.locator("#site-nav");
  const links = nav.locator("ul").getByRole("link");
  const more = nav.getByRole("button", { name: "More" });
  await expect(more).toBeVisible();
  await expect(links).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(links).toHaveText(["Projects"]);
  await expect(links.first()).toHaveCSS("font-size", "19.2px");
  await page.setViewportSize({ width: 500, height: 800 });
  await expect(links).toHaveText(["Projects", "Resume"]);
  await page.setViewportSize({ width: 540, height: 800 });
  await expect(more).toHaveCount(0);
  await expect(links).toHaveText(["Projects", "Resume", "Archive", "About"]);
});

test("keeps More on screen and returns keyboard focus on Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const nav = page.locator("#site-nav");
  const more = nav.getByRole("button", { name: "More" });
  const dropdown = nav.locator("#more-links");
  await more.press("Enter");
  await expect(dropdown).toBeInViewport({ ratio: 1 });
  const links = dropdown.getByRole("link");
  await expect(links).toHaveText(["Resume", "Archive", "About"]);
  await page.keyboard.press("Tab");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await expect(dropdown).toBeHidden();
});

test("navigates without reloading the document", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => localStorage.getItem("darkMode") !== null);
  await page.locator("body").evaluate((body) => body.setAttribute("data-runtime-test", "retained"));
  await page.locator('a[href="/about/"]').first().click();
  await page.waitForURL("**/about/");
  await expect(page.locator("body")).toHaveAttribute("data-runtime-test", "retained");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://jeffry.in/about/",
  );
});

test("navigates to a dynamic post and preserves browser history", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => localStorage.getItem("darkMode") !== null);
  await page.locator("body").evaluate((body) => body.setAttribute("data-runtime-test", "retained"));
  await page.locator('a[href="/why-pastoralist/"]').first().click();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://jeffry.in/why-pastoralist/",
  );
  await page.goBack();
  await expect(page).toHaveURL("/");
  await page.goForward();
  await expect(page).toHaveURL("/why-pastoralist/");
  await expect(page.locator("body")).toHaveAttribute("data-runtime-test", "retained");
});

test("publishes metadata for the correct page type", async ({ page }) => {
  await page.goto("/about/");
  const schema = await page
    .locator('script[type="application/ld+json"]')
    .evaluate((element) => JSON.parse(element.textContent || "{}"));
  expect(schema["@type"]).toBe("AboutPage");
  expect(schema.datePublished).toBeTruthy();
  expect(schema).not.toHaveProperty("dateModified");
});

test("renders charts and code-copy portals in MDX", async ({ page }) => {
  await page.goto("/why-pastoralist/");
  await page.locator(".shiki-copy-button").first().click();
  await expect(page.getByRole("button", { name: "Copied!", exact: true }).first()).toBeVisible();
  await expect(page.locator(".recharts-surface").first()).toBeAttached();
  await expect(page.locator(".post__content h2[id]").first()).toBeAttached();
  await expect(page.locator(".post__giscus")).toHaveCount(1);
});

function measureQuestionsBlock(block: Element) {
  const heading = block.querySelector("h4");
  if (!heading) throw new Error("Missing questions heading");
  const text = document.createRange();
  text.selectNodeContents(heading);
  const lines = text.getClientRects().length;
  const { left, right } = block.getBoundingClientRect();
  const { right: titleRight, height: titleHeight } = heading.getBoundingClientRect();
  const style = getComputedStyle(block, "::after");
  const { borderBottom } = style;
  const width = parseFloat(style.width);
  const height = parseFloat(style.height) + parseFloat(style.borderBottomWidth);
  const remainingWidth = right - titleRight;
  const overflow = block.scrollWidth - block.clientWidth;
  const rule = { borderBottom, width, height };
  const layout = { lines, left, right, overflow, titleHeight, remainingWidth, rule };
  return layout;
}

test("keeps the questions block rule beside the heading when it wraps", async ({ page }) => {
  const width = 320;
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/why-pastoralist/");
  await page.evaluate(() => document.fonts.ready);
  const block = page.locator(".info-block:visible");
  const heading = block.getByRole("heading");
  const content = block.locator(".info-block__content");
  const layout = await block.evaluate(measureQuestionsBlock);
  expect(layout.lines).toBeGreaterThan(1);
  expect(layout.left).toBeGreaterThanOrEqual(0);
  expect(layout.right).toBeLessThanOrEqual(width);
  expect(layout.overflow).toBe(0);
  expect(layout.rule.width).toBeGreaterThan(0);
  expect(layout.rule.width).toBeCloseTo(layout.remainingWidth);
  expect(layout.rule.height).toBeCloseTo(layout.titleHeight);
  await expect(heading).toHaveCSS("border-right-style", "solid");
  await expect(heading).toHaveCSS("border-bottom-style", "none");
  await expect(content).toHaveCSS("border-top-style", "none");
  await expect(heading).toHaveCSS("border-right", layout.rule.borderBottom);
  await expect(content).toHaveCSS("border-bottom", layout.rule.borderBottom);
});

test("keeps the walkthrough tabs the same size across examples", async ({ page }) => {
  await page.goto("/why-pastoralist/");
  const tabs = page.locator(".scrolly-code__navigation button");
  await expect(tabs.first()).toBeVisible();
  const sizes = await tabs.evaluateAll((buttons) =>
    buttons.map((button) => [button.clientWidth, button.clientHeight]),
  );
  expect(sizes).toEqual(Array(sizes.length).fill(sizes[0]));
});

test("places smaller walkthrough tabs flush against the code", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/why-pastoralist/");
  const walk = page.locator('.scrolly-code[aria-label="Why Are These Overrides Here?"]');
  const line = walk.locator(".line").first();
  const step = walk.getByRole("button", { name: "axios", exact: true });
  const family = await line.evaluate((element) => getComputedStyle(element).fontFamily);
  await expect(step).toHaveCSS("font-size", "14px");
  await expect(step).toHaveCSS("font-family", family);
  const content = walk.locator(".scrolly-code__content");
  await expect(content).toHaveCSS("border-top-left-radius", "0px");
  const tabRight = await step.evaluate((tab) => tab.getBoundingClientRect().right);
  const codeLeft = await content.evaluate((block) => block.getBoundingClientRect().left);
  expect(tabRight).toBe(codeLeft);
  await step.click();
  await expect(step).toHaveAttribute("aria-pressed", "true");
  await expect(walk.locator(".scrolly-code-highlight")).toContainText("axios");
});

test("switches the bar chart, tooltip and Mermaid image with the page theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/expensive-ai/");
  const chart = page.locator(".post__chart").filter({ hasText: "Approximate Cost Per Query" });
  const bar = chart.locator(".recharts-bar-rectangle path").first();
  const diagram = page.locator("img.mermaid-diagram").first();
  await expect(diagram).toHaveAttribute("src", /-light\.svg/);
  await expect(bar).toBeAttached();
  const light = await bar.evaluate((element) => getComputedStyle(element).fill);
  await page.getByTitle("Toggle Darkmode").click();
  await expect(diagram).toHaveAttribute("src", /-dark\.svg/);
  await expect(bar).not.toHaveCSS("fill", light);
  await chart.hover();
  const value = chart.locator(".recharts-tooltip-item").first();
  await expect(value).toBeVisible();
  const text = await chart.evaluate((element) => getComputedStyle(element).color);
  await expect(value).toHaveCSS("color", text);
});

test("distinguishes lines by pattern and matches each legend key", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/us-swe-economy-2025/");
  const chart = page.locator(".post__chart").filter({ hasText: "Eastern Europe" });
  const lines = chart.locator(".recharts-line-curve");
  const keys = chart.locator(".recharts-legend-icon");
  await expect(lines).toHaveCount(3);
  await expect(keys).toHaveCount(3);
  const colors = await lines.evaluateAll((curves) =>
    curves.map((curve) => getComputedStyle(curve).stroke),
  );
  expect(new Set(colors).size).toBe(1);
  const patterns = await keys.evaluateAll((icons) =>
    icons.map((icon) => getComputedStyle(icon).strokeDasharray),
  );
  expect(new Set(patterns).size).toBe(3);
  const linePatterns = () =>
    lines.evaluateAll((curves) => curves.map((curve) => getComputedStyle(curve).strokeDasharray));
  await expect.poll(linePatterns).toEqual(patterns);
});
