/**
 * Reproducible storefront checks. Start `npm run dev`, then run
 * `npm run test:marketplace`. All backend requests are intercepted; no production
 * records, subscriptions, bookings, tracking events, or payments are created.
 */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const baseURL = process.env.MARKETPLACE_BASE_URL || "http://localhost:8080";
const output =
  process.env.MARKETPLACE_TEST_OUTPUT || ".tmp/marketplace-validation";
await mkdir(output, { recursive: true });
const browser = await chromium
  .launch({
    channel: process.env.MARKETPLACE_BROWSER_CHANNEL || "chrome",
    headless: true,
  })
  .catch(() => chromium.launch({ headless: true }));
const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.setDefaultNavigationTimeout(90000);
page.on("pageerror", (error) => errors.push(error.message));
const checks = [];
const submissions = [];
let newsletterFails = true;
let bookingFails = true;
let productsFail = false;

const products = [
  [
    "fixture-apple",
    "Apple iPhone",
    "fixture-iphone",
    "Apple",
    "Smartphones",
    "iphone.jpg",
  ],
  [
    "fixture-samsung",
    "Samsung Galaxy",
    "fixture-samsung",
    "Samsung",
    "Smartphones",
    "samsung.jpg",
  ],
  [
    "fixture-xiaomi",
    "Xiaomi Phone",
    "fixture-xiaomi",
    "Xiaomi",
    "Smartphones",
    "xiaomi.jpg",
  ],
  [
    "fixture-oneplus",
    "OnePlus Phone",
    "fixture-oneplus",
    "OnePlus",
    "Smartphones",
    "oneplus.jpg",
  ],
  [
    "fixture-laptop",
    "Test Laptop",
    "fixture-laptop",
    "Dell",
    "Laptops",
    "laptop.jpg",
  ],
  [
    "fixture-tablet",
    "Test Tablet",
    "fixture-tablet",
    "Apple",
    "Tablets",
    "ipad.jpg",
  ],
].map(([id, name, slug, brand, category, image], index) => ({
  id,
  name,
  slug,
  brand,
  category,
  image: `/marketplace/${image}`,
  price: `NPR ${(index + 1) * 10000}`,
  price_value: (index + 1) * 10000,
  in_stock: true,
  rating: null,
  featured: true,
  source_site: "automated-test-fixture",
}));

await context.route("**/*.supabase.co/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const table = url.pathname.split("/").at(-1);
  if (request.method() !== "GET" && request.method() !== "HEAD") {
    if (table === "newsletter_subscribers" || table === "pre_bookings") {
      submissions.push({ table, body: request.postDataJSON() });
      const fail =
        table === "newsletter_subscribers" ? newsletterFails : bookingFails;
      return route.fulfill({
        // A rejected write exercises the form error path without opening the
        // app's global 60-second circuit breaker for 5xx outages.
        status: fail ? 403 : 201,
        contentType: "application/json",
        body: fail
          ? JSON.stringify({
              message: "Test-only unavailable response",
              code: "TEST_ERROR",
            })
          : "",
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    });
  }
  if (table === "products") {
    if (productsFail)
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: '{"message":"Test catalog unavailable"}',
      });
    const category = url.searchParams.get("category");
    let items = category
      ? products.filter((item) =>
          item.category
            .toLowerCase()
            .includes(
              category.replace("ilike.", "").replaceAll("%", "").toLowerCase(),
            ),
        )
      : products;
    const search = url.searchParams
      .get("name")
      ?.replace("ilike.", "")
      .replaceAll("%", "")
      .toLowerCase();
    if (search)
      items = items.filter((item) => item.name.toLowerCase().includes(search));
    const brand = url.searchParams.get("brand")?.replace(/^(eq|ilike)\./, "");
    if (brand) items = items.filter((item) => item.brand === brand);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: {
        "content-range": `0-${Math.max(items.length - 1, 0)}/${items.length}`,
      },
      body: JSON.stringify(items),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: "[]",
  });
});

