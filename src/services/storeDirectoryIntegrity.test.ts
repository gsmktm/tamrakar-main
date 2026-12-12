import { beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], error: null as Error | null, calls: [] as unknown[][] }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  let single = false;
  const query: Record<string, unknown> = {};
  for (const method of ['select', 'eq', 'or', 'order']) query[method] = (...args: unknown[]) => { state.calls.push([method, ...args]); return query; };
  query.maybeSingle = () => { single = true; return query; };
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve(resolve({ data: state.error ? null : single ? state.rows[0] ?? null : state.rows, error: state.error }));
  return query;
} } }));
import { storeDirectoryService } from './storeDirectoryService';
beforeEach(() => { state.rows = []; state.error = null; state.calls = []; });
describe('real public store directory', () => {
  it('adds only sourced reference profiles without invented verification or subscriptions', async () => {
    const result = await storeDirectoryService.getStoresForDirectory();
    expect(result.data.map(s => s.name).sort()).toEqual(['Easy Mobile Care', 'Evani Store', 'IMS Care – Samsung']);
    expect(result.data.every(s => s.reference_only && s.directory_source_url?.startsWith('https://') && !s.is_verified && s.package_slug === 'free')).toBe(true);
  });
  it('removes seeded demos and unpublished records even if a backend returns them', async () => {
    state.rows = [
      { id: '1', name: 'Demo Store 0082 - New Road', slug: 'demo-store-0082', status: 'active', public_status: 'published' },
      { id: '2', name: 'Draft shop', slug: 'draft-shop', status: 'active', public_status: 'draft' },
      { id: '3', name: 'Registered shop', slug: 'registered-shop', status: 'active', public_status: 'published' },
    ];
    const result = await storeDirectoryService.getStoresForDirectory();
    expect(result.data.map(s => s.name)).toContain('Registered shop');
    expect(result.data.map(s => s.name)).not.toContain('Draft shop');
    expect(result.data.some(s => s.name.startsWith('Demo'))).toBe(false);
  });
  it('keeps publication filters during failures and uses references honestly', async () => {
    state.error = new Error('relationship missing');
    const result = await storeDirectoryService.getStoresForDirectory({ service: 'repair', limit: 1 });
    expect(result.isFallback).toBe(true); expect(result.count).toBe(3); expect(result.data).toHaveLength(1);
    expect(state.calls.filter(call => call[0] === 'eq' && call[1] === 'public_status')).toHaveLength(1);
  });
  it('resolves genuine reference routes and refuses demo detail routes', async () => {
    expect((await storeDirectoryService.getStoreByIdentifier({ type: 'slug', value: 'easy-mobile-care' }))?.name).toBe('Easy Mobile Care');
    state.rows = [{ id: 'demo', name: 'Tamrakar Demo Store', slug: 'tamrakar-demo-store', status: 'active', public_status: 'published' }];
    expect(await storeDirectoryService.getStoreByIdentifier({ type: 'slug', value: 'tamrakar-demo-store' })).toBeNull();
  });
  it('searches and paginates once after combining real records', async () => {
    const result = await storeDirectoryService.getStoresForDirectory({ search: '55', limit: 1 });
    expect(result.count).toBe(1); expect(result.data[0].name).toBe('Easy Mobile Care');
  });
});
