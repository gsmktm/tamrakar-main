import { formatNprPrice, parseNprPrice } from './productCatalogNormalization';

export interface ProductEditorValues {
  name: string; slug: string; price: string; category: string; brand: string; series: string;
  image: string; images: string; highlights: string; specs: string; description: string;
  source_url: string; source_site: string; featured: boolean; in_stock: boolean;
  store_id: string; video_url: string;
}
export function productMediaUrl(value: string) {
  if (!value) return null;
  if (/^\/(?!\/)/.test(value)) return value;
  try { const url = new URL(value); if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return value; } catch { /* Validate below. */ }
  throw new Error('Use a valid http(s) URL or a site-relative image path.');
}
export function buildProductPayload(values: ProductEditorValues) {
  const name = values.name.trim();
  const category = values.category.trim();
  const slug = (values.slug.trim() || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!name || !category || !slug) throw new Error('Product name, category and a valid slug are required.');
  const price = parseNprPrice(values.price);
  const images = [...new Set(values.images.split(',').map(x => x.trim()).filter(Boolean))];
  images.forEach(productMediaUrl);
  const image = productMediaUrl(values.image.trim() || images[0] || '');
  let specs = null;
  if (values.specs.trim()) {
    try { specs = JSON.parse(values.specs); } catch { throw new Error('Specifications must be a JSON object, for example {"ram":"8GB"}.'); }
    if (!specs || typeof specs !== 'object' || Array.isArray(specs)) throw new Error('Specifications must be a JSON object.');
  }
  const brand = values.brand.trim();
  const description = values.description.trim();
  if (values.in_stock && (!image || !brand || !description)) throw new Error('Add a brand, description and image before marking this product in stock, or switch In Stock off.');
  if (values.video_url.trim() && !/^https?:\/\//i.test(values.video_url.trim())) throw new Error("Video URL must use http or https.");
  return {
    name, slug, category, price: formatNprPrice(price), price_value: price,
    brand: brand || null, series: values.series.trim() || null, image,
    images: images.length ? images : null,
    highlights: values.highlights.split('\n').map(x => x.trim()).filter(Boolean),
    specs, description: description || null,
    source_url: productMediaUrl(values.source_url.trim()), source_site: values.source_site.trim() || null,
    featured: values.featured, in_stock: values.in_stock,
    store_id: !values.store_id || values.store_id === 'none' ? null : values.store_id,
    ...(values.video_url.trim() ? {video_url: productMediaUrl(values.video_url.trim())} : {}),
  };
}
export function productSortColumn(key: string) {
  if (key === 'sn') return 'created_at';
  if (key === 'price') return 'price_value';
  return ['name', 'category', 'brand', 'store_id', 'created_at', 'featured', 'in_stock'].includes(key) ? key : 'created_at';
}
export function escapeProductSearch(value: string) { return value.trim().replace(/[\\%_]/g, '\\$&'); }
export function assertAffectedProducts(rows: {id: string}[] | null, ids: string[]) {
  if (!rows || rows.length !== ids.length || ids.some(id => !rows.some(row => row.id === id)))
    throw new Error('Not all selected products were changed. Refresh the catalog and check your permissions before retrying.');
}