async function home() {
  await visit(baseURL);
  await page.locator(".market-hero h1").waitFor();
  await page.locator(".market-save").first().waitFor();
}
const visit = (url) => page.goto(url, { waitUntil: "domcontentloaded" });
async function check(name, work) {
  await work();
  checks.push({ name, passed: true });
  console.log(`PASS ${name}`);
}

try {
  await home();
  await check(
    "reference sections and authentic catalog cards render",
    async () => {
      assert.equal(await page.locator(".market-category-card").count(), 6);
      assert.equal(await page.locator(".market-brand-strip > a").count(), 9);
      assert.equal(await page.locator(".market-device-card").count(), 6);
      assert.equal(await page.locator(".market-store-card").count(), 3);
      assert.equal(await page.locator(".market-guide-card").count(), 4);
      assert.match(
        await page.locator(".market-device-details").first().innerText(),
        /NPR 10,000/,
      );
    },
  );
  await check(
    "category filter changes visible devices and selected state",
    async () => {
      const filter = page.getByRole("button", { name: "Laptops", exact: true });
      await filter.click();
      assert.equal(await filter.getAttribute("aria-pressed"), "true");
      assert.equal(await page.locator(".market-device-card").count(), 1);
      assert.match(
        await page.locator(".market-device-card").innerText(),
        /Test Laptop/,
      );
      await page.getByRole("button", { name: "All", exact: true }).click();
    },
  );
  await check("wishlist and comparison persist across reloads", async () => {
    await page.locator(".market-save").first().click();
    await page.locator(".market-compare-button").first().click();
    await page.reload();
    await page.locator(".market-save").first().waitFor();
    assert.equal(
      await page.locator(".market-save").first().getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      await page
        .locator("button.market-compare-button")
        .first()
        .getAttribute("aria-pressed"),
      "true",
    );
    assert.match(
      await page.locator(".market-compare-tray").innerText(),
      /1\/4/,
    );
  });
  await check(
    "cart opens, has an empty state, and closes with Escape",
    async () => {
      await page.getByRole("button", { name: /Open shopping cart/ }).click();
      await page.getByRole("heading", { name: "Your cart is empty" }).waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    },
  );
  await check("search navigates with the entered query", async () => {
    await page.locator("#market-search-input").fill("Samsung");
    await page.locator("#market-search-input").press("Enter");
    await page.waitForURL("**/products?q=Samsung");
    await page
      .getByRole("heading", {
        name: "Your next upgrade starts here.",
        exact: true,
      })
      .waitFor();
    assert.match(
      await page.locator("main").innerText(),
      /Your next upgrade starts here\./,
    );
  });
  await check("category, brand and cart routes resolve", async () => {
    await visit(`${baseURL}/categories/laptops`);
    await page.waitForURL("**/products?category=Laptops");
    await visit(`${baseURL}/brands/samsung`);
    await page.waitForURL("**/products?brand=Samsung");
    await visit(`${baseURL}/cart`);
    await page.getByRole("heading", { name: /Your cart \(/ }).waitFor();
    assert.match(await page.locator("main").innerText(), /Your cart is empty/);
  });
  await home();
  await check(
    "newsletter requires consent and handles failure and success",
    async () => {
      await page
        .locator("#market-newsletter-email")
        .fill("storefront-test@example.com");
      await page
        .getByRole("button", { name: "Subscribe", exact: true })
        .click();
      assert.equal(
        submissions.filter((item) => item.table === "newsletter_subscribers")
          .length,
        0,
      );
      await page.locator(".market-newsletter input[type=checkbox]").check();
      await page
        .getByRole("button", { name: "Subscribe", exact: true })
        .click();
      await page.locator(".market-newsletter [role=alert]").waitFor();
      assert.match(
        await page.locator(".market-newsletter [role=alert]").innerText(),
        /couldn’t subscribe/,
      );
      newsletterFails = false;
      await page
        .getByRole("button", { name: "Subscribe", exact: true })
        .click();
      await page.locator(".market-subscribe-success").waitFor();
    },
  );
  await check(
    "pre-booking validates Nepal phone numbers and reports backend results",
    async () => {
      await visit(`${baseURL}/pre-book`);
      await page
        .getByRole("textbox", { name: "Full name" })
        .fill("Test Customer");
      await page.getByRole("textbox", { name: "Mobile number" }).fill("1234");
      await page
        .getByRole("textbox", { name: "Preferred device" })
        .fill("Test Device");
      await page.locator(".market-form-panel input[type=checkbox]").check();
      await page
        .getByRole("button", { name: "Send Pre-Booking Inquiry" })
        .click();
      assert.match(
        await page.locator(".market-form-panel [role=alert]").innerText(),
        /valid Nepal mobile/,
      );
      assert.equal(
        submissions.filter((item) => item.table === "pre_bookings").length,
        0,
      );
      await page
        .getByRole("textbox", { name: "Mobile number" })
        .fill("9800000000");
      await page
        .getByRole("button", { name: "Send Pre-Booking Inquiry" })
        .click();
      await page
        .getByText("Your inquiry couldn’t be sent.", { exact: false })
        .waitFor();
      bookingFails = false;
      await page
        .getByRole("button", { name: "Send Pre-Booking Inquiry" })
        .click();
      await page
        .getByRole("heading", { name: "Your inquiry is on its way." })
        .waitFor();
      const booking = submissions
        .filter((item) => item.table === "pre_bookings")
        .at(-1).body;
      assert.equal(booking.customer_name, "Test Customer");
      assert.equal(booking.status, "new");
      assert.match(await page.locator("code").innerText(), /^[a-f0-9-]{36}$/);
    },
  );
  await check(
    "no horizontal overflow at 320, 375, 414, 768, 1024 and 1440px",
    async () => {
      await home();
      for (const width of [320, 375, 414, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
          `Overflow at ${width}px`,
        );
      }
    },
  );
  await check(
    "mobile navigation traps focus, navigates, and dismisses",
    async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page
        .getByRole("navigation", { name: "Mobile shop navigation" })
        .waitFor();
      const dialog = page.getByRole("dialog");
      await page.keyboard.press("Tab");
      assert.equal(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
        true,
      );
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page
        .getByRole("navigation", { name: "Mobile shop navigation" })
        .getByRole("link", { name: "Pre-Book", exact: true })
        .click();
      await page.waitForURL("**/pre-book");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.equal(await page.getByRole("dialog").isVisible(), false);
    },
  );
  await check(
    "catalog failure shows browsing collections without invented prices",
    async () => {
      productsFail = true;
      await visit(baseURL);
      await page
        .getByText("Live listings are temporarily unavailable.", {
          exact: false,
        })
        .waitFor();
      assert.equal(await page.locator(".market-device-card").count(), 6);
      assert.equal(await page.locator(".market-save").count(), 0);
      assert.doesNotMatch(
        await page.locator(".market-device-grid").innerText(),
        /NPR|In stock|% off/,
      );
      productsFail = false;
    },
  );
  assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
  checks.push({ name: "no browser runtime errors", passed: true });
  await writeFile(
    `${output}/results.json`,
    JSON.stringify(
      { checks, mockedSubmissions: submissions.length, productionWrites: 0 },
      null,
      2,
    ),
  );
  console.log(
    `\n${checks.length} checks passed. Results: ${output}/results.json`,
  );
} catch (error) {
  await page.screenshot({ path: `${output}/failure.png`, fullPage: true });
  await writeFile(
    `${output}/results.json`,
    JSON.stringify({ checks, errors, failure: String(error) }, null, 2),
  );
  throw error;
} finally {
  await browser.close();
}
