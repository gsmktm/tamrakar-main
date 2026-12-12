/** Festival admin journeys. Every backend request is mocked; no external writes. */
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium
  .launch({ channel: "chrome", headless: true })
  .catch(() => chromium.launch({ headless: true }));
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  timezoneId: "America/New_York",
  reducedMotion: "reduce",
});
const user = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "admin@example.test",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: { provider: "email" },
  user_metadata: { full_name: "Test admin" },
  email_confirmed_at: "2026-01-01T00:00:00Z",
};
const token = `${Buffer.from('{"alg":"HS256"}').toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 7200, role: "authenticated" })).toString("base64url")}.test-signature`;
await context.addInitScript(
  ({ user, token }) =>
    localStorage.setItem(
      "sb-tvgmnjuexdgtgtqhrjok-auth-token",
      JSON.stringify({
        access_token: token,
        refresh_token: "test-refresh",
        expires_at: Math.floor(Date.now() / 1000) + 7200,
        token_type: "bearer",
        user,
      }),
    ),
  { user, token },
);
let offers = [],
  failSave = true,
  failToggle = true;
const writes = [],
  errors = [];
await context.route("**/*", async (route) => {
  const r = route.request(),
    url = new URL(r.url()),
    single = r.headers().accept?.includes("vnd.pgrst.object");
  if (["localhost", "127.0.0.1"].includes(url.hostname))
    return route.continue();
  if (!url.hostname.endsWith("supabase.co")) return route.abort();
  const table = url.pathname.split("/").pop();
  const reply = (data, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  const rows = (data) => reply(single ? data[0] || null : data);
  if (url.pathname.includes("/auth/v1/user")) return reply(user);
  if (url.pathname.includes("/auth/v1/token"))
    return reply({
      user,
      access_token: token,
      refresh_token: "test-refresh",
      expires_in: 7200,
      token_type: "bearer",
    });
  if (table === "user_roles") return rows([{ role: "suadmin" }]);
  if (table === "profiles")
    return rows([
      { id: user.id, user_id: user.id, display_name: "Test admin" },
    ]);
  if (table === "festival_offers") {
    if (r.method() === "GET") return rows(offers.filter((o) => !o.deleted_at));
    const body = r.postDataJSON();
    writes.push({ method: r.method(), body });
    if (r.method() === "POST") {
      if (failSave) return reply({ message: "Test save rejected" }, 403);
      const offer = {
        ...body,
        id: "00000000-0000-4000-8000-000000000002",
        created_at: new Date().toISOString(),
      };
      offers.push(offer);
      return rows([offer]);
    }
    if (r.method() === "PATCH") {
      if (body.is_active === true && failToggle)
        return reply({ message: "Test activation rejected" }, 403);
      offers[0] = { ...offers[0], ...body };
      return rows([offers[0]]);
    }
  }
  return reply(single ? null : []);
});
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.setDefaultNavigationTimeout(90000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
try {
  await page.goto("http://127.0.0.1:8080/staffadmin/festival-offers", {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("button", { name: "Create New Offer" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Offer Title", { exact: true })
    .fill("Reviewed Tihar offer");
  await dialog
    .getByLabel("Image URL", { exact: true })
    .fill("/marketplace/hero.webp");
  await dialog.getByLabel("Link Destination", { exact: true }).fill("/deals");
  await dialog
    .getByLabel("Starts At", { exact: true })
    .fill("2099-10-23T12:00");
  await dialog.getByLabel("Ends At", { exact: true }).fill("2099-10-22T12:00");
  await dialog
    .getByRole("button", { name: "Create Offer", exact: true })
    .click();
  await page
    .getByText("End time must be after start time.", { exact: true })
    .waitFor();
  assert.equal(writes.length, 0);
  console.log("PASS invalid campaign schedules cannot be submitted");
  await dialog.getByLabel("Ends At", { exact: true }).fill("2099-10-24T12:00");
  await dialog
    .getByRole("button", { name: "Create Offer", exact: true })
    .click();
  await page
    .getByText("Failed to save festival offer", { exact: true })
    .waitFor();
  assert.equal(
    await dialog.getByLabel("Offer Title", { exact: true }).inputValue(),
    "Reviewed Tihar offer",
  );
  assert.equal(writes.length, 1);
  assert.equal(writes[0].body.starts_at, "2099-10-23T06:15:00.000Z");
  assert.equal(writes[0].body.is_active, false);
  assert.ok(!("id" in writes[0].body));
  console.log(
    "PASS rejected save preserves draft and Nepal schedule despite browser timezone",
  );
  failSave = false;
  await dialog
    .getByRole("button", { name: "Create Offer", exact: true })
    .click();
  await dialog.waitFor({ state: "hidden" });
  const row = page.getByRole("row").filter({ hasText: "Reviewed Tihar offer" });
  await row.waitFor();
  await row.getByRole("switch").click();
  await page
    .getByText("Failed to update offer status", { exact: true })
    .waitFor();
  assert.equal(offers[0].is_active, false);
  failToggle = false;
  await row.getByRole("switch").click();
  await page.getByText("Offer activated", { exact: true }).waitFor();
  assert.equal(offers[0].is_active, true);
  console.log("PASS activation requires confirmed successful write");
  await row.getByRole("button", { name: "Edit Reviewed Tihar offer" }).click();
  assert.equal(
    await dialog.getByLabel("Starts At", { exact: true }).inputValue(),
    "2099-10-23T12:00",
  );
  await dialog
    .getByLabel("Offer Title", { exact: true })
    .fill("Updated Tihar offer");
  await dialog
    .getByRole("button", { name: "Update Offer", exact: true })
    .click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(offers.length, 1);
  assert.equal(offers[0].title, "Updated Tihar offer");
  console.log("PASS editing preserves identity and round-trips Nepal time");
  await page
    .getByRole("button", { name: "Delete Updated Tihar offer" })
    .click();
  await page
    .getByRole("row")
    .filter({ hasText: "Updated Tihar offer" })
    .waitFor({ state: "hidden" });
  assert.ok(offers[0].deleted_at);
  assert.deepEqual(errors, []);
  console.log("PASS soft-deleted offers disappear from admin list");
  console.log("5 festival admin checks passed");
} finally {
  await browser.close();
}
