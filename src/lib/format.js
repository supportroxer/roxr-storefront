// Shared paise -> rupees formatting (single definition; admin, confirmation
// page and storefront cards all format money the same way).
export const formatPaise = (value) => `₹${(Number(value || 0) / 100).toLocaleString('en-IN')}`;
