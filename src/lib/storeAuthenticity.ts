type StoreIdentity = { name?: string | null; slug?: string | null; seo_slug?: string | null };

// Exact identities used by the repository's demo-account and scale-test migrations.
export function isDemoStore(store: StoreIdentity) {
  return [store.slug, store.seo_slug].some(value => !!value && /^(?:demo-store-\d+|tamrakar-demo-store)$/i.test(value))
    || /^(?:Demo Store \d{4}(?: - .+)?|Tamrakar Demo Store)$/i.test(store.name?.trim() || '');
}
