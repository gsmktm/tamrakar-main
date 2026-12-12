#!/usr/bin/env node
/**
 * Route + UI audit for the storefront.
 *
 * Discovers static routes from src/routes/*.tsx, loads each one as a guest,
 * and records console errors, failed requests, horizontal overflow,
 * "undefined"/"NaN" leaks, broken images, default-coloured links and any CSS
 * custom properties that are referenced but never defined.
 *
 * Usage:
 *   node scripts/audit-routes.mjs                 # 1440px desktop pass
 *   node scripts/audit-routes.mjs --mobile        # adds a 390px pass
 *   AUDIT_BASE_URL=http://localhost:8080 node scripts/audit-routes.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { chromium } from "playwright";

const BASE = process.env.AUDIT_BASE_URL || "http://localhost:8080";
const WITH_MOBILE = process.argv.includes("--mobile");
const OUT_DIR = ".ai/audits";
const MAX_ROUTES = Number(process.env.AUDIT_MAX_ROUTES || 200);

function discoverRoutes() {
  const dir = "src/routes";
  const paths = new Set();
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".tsx"))) {
    const source = readFileSync(`${dir}/${file}`, "utf8");
    for (const match of source.matchAll(/\bpath\s*[=:]\s*"([^"]+)"/g)) {
      const raw = match[1];
      if (!raw.startsWith("/")) continue;
      if (/[*()]/.test(raw)) continue;
      paths.add(raw.replace(/\/+$/, "") || "/");
    }
  }
  return [...paths].sort();
}

// Dynamic routes are audited with a representative value so their not-found
// handling can be inspected like any other route.
function sampleDynamic(route) {
  return route.replace(/:([A-Za-z0-9_]+)/g, (_, name) =>
    /id$/i.test(name) ? "00000000-0000-0000-0000-000000000000" : "sample-value",
  );
}

const routes = discoverRoutes()
  .map(sampleDynamic)
  .filter((route) => !route.startsWith("/api/"))
  .slice(0, MAX_ROUTES);

mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true }).catch(() =>
  chromium.launch({ headless: true }),
);

const results = [];

async function auditRoute(route, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const failedRequests = [];
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(`console: ${message.text().slice(0, 300)}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().startsWith(BASE)) {
      failedRequests.push(`${response.status()} ${new URL(response.url()).pathname}`);
    }
  });

  const started = Date.now();
  let status = "NOT TESTED";
  let detail = "";
  try {
    const response = await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(900);
    status = response?.status() ?? 0;

    const probe = await page.evaluate(() => {
      const root = document.documentElement;
      const bodyText = document.body.innerText || "";
      const brokenImages = [...document.images]
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => (img.currentSrc || img.src).slice(0, 120))
        .slice(0, 5);
      const defaultLinks = [...document.querySelectorAll("a[href]")]
        .filter((link) => {
          const color = getComputedStyle(link).color;
          return color === "rgb(0, 0, 238)" || color === "rgb(0, 0, 255)";
        })
        .map((link) => `${link.getAttribute("href")}: ${(link.textContent || "").trim().slice(0, 40)}`)
        .slice(0, 8);
      const tokens = new Map();
      for (const sheet of [...document.styleSheets]) {
        let rules;
        try {
          rules = sheet.cssRules;
        } catch {
          continue;
        }
        for (const rule of [...(rules ?? [])]) {
          const text = rule.cssText || "";
          for (const match of text.matchAll(/var\(\s*(--[a-zA-Z0-9-_]+)/g)) {
            if (!tokens.has(match[1])) {
              tokens.set(match[1], getComputedStyle(root).getPropertyValue(match[1]).trim());
            }
          }
        }
      }
      const missingTokens = [...tokens.entries()]
        .filter(([, value]) => !value)
        .map(([name]) => name)
        .slice(0, 10);
      return {
        finalPath: `${location.pathname}${location.search}`,
        overflow: root.scrollWidth - window.innerWidth,
        bodyText,
        brokenImages,
        defaultLinks,
        missingTokens,
      };
    });

    const leakedValues = ["undefined", "NaN", "[object Object]"].filter((needle) =>
      new RegExp(`(^|[^A-Za-z])${needle.replace(/[[\]]/g, "\\$&")}([^A-Za-z]|$)`).test(
        probe.bodyText,
      ),
    );

    results.push({
      route,
      width,
      status,
      finalPath: probe.finalPath,
      redirected: probe.finalPath !== route,
      overflow: probe.overflow,
      consoleErrors: [...new Set(consoleErrors)].slice(0, 6),
      failedRequests: [...new Set(failedRequests)].slice(0, 6),
      brokenImages: probe.brokenImages,
      defaultLinks: probe.defaultLinks,
      missingTokens: probe.missingTokens,
      leakedValues,
      ms: Date.now() - started,
    });
    detail = `final=${probe.finalPath} overflow=${probe.overflow} console=${consoleErrors.length} failed=${failedRequests.length}`;
  } catch (error) {
    results.push({
      route,
      width,
      status: "ERROR",
      error: String(error).slice(0, 200),
      consoleErrors,
      failedRequests,
      ms: Date.now() - started,
    });
    detail = String(error).slice(0, 120);
  }

  console.log(`${width}px ${route} -> ${status} ${detail}`);
  await context.close();
}

for (const route of routes) {
  await auditRoute(route, 1440);
}
if (WITH_MOBILE) {
  for (const route of routes) {
    await auditRoute(route, 390);
  }
}

await browser.close();

const report = {
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  routesDiscovered: routes.length,
  passes: WITH_MOBILE ? [1440, 390] : [1440],
  summary: {
    errors: results.filter((r) => r.status === "ERROR").length,
    httpErrors: results.filter((r) => typeof r.status === "number" && r.status >= 400).length,
    overflow: results.filter((r) => r.overflow > 0).length,
    consoleErrors: results.filter((r) => r.consoleErrors?.length).length,
    failedRequests: results.filter((r) => r.failedRequests?.length).length,
    brokenImages: results.filter((r) => r.brokenImages?.length).length,
    defaultLinks: results.filter((r) => r.defaultLinks?.length).length,
    missingTokens: results.filter((r) => r.missingTokens?.length).length,
    leakedValues: results.filter((r) => r.leakedValues?.length).length,
  },
  routes: results.map((result) => ({ route: result.route, width: result.width })),
  results,
};

const outFile = `${OUT_DIR}/route-audit-${WITH_MOBILE ? "desktop-mobile" : "desktop"}.json`;
writeFileSync(outFile, JSON.stringify(report, null, 2));
console.log(`\nWrote ${outFile}`);
console.log(JSON.stringify(report.summary, null, 2));
