// Single source of truth for collection routes: /collections/<slug>.
// Each slug maps to the PLP state (gender collection or tag filter) that
// app.js applies. Used by the router, header, category cards and looks so
// every entry point lands on the same page with the same products.
export const COLLECTIONS = {
  all: { kind: 'filter', filter: 'All', title: 'Shop All' },
  men: { kind: 'gender', gender: 'Men', category: 'All', title: "Men's Collection" },
  women: { kind: 'gender', gender: 'Women', category: 'All', title: "Women's Collection" },
  oversized: { kind: 'filter', filter: 'Oversized', title: 'Oversized' },
  'french-terry': { kind: 'filter', filter: 'French terry', title: 'French Terry' },
  polo: { kind: 'filter', filter: 'Polo', title: 'Polo' },
  'core-tee': { kind: 'filter', filter: 'CORE TEE', title: 'Round Neck' },
  'crop-top': { kind: 'filter', filter: 'Crop', title: 'Crop Tops' },
  hoodies: { kind: 'gender', gender: 'Men', category: 'Hoodie', title: 'Hoodies' },
  'drop-shoulder': { kind: 'gender', gender: 'Men', category: 'Drop Shoulder', title: 'Drop Shoulder' },
  'women-drop-shoulder': { kind: 'gender', gender: 'Women', category: 'Drop Shoulder', title: 'Drop Shoulder' },
  'acid-wash': { kind: 'gender', gender: 'Men', category: 'Acid Wash', title: 'Acid Wash' },
  'women-core-tee': { kind: 'gender', gender: 'Women', category: 'CORE TEE', title: 'Round Neck' },
  'women-oversized': { kind: 'gender', gender: 'Women', category: 'OVERSIZED', title: 'Oversized' },
  'women-crop-top': { kind: 'gender', gender: 'Women', category: 'CROP TOP', title: 'Crop Top' },
  sweatshirts: { kind: 'gender', gender: 'Men', category: 'Hoodie', title: 'Sweatshirts' },
  jackets: { kind: 'filter', filter: 'Men', title: 'Jackets' },
};

export const collectionSlug = (slug) => (Object.hasOwn(COLLECTIONS, slug) ? slug : null);

export const slugForFilter = (filter) => {
  const entry = Object.entries(COLLECTIONS).find(([, c]) => c.filter === filter || c.gender === filter);
  return entry?.[0] || String(filter || 'all').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'all';
};

export const slugForGenderCategory = (gender, category) => {
  if (category && category !== 'All') {
    const entry = Object.entries(COLLECTIONS).find(([, c]) => c.kind === 'gender' && c.gender === gender && c.category === category);
    if (entry) return entry[0];
  }
  return gender === 'Women' ? 'women' : 'men';
};
