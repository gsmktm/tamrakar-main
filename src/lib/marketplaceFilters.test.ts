import { describe, expect, it } from 'vitest';
import { marketplacePage, marketplacePriceRange, marketplaceSearchFilter } from './marketplaceFilters';
import { isDemoStore } from './storeAuthenticity';
import { getPublicStorePath } from './storeRoutes';

describe('marketplace routes and filters', () => {
  it.each(['-1', 'NaN', 'Infinity', '2.4', '0', null])('bounds page %s', value => expect(marketplacePage(value)).toBe(1));
  it('normalizes price bounds without NaN, negatives or reversed ranges', () => {
    expect(marketplacePriceRange('n/a', null)).toEqual([0, 1000000]);
    expect(marketplacePriceRange('500', '100')).toEqual([100, 500]);
    expect(marketplacePriceRange('-10', '2000000')).toEqual([0, 1000000]);
  });
  it('quotes OR search values and treats wildcard characters literally', () => {
    const search = marketplaceSearchFilter('phone),status.eq.draft%_');
    expect(search).toContain('title.ilike."%phone),status.eq.draft');
    expect(search).toContain('\\\\%\\\\_%"');
    expect(search.split('ilike.')).toHaveLength(6);
  });
  it('excludes known demo identities without guessing that real businesses are fake', () => {
    expect(isDemoStore({ slug: 'demo-store-0082' })).toBe(true);
    expect(isDemoStore({ seo_slug: 'tamrakar-demo-store' })).toBe(true);
    expect(isDemoStore({ name: 'Demo Store 0082 - New Road' })).toBe(true);
    expect(isDemoStore({ name: 'Easy Mobile Care', slug: 'easy-mobile-care' })).toBe(false);
    expect(isDemoStore({ name: 'Demo Electronics', slug: 'demo-electronics' })).toBe(false);
  });
  it('encodes route segments instead of creating nested routes', () => {
    expect(getPublicStorePath({ slug: 'phone/shop' })).toBe('/stores/phone%2Fshop');
    expect(getPublicStorePath({})).toBe('/stores');
  });
});
