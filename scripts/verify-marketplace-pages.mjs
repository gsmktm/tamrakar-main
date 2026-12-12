/** Customer journey checks. Every backend request is mocked; no production writes or payments. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.MARKETPLACE_BASE_URL || "http://localhost:8080";
const output = ".tmp/marketplace-pages-validation";
await mkdir(output, { recursive: true });
const browser = await chromium
  .launch({ channel: "chrome", headless: true })
  .catch(() => chromium.launch({ headless: true }));
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.setDefaultNavigationTimeout(90000);
const errors = [],
  checks = [],
  requests = [];
page.on("pageerror", (error) => errors.push(error.message));
const uuid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const products = Array.from({ length: 72 }, (_, i) => ({
  id: uuid(i + 1),
  store_id: uuid(101),
  slug: `fixture-device-${i + 1}`,
  name: `Fixture Device ${String(i + 1).padStart(2, "0")}`,
  brand: i % 2 ? "Samsung" : "Apple",
  category: i < 64 ? "Smartphones" : "Laptops",
  image: "/marketplace/iphone.jpg",
  price: `NPR ${(i + 1) * 1000}`,
  price_value: (i + 1) * 1000,
  in_stock: i !== 71,
  stock_quantity: 4,
  rating: null,
  specs:
    i === 0
      ? { processor: "Fixture chip A", storage: "128 GB" }
      : { storage: "256 GB" },
  source_site: "automated-test-fixture",
  featured: false,
  created_at: `2026-10-${String(1 + (i % 20)).padStart(2, "0")}T00:00:00Z`,
}));
const stores = [
  {
    id: uuid(101),
    name: "Fixture Repairs",
    slug: "fixture-repairs",
    floor: "1st",
    shop_no: "101",
    services: ["Repair"],
    phone: "9812345678",
  },
  {
    id: uuid(102),
    name: "Fixture Devices",
    slug: "fixture-devices",
    floor: "2nd",
    shop_no: "102",
    services: ["Mobile sales", "Accessories"],
  },
].map((s) => ({
  ...s,
  location: "New Road, Kathmandu",
  status: "active",
  public_status: "published",
  package_slug: "gold",
  subscription_status: "active",
  subscription_end_date: "2099-01-01",
  complex_zone: "inside",
  is_verified: false,
  is_featured: false,
  services_json: s.services,
}));
const articles = [
  {
    id: uuid(200),
    slug: "fixture-guide",
    title: "Choosing a phone for study",
    excerpt: "Practical test buying guidance.",
    content: "<p>Check the model and warranty with your store.</p>",
    category: "guide",
    category_label: "Guide",
    image: "/marketplace/guide-phones.jpg",
    author: "Test editorial team",
    read_time: "3 min",
    published: true,
    created_at: "2026-10-01T00:00:00Z",
  },
];
const user = {
  id: uuid(300),
  email: "customer@example.com",
  aud: "authenticated",
  role: "authenticated",
  email_confirmed_at: "2026-10-01T00:00:00Z",
  app_metadata: { provider: "email" },
  user_metadata: { full_name: "Preview Customer" },
  created_at: "2026-10-01T00:00:00Z",
};
const token = `${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 7200, role: "authenticated" })).toString("base64url")}.test-only-signature`;
let contactFails = true,
  loginFails = true,
  orderFails = true,
  paymentFails = true,
  orderResponseLost = false,
  orderMethod = "cod",
  orderReads = 0;

await context.route("**/*", async (route) => {
  const request = route.request(),
    url = new URL(request.url());
  if (!url.hostname.endsWith("supabase.co")) {
    if (
      !["GET", "HEAD", "OPTIONS"].includes(request.method()) &&
      url.origin !== new URL(base).origin
    )
      return route.fulfill({
        status: 403,
        body: "External writes disabled in tests",
      });
    return route.continue();
  }
  const table = url.pathname.split("/").at(-1);
  const reply = (data, status = 200, headers = {}) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
      headers: {
        "access-control-allow-origin": "*",
        "access-control-expose-headers": "content-range",
        ...headers,
      },
    });
  const single = request.headers().accept?.includes("vnd.pgrst.object");
  const rows = (data) => reply(single ? data[0] || null : data);
  if (url.pathname.includes("/auth/v1/token"))
    return loginFails
      ? reply(
          {
            error: "invalid_grant",
            error_description: "Invalid login credentials",
          },
          400,
        )
      : reply({
          access_token: token,
          refresh_token: "test-refresh-token",
          expires_in: 7200,
          token_type: "bearer",
          user,
        });
  if (url.pathname.includes("/auth/v1/user")) return reply(user);
  if (table === "user_roles") return reply([{ role: "user" }]);
  if (table === "profiles")
    return rows([
      {
        id: user.id,
        full_name: "Preview Customer",
        email: user.email,
        status: "active",
      },
    ]);
  if (table === "list_active_payment_providers")
    return reply([
      {
        slug: "cod",
        name: "Cash on delivery",
        is_ready: true,
        mode: "production",
        provider_type: "cod",
        region: "np",
        fee_percent: 0,
        display_order: 0,
      },
      {
        slug: "esewa",
        name: "eSewa",
        is_ready: true,
        mode: "production",
        provider_type: "wallet",
        region: "np",
        fee_percent: 0,
        display_order: 1,
      },
    ]);
  if (table === "create-order-secure") {
    requests.push({ table, body: request.postDataJSON() });
    if (orderResponseLost) return route.abort("failed");
    return reply(
      orderFails
        ? { success: false, error: "Fixture stock changed. Please try again." }
        : { success: true, order: { id: uuid(400) } },
    );
  }
  if (table === "create-payment-session") {
    requests.push({ table, body: request.postDataJSON() });
    return reply(
      paymentFails
        ? { success: false, error: "Fixture payment session unavailable." }
        : { success: true, mode: "production" },
    );
  }
  if (table === "verify-payment")
    return reply({ message: "Incomplete verification response" });
  if (table === "orders") {
    orderReads++;
    return rows([
      {
        id: uuid(400),
        user_id: user.id,
        payment_method: orderMethod,
        payment_status: "pending",
        status: "pending",
        total_amount: 1000,
        created_at: "2026-10-01T00:00:00Z",
      },
    ]);
  }
  if (table === "contact_messages") {
    requests.push({ table, body: request.postDataJSON() });
    return reply(
      contactFails ? { message: "Fixture write rejected" } : null,
      contactFails ? 403 : 201,
    );
  }
  if (request.method() !== "GET" && request.method() !== "HEAD")
    return reply([]);
  if (table === "products") {
    let data = [...products];
    for (const key of ["brand", "category", "name", "slug"]) {
      const raw = url.searchParams.get(key);
      if (!raw) continue;
      const value = raw
        .replace(/^(eq|ilike)\./, "")
        .replaceAll("%", "")
        .toLowerCase();
      data = data.filter((p) => String(p[key]).toLowerCase().includes(value));
    }
    const id = url.searchParams.get("id");
    if (id?.startsWith("in.(")) data = data.filter((p) => id.includes(p.id));
    if (url.searchParams.get("in_stock") === "eq.true")
      data = data.filter((p) => p.in_stock);
    for (const raw of url.searchParams.getAll("price_value")) {
      const [op, amount] = raw.split(".");
      data = data.filter((p) =>
        op === "gte"
          ? p.price_value >= Number(amount)
          : p.price_value <= Number(amount),
      );
    }
    const [sort = "created_at", direction = "desc"] = (
      url.searchParams.get("order") || ""
    ).split(".");
    data.sort(
      (a, b) =>
        (typeof a[sort] === "number"
          ? a[sort] - b[sort]
          : String(a[sort]).localeCompare(String(b[sort]))) *
        (direction === "asc" ? 1 : -1),
    );
    const total = data.length,
      offset = Number(url.searchParams.get("offset") || 0),
      limit = Number(url.searchParams.get("limit") || total);
    data = data.slice(offset, offset + limit);
    return reply(single ? data[0] || null : data, 200, {
      "content-range": `${offset}-${Math.max(offset, offset + data.length - 1)}/${total}`,
    });
  }
  if (table === "stores") {
    const slug = url.searchParams.get("slug")?.replace("eq.", "");
    return rows(slug ? stores.filter((s) => s.slug === slug) : stores);
  }
  if (table === "articles") {
    const category = url.searchParams.get("category")?.replace("eq.", "");
    return rows(
      category ? articles.filter((a) => a.category === category) : articles,
    );
  }
  return reply(single ? null : []);
});

