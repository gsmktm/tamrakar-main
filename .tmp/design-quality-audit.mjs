import { chromium } from 'playwright';
import AxeBuilder from '/tmp/tamrakar-image-tools/node_modules/@axe-core/playwright/dist/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const directory = '.tmp/marketplace-pages-preview';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'light' });
await context.route('**/*', async route => {
  const request = route.request();
  const url = new URL(request.url());
  if (url.hostname.endsWith('supabase.co')) return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"Offline preview audit"}' });
  if (!['localhost', '127.0.0.1'].includes(url.hostname) && !['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.abort();
  return route.continue();
});
const paths = ['/', '/products', '/stores', '/repair', '/marketplace', '/auth', '/contact-us', '/stores/pricing', '/pre-book', '/compare', '/brands', '/map'];
const results = [];
const widths = process.env.AUDIT_WIDTHS?.split(',').map(Number) || [320, 375, 768, 1440];
const routes = process.env.AUDIT_ROUTES?.split(',') || paths;
for (const width of widths) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: width > 768 ? 960 : 812 });
  for (const path of routes) {
    const errors = [];
    const onError = error => errors.push(error.message);
    page.on('pageerror', onError);
    try {
      await page.goto(`http://localhost:8080${path}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('h1', { timeout: 15000 });
      await page.waitForTimeout(800);
      const layout = await page.evaluate(() => {
        const overflows = [...document.querySelectorAll('body *')].filter(element => {
          const box = element.getBoundingClientRect();
          if (box.width < 1 || box.right <= innerWidth + 1) return false;
          let parent = element.parentElement;
          while (parent && parent !== document.body) {
            if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(parent).overflowX)) return false;
            parent = parent.parentElement;
          }
          return true;
        }).slice(0, 12).map(element => ({ selector: `${element.tagName}.${element.className}`, right: element.getBoundingClientRect().right, text: element.textContent?.slice(0, 100) }));
        return { url: location.pathname, title: document.querySelector('h1')?.textContent, documentWidth: document.documentElement.scrollWidth, overflows, mainCount: document.querySelectorAll('main').length };
      });
      let violations = [];
      if ([375,1440].includes(width)) {
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        violations = axe.violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary, html: n.html })) }));
      }
      if ([375,1440].includes(width) && ['/', '/products', '/stores', '/repair', '/auth', '/marketplace'].includes(path)) await page.screenshot({ path: `${directory}/${path === '/' ? 'home' : path.slice(1)}-${width}.png`, fullPage: false });
      const result = { path, width, ...layout, errors, violations };
      results.push(result);
      console.log(JSON.stringify({ path, width, overflow: layout.documentWidth > width, errors, violations: violations.map(v => ({ id: v.id, count: v.nodes.length })) }));
      await writeFile(`${directory}/audit-results.json`, JSON.stringify(results, null, 2));
    } catch (error) { results.push({ path, width, error: String(error), errors }); console.log(JSON.stringify({ path, width, error: String(error) })); }
    page.off('pageerror', onError);
  }
  await page.close();
}
await writeFile(`${directory}/audit-results.json`, JSON.stringify(results, null, 2));
await browser.close();
