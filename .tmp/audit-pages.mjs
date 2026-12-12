import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
await context.route("**/*supabase.co/**", (route) =>
  ["GET", "HEAD", "OPTIONS"].includes(route.request().method())
    ? route.continue()
    : route.fulfill({ status: 403, contentType: "application/json", body: '{"message":"Read-only preview"}' }),
);
await mkdir(".tmp/page-audit", { recursive: true });
const results = [];
for (const path of ["/products", "/stores", "/repair", "/sell-your-phone", "/services", "/brands", "/compare", "/wishlist", "/contact-us", "/about-us", "/auth", "/stores/article", "/mobile-guides", "/laptop-guides", "/laptop-price", "/cat/mobiles", "/marketplace", "/map", "/store/pricing", "/repair/book", "/repair/track", "/unlocking", "/privacy-policy", "/pre-book"]) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(`http://localhost:8080${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1800);
    results.push({ path, ...await page.evaluate(() => ({
      url: location.pathname, title: document.querySelector("h1")?.textContent,
      width: document.documentElement.scrollWidth,
      overflow: [...document.querySelectorAll("main *")].filter(e => e.getBoundingClientRect().right > innerWidth + 3 && getComputedStyle(e).position !== "fixed").slice(0, 8).map(e => `${e.tagName}.${e.className}`),
      unlabeled: [...document.querySelectorAll("main input:not([type=hidden]),main select,main textarea")].filter(e => !e.labels?.length && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby")).map(e => e.getAttribute("placeholder") || e.name || e.type)
    })), errors });
    if (["/products", "/stores", "/repair", "/auth", "/contact-us"].includes(path)) await page.screenshot({ path: `.tmp/page-audit/before-${path.slice(1)}.png` });
  } catch (error) { results.push({ path, error: String(error) }); }
  await page.close();
}
await writeFile(".tmp/page-audit/baseline.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
await browser.close();