async function check(name, work) {
  await work();
  checks.push({ name, passed: true });
  console.log(`PASS ${name}`);
}
async function visit(path) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await page.locator("h1").first().waitFor();
}
const card = () => page.locator(".market-product-card");
try {
  await check(
    "catalog pagination and atomic sort survive reload and browser history",
    async () => {
      await visit("/products");
      await card().first().waitFor();
      await page
        .getByLabel("Sort products", { exact: true })
        .selectOption("price_value:asc");
      await page.getByText("Fixture Device 01", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await page.getByText("Page 2 of 3").waitFor();
      assert.equal(new URL(page.url()).searchParams.get("page"), "2");
      await page.reload();
      await page.getByText("Page 2 of 3").waitFor();
      assert.equal(
        await page.getByLabel("Sort products", { exact: true }).inputValue(),
        "price_value:asc",
      );
      await page.getByRole("button", { name: "Previous", exact: true }).click();
      await page.getByText("Page 1 of 3").waitFor();
    },
  );
  await check(
    "brand, price, stock and search filters update results and reset pagination",
    async () => {
      await page.getByLabel("Apple", { exact: true }).first().click();
      await page.waitForURL((url) => url.searchParams.get("brand") === "Apple");
      await page.getByRole("checkbox", { name: "Apple", exact: true, checked: true }).first().waitFor();
      await card().first().waitFor();
      assert.equal(new URL(page.url()).searchParams.get("brand"), "Apple");
      await page.getByLabel("Minimum", { exact: true }).first().fill("5000");
      await page.getByLabel("Maximum", { exact: true }).first().fill("10000");
      await page
        .getByRole("button", { name: "Apply price", exact: true })
        .click();
      await page.waitForFunction(
        () => document.querySelectorAll(".market-product-card").length === 3,
      );
      await page
        .getByRole("button", { name: "Clear all", exact: true })
        .click();
      await page
        .getByLabel("Search the product catalog")
        .fill("Fixture Device 01");
      await page
        .getByRole("button", { name: "Search catalog", exact: true })
        .click();
      await page.waitForFunction(
        () => document.querySelectorAll(".market-product-card").length === 1,
      );
    },
  );
  await check(
    "comparison displays actual specs and explicitly marks missing data",
    async () => {
      await card()
        .first()
        .getByRole("button", { name: "Compare Fixture Device 01", exact: true })
        .click();
      await page
        .getByRole("link", { name: /Compare devices/ })
        .last()
        .click();
      await page
        .getByRole("cell", { name: "Fixture chip A", exact: true })
        .waitFor();
      assert.ok(
        await page
          .getByRole("cell", { name: "Not listed", exact: true })
          .count(),
      );
      assert.doesNotMatch(
        await page.locator("main").innerText(),
        /4\.5|4500mAh|Octa-core \/ Hexa/,
      );
      await page.reload();
      await page
        .getByRole("cell", { name: "Fixture chip A", exact: true })
        .waitFor();
    },
  );
  await check(
    "wishlist moves purchasable products into the cart and quantities persist",
    async () => {
      await visit("/products?q=Fixture%20Device%2001");
      await card().first().waitFor();
      await card()
        .getByRole("button", { name: /Save .* to wishlist/ })
        .click();
      await visit("/wishlist");
      await page.getByRole("button", { name: "Move to Cart" }).click();
      await page.getByRole("heading", { name: "Nothing saved yet" }).waitFor();
      await visit("/cart");
      await page.getByRole("button", { name: /Increase quantity/ }).click();
      await page.reload();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("cart"))[0].quantity,
        ),
        2,
      );
    },
  );
  await check(
    "store filters and floor guide preserve shareable search state",
    async () => {
      await visit("/stores?search=Fixture");
      await page.getByLabel("Service", { exact: true }).selectOption("repair");
      await page
        .getByRole("heading", { name: "Fixture Repairs", exact: true })
        .waitFor();
      await page.waitForFunction(
        () => document.querySelectorAll(".market-store-card").length === 1,
        null,
        { timeout: 15000 },
      );
      assert.equal(await page.locator(".market-store-card").count(), 1);
      await page.reload();
      assert.equal(
        await page.getByLabel("Service", { exact: true }).inputValue(),
        "repair",
      );
      await visit("/map?floor=2nd&search=Fixture");
      await page
        .getByRole("heading", { name: "Fixture Devices", exact: true })
        .waitFor();
    },
  );
  await check(
    "article categories and search produce a real empty state",
    async () => {
      await visit("/stores/article");
      await page.getByText("Choosing a phone for study").first().waitFor();
      await page.getByRole("button", { name: "news", exact: true }).click();
      await page.getByRole("heading", { name: "No articles found" }).waitFor();
      await page.getByRole("button", { name: "Show all articles" }).click();
      await page.getByText("Choosing a phone for study").first().waitFor();
    },
  );
  await check(
    "contact form requires consent, preserves rejected details and confirms successful submission",
    async () => {
      await visit("/contact-us");
      await page.locator('main input[name="name"]').fill("Preview Customer");
      await page.locator('main input[name="email"]').fill(user.email);
      await page
        .locator('main input[name="subject"]')
        .fill("Device availability");
      await page
        .locator('main textarea[name="message"]')
        .fill("Please help me find the correct device and store.");
      await page.locator('main button[type="submit"]').click();
      assert.equal(
        requests.filter((r) => r.table === "contact_messages").length,
        0,
      );
      await page.locator('main input[type="checkbox"]').check();
      await page.locator('main button[type="submit"]').click();
      await page
        .getByText("Your message could not be sent.", { exact: false })
        .waitFor();
      assert.equal(
        await page.locator('main input[name="name"]').inputValue(),
        "Preview Customer",
      );
      contactFails = false;
      await page.locator('main button[type="submit"]').click();
      await page
        .getByText("Your message was sent.", { exact: false })
        .waitFor();
    },
  );
  await check(
    "sign-in guard retains checkout destination and rejected credentials stay on form",
    async () => {
      await visit("/checkout");
      await page.getByRole("link", { name: "Sign In to Continue" }).click();
      await page.getByLabel("Email", { exact: true }).fill(user.email);
      await page
        .getByLabel("Password", { exact: true })
        .fill("test-only-password");
      await page.getByRole("button", { name: "Sign In", exact: true }).click();
      await page
        .getByText("Invalid login credentials", { exact: false })
        .first()
        .waitFor();
      assert.match(page.url(), /\/auth/);
      loginFails = false;
      await page.getByRole("button", { name: "Sign In", exact: true }).click();
      await page.waitForURL("**/checkout");
      await page.getByLabel("Full Name", { exact: true }).waitFor();
    },
  );
  await check(
    "checkout freezes attempted details, retries the same order after network/payment failure and confirms COD only on success",
    async () => {
      await page
        .getByLabel("Full Name", { exact: true })
        .fill("Preview Customer");
      await page.getByLabel("Phone Number", { exact: true }).fill("9812345678");
      await page.getByLabel("Address", { exact: true }).fill("New Road");
      await page.getByLabel("City", { exact: true }).fill("Kathmandu");
      await page.getByRole("button", { name: /Place Order/ }).click();
      await page
        .getByText("Fixture stock changed.", { exact: false })
        .waitFor();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("cart")).length,
        ),
        1,
      );
      orderFails = false;
      orderResponseLost = true;
      await page.getByRole("button", { name: "Retry this order" }).click();
      await page
        .getByText("Failed to send a request to the Edge Function", {
          exact: false,
        })
        .first()
        .waitFor();
      assert.equal(
        await page.getByLabel("Address", { exact: true }).isDisabled(),
        true,
      );
      orderResponseLost = false;
      await page.getByRole("button", { name: "Retry this order" }).click();
      await page
        .getByText("Fixture payment session unavailable.", { exact: false })
        .waitFor();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("cart")).length,
        ),
        1,
      );
      const submitted = requests.find(
        (r) => r.table === "create-order-secure",
      ).body;
      assert.equal(submitted.items[0].product_id, products[0].id);
      assert.equal(submitted.items[0].quantity, 2);
      assert.equal(submitted.items[0].price, undefined);
      for (const label of ["Full Name", "Phone Number", "Address", "City"]) {
        assert.equal(
          await page.getByLabel(label, { exact: true }).isDisabled(),
          true,
        );
      }
      assert.equal(
        await page.getByLabel("Address", { exact: true }).inputValue(),
        "New Road",
      );
      assert.equal(
        await page.getByLabel("City", { exact: true }).inputValue(),
        "Kathmandu",
      );
      assert.equal(
        await page
          .getByRole("radio", { name: "eSewa", exact: true })
          .isDisabled(),
        true,
      );
      assert.equal(
        await page
          .getByRole("radio", { name: "Cash on delivery", exact: true })
          .isChecked(),
        true,
      );
      await page
        .getByText("Your checkout details are saved for this attempt.", {
          exact: false,
        })
        .waitFor();
      assert.equal(
        await page
          .getByRole("link", { name: "check your orders", exact: true })
          .getAttribute("href"),
        "/user/orders",
      );
      paymentFails = false;
      await page.getByRole("button", { name: "Retry this order" }).click();
      await page.getByRole("heading", { name: "Order Confirmed" }).waitFor();
      await page.waitForTimeout(600);
      const orderRequests = requests.filter(
        (r) => r.table === "create-order-secure",
      );
      assert.equal(orderRequests.length, 4);
      for (const request of orderRequests)
        assert.deepEqual(request.body, submitted);
      const paymentRequests = requests.filter(
        (r) => r.table === "create-payment-session",
      );
      assert.equal(paymentRequests.length, 2);
      for (const request of paymentRequests) {
        assert.deepEqual(request.body, {
          order_id: uuid(400),
          payment_method: "cod",
        });
      }
      assert.ok(
        orderReads <= 3,
        "order success must not repeatedly fetch after clearing cart",
      );
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("cart") || "[]").length,
        ),
        0,
      );
    },
  );
  await check(
    "incomplete payment verification never clears the cart or reports payment success",
    async () => {
      orderMethod = "esewa";
      await page.evaluate(
        (p) =>
          localStorage.setItem(
            "cart",
            JSON.stringify([{ product: p, quantity: 1 }]),
          ),
        products[0],
      );
      await visit(`/order-success?oid=${uuid(400)}&refId=test&amt=1000`);
      await page
        .getByRole("heading", { name: "Payment Not Verified" })
        .waitFor();
      assert.equal(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem("cart")).length,
        ),
        1,
      );
    },
  );
  await check(
    "customer account pages include navigation and reject administrative routes",
    async () => {
      for (const path of [
        "/user/me",
        "/user/settings",
        "/user/orders",
        "/user/notifications",
      ]) {
        await visit(path);
        await page
          .getByRole("navigation", { name: "My account", exact: true })
          .waitFor();
      }
      await page.goto(base + "/suadmin");
      await page.waitForTimeout(700);
      assert.equal(
        await page.getByText("Super Admin", { exact: true }).count(),
        0,
      );
    },
  );
  await check(
    "core page families reflow at 320, 375, 768 and 1440 pixels",
    async () => {
      for (const path of [
        "/products",
        "/stores",
        "/marketplace",
        "/brands",
        "/compare",
        "/cart",
        "/contact-us",
        "/auth",
        "/repair",
        "/sell-your-phone",
        "/services",
        "/map",
        "/stores/article",
      ]) {
        await visit(path);
        for (const width of [320, 375, 768, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await page.waitForTimeout(400);
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            `${path} overflows at ${width}px`,
          );
        }
      }
    },
  );
  assert.deepEqual(errors, []);
  await writeFile(
    `${output}/results.json`,
    JSON.stringify(
      { checks, mockedRequests: requests.length, productionWrites: 0 },
      null,
      2,
    ),
  );
  console.log(`${checks.length} page journey checks passed.`);
} catch (error) {
  await page
    .screenshot({ path: `${output}/failure.png`, fullPage: true })
    .catch(() => {});
  await writeFile(
    `${output}/results.json`,
    JSON.stringify({ checks, errors, failure: String(error) }, null, 2),
  );
  throw error;
} finally {
  await browser.close();
}
