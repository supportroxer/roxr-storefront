// Known seed photographs are bundled so an unpopulated Storage bucket does not
// break the catalog. Newly uploaded images continue to use Supabase Storage.
const seedImages = new Set(['men-black-hoodie', 'men-cargo-joggers-ai', 'men-core-tee', 'men-graphic-tee', 'men-green-hoodie', 'men-hoodie', 'men-polo', 'men-street-fit', 'men-urban-tee', 'women-check-vest', 'women-classic-tee', 'women-crop-top', 'women-hero-ai', 'women-oversized-tee', 'women-polka-halter', 'women-ruffle-blouse', 'women-yellow-tie']);
const legacyPhotos = {
  'photo-1521572163474-6864f9cf17ab': 'men-core-tee',
  'photo-1625910513413-5fc45e1a40b5': 'men-polo',
  'photo-1529139574466-a303027c1d8b': 'women-oversized-tee',
  'photo-1523398002811-999ca8dec234': 'men-street-fit',
  'photo-1556821840-3a63f95609a7': 'men-black-hoodie',
  'photo-1503342217505-b0a15ec3261c': 'women-crop-top'
};
export function imageUrl(value) {
  const id = String(value ?? '');
  const seed = id.match(/^storage:product-images\/([a-z0-9-]+)\.(?:jpg|png)$/i);
  if (seed && seedImages.has(seed[1])) return `/images/categories/${seed[1]}.webp`;
  if (id.startsWith('storage:')) {
    const base = import.meta.env?.VITE_SUPABASE_URL;
    return base ? `${base}/storage/v1/object/public/${id.slice(8)}` : '';
  }
  const photo = id.match(/(?:^|\/)images\.unsplash\.com\/(photo-[\w-]+)|^(photo-[\w-]+)$/i);
  if (photo) return legacyPhotos[photo[1] || photo[2]] ? `/images/categories/${legacyPhotos[photo[1] || photo[2]]}.webp` : '/images/placeholder.svg';
  if (/^(https?:\/\/|\/(?!\/)|blob:)/i.test(id)) return id;
  return '/images/placeholder.svg';
}
