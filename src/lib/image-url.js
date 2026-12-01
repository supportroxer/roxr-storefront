const fallback = '/images/placeholder.svg';
const localPhotos = {
  'photo-1523398002811-999ca8dec234': '/images/campaign/look-men.webp',
  'photo-1529139574466-a303027c1d8b': '/images/campaign/look-women.webp',
  'photo-1539109136881-3be0616acf4b': '/images/categories/women-hero-ai.webp',
  'photo-1521572163474-6864f9cf17ab': '/images/categories/men-core-tee.webp',
  'photo-1625910513413-5fc45e1a40b5': '/images/categories/men-polo.webp',
};
export function localImage(value) {
  const src = String(value || '');
  const id = src.match(/photo-[\w-]+/)?.[0];
  if (id && (src.startsWith('photo-') || /(?:^|\/)images\.unsplash\.com\//i.test(src))) return localPhotos[id] || fallback;
  return /^(https?:|\/|data:|blob:)/i.test(src) ? src : fallback;
}
