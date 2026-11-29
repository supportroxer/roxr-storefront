// One resolver for stored image references: Supabase Storage paths, absolute URLs
// and legacy Unsplash photo ids.
export function imageUrl(value, width = 1200) {
  const id = String(value ?? '');
  if (id.startsWith('storage:')) {
    const base = import.meta.env?.VITE_SUPABASE_URL;
    return base ? `${base}/storage/v1/object/public/${id.slice(8)}` : '';
  }
  const safeId = id === 'photo-1625910513413-5fc45e1a40b5' ? 'photo-1521572163474-6864f9cf17ab' : id;
  if (/^(https?:\/\/|\/(?!\/)|blob:)/i.test(safeId)) return safeId;
  return `https://images.unsplash.com/${encodeURIComponent(safeId)}?auto=format&fit=crop&w=${width}&q=90`;
}
