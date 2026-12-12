// Business-owned sources checked 2026-11-16. No ownership, paid plan or platform verification is implied.
export const VERIFIED_STORE_REFERENCES = [
  {
    id: 'easy-mobile-care', slug: 'easy-mobile-care', name: 'Easy Mobile Care',
    floor: '5th', shop_no: '55', phone: '9801045143',
    website: 'https://easymobilecare.com/',
    directory_source_url: 'https://easymobilecare.com/?page_id=39',
    description: 'Mobile phone repair, including screen and water-damage service.',
    services: ['Repair'],
  },
  {
    id: 'ims-care-samsung', slug: 'ims-care-samsung', name: 'IMS Care – Samsung',
    phone: '015367258', website: 'https://imsgroup.com.np/venture/ims-care-samsung',
    directory_source_url: 'https://imsgroup.com.np/venture/ims-care-samsung',
    description: 'Samsung mobile phone service centre operated by IMS Group. Confirm the service floor when calling.',
    services: ['Samsung repair'],
  },
  {
    id: 'evani-store', slug: 'evani-store', name: 'Evani Store',
    floor: 'Ground', shop_no: '1 KA', phone: '014266363',
    website: 'https://evanistore.com/', directory_source_url: 'https://evanistore.com/',
    description: 'Mobile sales, device repairs, accessories and exchange services.',
    services: ['Mobile sales', 'Repair', 'Accessories', 'Exchange'],
  },
].map(store => ({
  ...store, location: 'Tamrakar Complex, New Road, Kathmandu',
  complex_zone: 'inside', status: 'active', public_status: 'published',
  package_slug: 'free', subscription_status: 'inactive',
  is_verified: false, is_featured: false, reference_only: true,
  directory_checked_at: '2026-11-16',
}));
