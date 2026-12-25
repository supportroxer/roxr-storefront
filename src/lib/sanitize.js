// Values from Supabase and localStorage are untrusted at the HTML boundary.
export const escapeHtml = value =>
  String(value ?? '').replace(
    /[&<>"']/g,
    char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
  );

// Inline style attributes need a stricter check than HTML escaping.
export const safeColor = (value, fallback = '#171715') => {
  const color = String(value ?? '');
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
};

// Blocks javascript:/data: URLs from reaching src attributes via stored records.
export const safeImageUrl = value => {
  const url = String(value ?? '');
  return /^(https?:\/\/(?!\/)|\/(?!\/)|blob:)/i.test(url) ? url : '';
};
