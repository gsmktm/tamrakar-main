/** Browser fixtures only: every remote request is intercepted. No real seller writes. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = process.env.MARKETPLACE_BASE_URL || 'http://localhost:8080';
const output = '.tmp/store-marketplace-validation';
await mkdir(output, { recursive: true });
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stores = [
  { id: uuid(101), name: 'Registered Store', slug: 'registered-store', location: 'New Road, Kathmandu', services: ['Mobile sales'], status: 'active', public_status: 'published', package_slug: 'free', subscription_status: 'inactive', is_verified: false },
  { id: uuid(102), name: 'Demo Store 0082 - New Road', slug: 'demo-store-0082', status: 'active', public_status: 'published', package_slug: 'diamond', subscription_status: 'active', is_verified: true },
  { id: uuid(103), name: 'Private draft shop', slug: 'private-draft-shop', status: 'active', public_status: 'draft' },
];
const listings = Array.from({ length: 26 }, (_, i) => ({
  id: uuid(i + 1), source_type: 'store_product', store_id: uuid(101), store_name: 'Registered Store', store_slug: 'registered-store',
  title: `Fixture Phone ${String(i + 1).padStart(2, '0')}`, brand: 'Apple', model: 'Fixture', category: 'mobile', condition: i % 2 ? 'used' : 'new',
  price: 1000 * (i + 1), stock: 3, status: 'active', created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z',
  images: ['/marketplace/iphone.jpg'], description: 'Fixture device for route checks', location: 'New Road', created_by: uuid(901),
}));
let offlineStores = false, offlineListings = false;
const reads = [], errors = [], mutations = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
await context.route('**/*', async route => {
  const req = route.request(), url = new URL(req.url());
  if (url.origin === new URL(base).origin) return route.continue();
  if (!url.hostname.endsWith('supabase.co')) return route.abort();
  const reply = (data, status = 200, total = Array.isArray(data) ? data.length : 1) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data), headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-range': `0-${Math.max(0, total - 1)}/${total}` } });
  if (req.method() === 'OPTIONS') return reply({});
  if (url.pathname.includes('/auth/')) return reply({ user: null });
  const table = url.pathname.split('/').at(-1);
  const single = req.headers().accept?.includes('vnd.pgrst.object');
  if (req.method() !== 'GET' && req.method() !== 'HEAD') { mutations.push(url.pathname); return reply({ message: 'Fixture rejects writes' }, 403); }
  if (table === 'stores') {
    if (offlineStores) return reply({ message: 'Fixture store outage' }, 503);
    let result = stores;
    const id = url.searchParams.get('id');
    const slug = url.searchParams.get('or')?.match(/(?:^|,)slug\.eq\.([^,)]+)/)?.[1];
    if (id) result = result.filter(s => `eq.${s.id}` === id);
    if (slug) result = result.filter(s => s.slug === slug);
    if (url.searchParams.get('public_status') === 'eq.published') result = result.filter(s => s.public_status === 'published');
    return reply(single ? result[0] ?? null : result);
  }
  if (table === 'public_marketplace_items') {
    reads.push(url.search);
    if (offlineListings) return reply({ message: 'Fixture listing outage' }, 503);
    let result = [...listings];
    for (const key of ['id', 'store_id', 'condition']) {
      const value = url.searchParams.get(key);
      if (value?.startsWith('eq.')) result = result.filter(item => `eq.${item[key]}` === value);
      if (key === 'condition' && value?.startsWith('in.')) result = result.filter(item => item.condition !== 'new');
    }
    const min = url.searchParams.get('price')?.startsWith('gte.') ? Number(url.searchParams.get('price').slice(4)) : 0;
    result = result.filter(item => item.price >= min);
    const search = url.searchParams.getAll('or').find(value => value.includes('title.ilike.'))?.match(/title\.ilike\."%([^%]*)%"/)?.[1];
    if (search) result = result.filter(item => item.title.toLowerCase().includes(search.toLowerCase()));
    if (url.searchParams.get('order')?.startsWith('price.desc')) result.sort((a, b) => b.price - a.price);
    const count = result.length, offset = Number(url.searchParams.get('offset') || 0), limit = Number(url.searchParams.get('limit') || 1000);
    return reply(single ? result[0] ?? null : result.slice(offset, offset + limit), 200, count);
  }
  return reply(single ? null : []);
});
const page = await context.newPage();
page.setDefaultTimeout(30000); page.setDefaultNavigationTimeout(90000);
page.on('pageerror', error => errors.push(error.message));
async function screenshot(name, width) {
  await page.setViewportSize({ width, height: 1000 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${name} fits ${width}px`);
  await page.screenshot({ path: `${output}/${name}-${width}.png`, fullPage: true });
}
try {
  await page.goto(`${base}/stores`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Easy Mobile Care', exact: true }).waitFor();
  assert.equal(await page.getByRole('heading', { name: /Demo Store|Private draft/ }).count(), 0);
  await page.getByRole('searchbox', { name: 'Search stores' }).fill('55');
  await page.getByText('1 stores found', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'View store', exact: true }).click();
  await page.getByRole('heading', { name: 'Easy Mobile Care', exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Call 9801045143', exact: true }).getAttribute('href'), 'tel:9801045143');
  assert.equal(await page.getByRole('link', { name: 'View source', exact: true }).getAttribute('href'), 'https://easymobilecare.com/?page_id=39');
  await screenshot('store-profile', 1440); await screenshot('store-profile', 375);
  await page.getByRole('link', { name: 'All stores', exact: true }).click();
  await page.getByRole('heading', { name: 'Evani Store', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Filter by service & location', exact: true }).click();
  await page.getByRole('combobox', { name: 'Service', exact: true }).selectOption('repair');
  await page.getByText('3 stores found', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await page.getByRole('button', { name: 'Hide filters', exact: true }).click();
  await screenshot('stores', 375); await screenshot('stores', 1440);
  console.log('PASS sourced store search, profile, contact, source links and responsive layouts');

  offlineStores = true;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText(/The live directory is unavailable/).waitFor();
  await page.getByRole('heading', { name: 'IMS Care – Samsung', exact: true }).waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Registered Store', exact: true }).count(), 0);
  offlineStores = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await page.getByRole('heading', { name: 'Registered Store', exact: true }).waitFor();
  await page.goto(`${base}/stores/demo-store-0082`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Store Not Found', exact: true }).waitFor();
  console.log('PASS honest outage fallback and demo detail exclusion');

  await page.goto(`${base}/marketplace?category=used`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: 'View Fixture Phone 02', exact: true }).waitFor();
  assert.ok(reads.some(query => new URLSearchParams(query).get('condition')?.startsWith('in.')));
  assert.equal(await page.getByRole('link', { name: 'View Fixture Phone 01', exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Clear Filters', exact: true }).click();
  await page.getByRole('link', { name: 'View Fixture Phone 01', exact: true }).waitFor();
  assert.equal(new URL(page.url()).search, '');
  await page.getByRole('button', { name: 'Go to next page' }).click();
  await page.getByRole('link', { name: 'View Fixture Phone 13', exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('page'), '2');
  await page.goBack(); await page.getByRole('link', { name: 'View Fixture Phone 01', exact: true }).waitFor();
  const search = page.getByPlaceholder('Search iPhones, MacBooks, Samsung...');
  await search.fill('26'); await page.getByRole('link', { name: 'View Fixture Phone 26', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Clear Filters', exact: true }).click();
  await page.getByRole('link', { name: 'View Fixture Phone 01', exact: true }).waitFor();
  await screenshot('marketplace', 1440); await screenshot('marketplace', 375);
  console.log('PASS used category, clear filters, pagination, search and browser history');

  await page.goto(`${base}/marketplace?store=missing-store`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'No listings found', exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'View Fixture Phone 01', exact: true }).count(), 0);
  offlineListings = true;
  await page.goto(`${base}/marketplace`, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Marketplace could not load', exact: true }).waitFor();
  offlineListings = false;
  await page.getByRole('button', { name: 'Retry listings', exact: true }).click();
  await page.getByRole('link', { name: 'View Fixture Phone 01', exact: true }).waitFor();
  const firstCard = page.getByRole('link', { name: 'View Fixture Phone 01', exact: true });
  await firstCard.getByRole('button', { name: 'Add to cart', exact: true }).press('Enter');
  assert.equal(new URL(page.url()).pathname, '/marketplace', 'nested cart button must not navigate the card');
  await firstCard.press('Enter');
  await page.waitForURL(`**/marketplace/listing/${uuid(1)}`);
  await page.getByRole('heading', { name: 'Fixture Phone 01', exact: true, level: 1 }).waitFor();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await page.getByText(/added to cart/i).first().waitFor();
  assert.equal(errors.length, 0, errors.join('\n'));
  assert.equal(mutations.filter(url => !url.includes('/rpc/')).length, 0, mutations.join('\n'));
  console.log('PASS unknown-store isolation, listing outage/retry, detail route and cart');
} catch (error) {
  await page.screenshot({ path: `${output}/failure.png` }).catch(() => {});
  await writeFile(`${output}/failure.txt`, JSON.stringify({ url: page.url(), errors, reads, mutations, body: await page.locator('body').innerText() }, null, 2));
  throw error;
} finally { await browser.close(); }
