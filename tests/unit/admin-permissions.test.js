import { describe, expect, it } from 'vitest';
import { allowedPages, canAccess, defaultPage } from '../../src/lib/admin-permissions.js';

describe('admin menu roles', () => {
  it('keeps support to orders and requests', () => {
    expect(allowedPages('support')).toEqual(['orders', 'support', 'inbox']);
    expect(canAccess('support', 'products')).toBe(false);
    expect(defaultPage('support')).toBe('orders');
  });

  it('lets managers run catalog, orders and content but not owner-only sections', () => {
    expect(canAccess('manager', 'products')).toBe(true);
    expect(canAccess('manager', 'orders')).toBe(true);
    expect(canAccess('manager', 'content')).toBe(true);
    expect(canAccess('manager', 'admin-users')).toBe(false);
    expect(canAccess('manager', 'audit')).toBe(false);
  });

  it('gives owners every section and denies unknown roles', () => {
    expect(canAccess('owner', 'security')).toBe(true);
    expect(allowedPages('unknown')).toEqual([]);
  });
});
