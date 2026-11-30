// UI visibility only. Server-side roles are enforced by admin_has_role() in SQL.
export const ADMIN_PAGES = [
  'dashboard',
  'products',
  'inventory',
  'orders',
  'customers',
  'coupons',
  'content',
  'settings',
  'support',
  'inbox',
  'newsletter',
  'admin-users',
  'audit',
  'security',
];

const managerPages = ADMIN_PAGES.filter(page => !['newsletter', 'admin-users', 'audit', 'security'].includes(page));
const supportPages = ['orders', 'support', 'inbox'];

export const ROLE_PAGES = {
  owner: ADMIN_PAGES,
  manager: managerPages,
  support: supportPages,
};

export const allowedPages = role => ROLE_PAGES[role] || [];
export const canAccess = (role, page) => allowedPages(role).includes(page);
export const defaultPage = role => (canAccess(role, 'dashboard') ? 'dashboard' : 'orders');
