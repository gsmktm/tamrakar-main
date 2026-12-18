// Browser fixtures intercept every backend request; no hosted data is changed.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const base = process.env.MARKETPLACE_BASE_URL || "http://127.0.0.1:4186";
const output = ".tmp/marketplace-showcase";
await mkdir(output, { recursive: true });
let server;
console.log("Starting local marketplace browser checks");
try { await fetch(base, { signal: AbortSignal.timeout(3000) }); } catch {
  server = spawn(process.execPath, ["--input-type=module", "-e", `import {createServer} from 'vite'; const server = await createServer({mode:'test',server:{host:'127.0.0.1',port:${Number(new URL(base).port)},strictPort:true,hmr:false}}); await server.listen();`], { stdio: "ignore" });
  for (let i = 0; i < 60; i++) { try { await fetch(base, { signal: AbortSignal.timeout(3000) }); break; } catch { await new Promise(resolve => setTimeout(resolve, 500)); } }
}
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const plans = ["free", "silver", "gold", "diamond"].map((slug, i) => ({ id: id(700 + i), slug, name: slug[0].toUpperCase() + slug.slice(1), is_active: true, product_limit: i ? 50 : 5, price: i * 1000, yearly_price: i * 10000, featured_enabled: i > 1, verified_badge_enabled: i > 1, accessory_limit: 10, staff_limit: 2, billing_cycle: "monthly", sort_order: i }));
const stores = Array.from({ length: 12 }, (_, i) => ({ id: id(100 + i), name: `Showcase Store ${i + 1}`, slug: `showcase-store-${i + 1}`, package_slug: i < 6 ? "diamond" : "gold", package: plans[i < 6 ? 3 : 2], subscription_status: "active", subscription_end_date: "2099-01-01T00:00:00Z", status: "active", public_status: "published", is_verified: false, location: "New Road, Kathmandu", description: "Local phones and helpful service.", theme_slug: "basic", used_phone_count: 2 }));
const phone = (store, n = 1) => ({ id: id(1000 + Number(store.id.slice(-3)) * 10 + n), title: `Used phone ${store.name} ${n}`, store_id: store.id, category: "mobile", condition: "used", price: 23000 + n, stock: 1, status: "active", images: ["/marketplace/iphone.jpg"], source_type: "store_product", created_at: "2026-01-01T00:00:00Z" });
let seedIndex = -1, lastSeed, offline = false, settings = null, rejectSave = false;
const calls = [], activations = [], pageErrors = [];
const user = { id: id(900), email: "marketplace-admin@example.test", role: "authenticated", aud: "authenticated", app_metadata: { provider: "email" }, user_metadata: {}, email_confirmed_at: "2026-01-01T00:00:00Z" };
const token = `${Buffer.from('{"alg":"HS256"}').toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 7200, role: "authenticated" })).toString("base64url")}.fixture`;
console.log("Launching Chrome");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
await context.addInitScript(({ user, token }) => localStorage.setItem("sb-tvgmnjuexdgtgtqhrjok-auth-token", JSON.stringify({ user, access_token: token, refresh_token: "fixture", token_type: "bearer", expires_at: Math.floor(Date.now() / 1000) + 7200 })), { user, token });
await context.route("**/*", async route => {
  const req = route.request(), url = new URL(req.url());
  if (url.origin === new URL(base).origin) return route.continue();
  if (!url.hostname.endsWith("supabase.co")) return route.abort();
  const single = req.headers().accept?.includes("vnd.pgrst.object"), table = url.pathname.split("/").at(-1);
  const reply = (data, status = 200) => route.fulfill({ status, contentType: "application/json", body: req.method() === "HEAD" ? "" : JSON.stringify(data), headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range", "content-range": `0-0/${Array.isArray(data) ? data.length : 1}` } });
  const rows = data => reply(single ? data[0] ?? null : data);
  if (req.method() === "OPTIONS") return reply({});
  if (url.pathname.includes("/auth/v1/user")) return reply(user);
  if (url.pathname.includes("/auth/v1/token")) return reply({ user, access_token: token, refresh_token: "fixture", expires_in: 7200, token_type: "bearer" });
  if (table === "get_marketplace_storefronts") {
    const body = req.postDataJSON(); calls.push(body); assert.equal(body.p_limit, 4);
    if (offline) return reply({ message: "Fixture showcase offline" }, 503);
    if (body.p_seed !== lastSeed) { lastSeed = body.p_seed; seedIndex++; }
    const selection = pool => Array.from({ length: 4 }, (_, i) => pool[(seedIndex + i) % pool.length]);
    const diamond = selection(stores.slice(0, 6)), gold = selection(stores.slice(6));
    return reply({ diamond, gold, used_phone_stores: [diamond[0], gold[0]].map(store => ({ store, total: 2, listings: [phone(store), phone(store, 2)] })), counts: { diamond: 6, gold: 6, used_phone_stores: 12 } });
  }
  if (table === "app_settings") {
    if (req.method() === "POST") { if (rejectSave) return reply({ message: "Fixture save denied" }, 403); const data = req.postDataJSON(); settings = (Array.isArray(data) ? data[0] : data).value; return rows([{ key: "marketplace_settings", value: settings }]); }
    return rows(settings ? [{ key: "marketplace_settings", value: settings }] : []);
  }
  if (table === "admin_set_store_subscription") { activations.push(req.postDataJSON()); return reply(req.postDataJSON().p_store_id); }
  if (table === "user_roles") return rows([{ role: "suadmin" }]);
  if (table === "profiles") return rows([{ id: user.id, display_name: "Marketplace Admin" }]);
  if (table === "store_packages") return rows(plans);
  if (table === "stores") { const value = url.searchParams.get("id"); return rows(value?.startsWith("eq.") ? stores.filter(store => `eq.${store.id}` === value) : stores); }
  if (table === "public_marketplace_items") return rows([]);
  return rows([]);
});
const page = await context.newPage();
page.setDefaultTimeout(30_000); page.setDefaultNavigationTimeout(90_000);
page.on("pageerror", error => pageErrors.push(error.message));
try {
  await page.goto(base + "/marketplace", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Local stores. Better phones. Smarter deals." }).waitFor();
  const diamond = page.getByTestId("marketplace-diamond"), gold = page.getByTestId("marketplace-gold");
  await diamond.locator("[data-store-id]").first().waitFor();
  assert.equal(await diamond.locator("[data-store-id]").count(), 4);
  assert.equal(await gold.locator("[data-store-id]").count(), 4);
  const before = await diamond.locator("[data-store-id]").first().getAttribute("data-store-id");
  await page.getByRole("button", { name: "Show other stores" }).click();
  await page.waitForFunction(id => document.querySelector('[data-testid="marketplace-diamond"] [data-store-id]')?.getAttribute("data-store-id") !== id, before);
  assert.equal(await page.getByRole("button", { name: "Pause rotation" }).count(), 0, "reduced motion prevents automatic rotation");
  for (const theme of ["light", "dark"]) {
    await page.evaluate(theme => { document.documentElement.classList.toggle("dark", theme === "dark"); localStorage.setItem("theme", theme); }, theme);
    for (const width of [375, 414, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${theme} fits ${width}`);
      if ([375, 1440].includes(width)) await page.screenshot({ path: `${output}/${theme}-${width}.png`, fullPage: true });
    }
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Pause rotation" }).click();
  await page.getByRole("heading", { level: 1 }).click();
  await page.clock.install();
  const pausedCalls = calls.length;
  await page.clock.fastForward(16_000);
  assert.equal(calls.length, pausedCalls, "manual pause stops rotation");
  await page.getByRole("button", { name: "Resume rotation" }).click();
  await page.getByRole("heading", { level: 1 }).click();
  await page.clock.fastForward(16_000);
  await page.waitForFunction(() => !document.querySelector('button:disabled')?.textContent?.includes("Show other stores"));
  assert.ok(calls.length > pausedCalls, "automatic rotation fetches another selection");
  await page.clock.resume();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const storeLink = page.getByTestId("marketplace-used-stores").getByRole("link", { name: "View 2 phones" }).first();
  assert.ok((await storeLink.getAttribute("href")).includes("category=used&store="));
  await storeLink.click();
  await page.waitForURL("**/marketplace?category=used&store=*");
  await diamond.waitFor({ state: "hidden" });
  assert.equal(await diamond.count(), 0, "store filters keep discovery out of scoped results");
  console.log("PASS four slots per tier, rotation/pause/reduced motion, store-scoped links, light/dark at five widths");
  offline = true;
  await page.goto(base + "/marketplace", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Store highlights are unavailable" }).waitFor();
  offline = false;
  await page.getByRole("button", { name: "Retry store highlights" }).click();
  await diamond.locator("[data-store-id]").first().waitFor();
  console.log("PASS honest outage and immediate retry");
  await page.goto(base + "/suadmin/settings", { waitUntil: "domcontentloaded" });
  await page.getByRole("tab", { name: "Marketplace", exact: true }).click();
  await page.getByLabel("Slogan", { exact: true }).fill("Your next phone starts here.");
  rejectSave = true;
  await page.getByRole("button", { name: "Save marketplace settings" }).click();
  await page.getByText("Fixture save denied", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Slogan", { exact: true }).inputValue(), "Your next phone starts here.");
  rejectSave = false;
  await page.getByRole("button", { name: "Save marketplace settings" }).click();
  await page.getByText("Marketplace settings saved", { exact: true }).waitFor();
  await page.goto(base + "/marketplace", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Your next phone starts here." }).waitFor();
  await page.goto(base + "/suadmin/subscriptions?store=" + stores[0].id, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Activate or manage a store subscription" }).waitFor();
  await page.getByLabel("Reason for change").fill("Approved promotional membership");
  await page.getByRole("button", { name: "Update store subscription" }).click();
  await page.getByText("Store subscription updated", { exact: true }).waitFor();
  assert.equal(activations.length, 1);
  assert.equal(activations[0].p_store_id, stores[0].id);
  assert.equal(activations[0].p_reason, "Approved promotional membership");
  assert.equal(pageErrors.length, 0, pageErrors.join("\n"));
  console.log("PASS admin banner save/rejection, public persistence, audited activation RPC");
} catch (error) {
  await page.screenshot({ path: `${output}/failure.png` }).catch(() => {});
  await writeFile(`${output}/failure.json`, JSON.stringify({ url: page.url(), pageErrors, body: await page.locator("body").innerText().catch(() => "") }, null, 2));
  throw error;
} finally { await browser.close(); if (server) server.kill(); }
