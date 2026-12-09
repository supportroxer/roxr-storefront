import { expect, test } from '@playwright/test';

test('admin sign-in is reachable at /admin', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.locator('#admin-login')).toBeVisible();
});

test('admin sections and core controls respond at every width', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/admin.html');
  await expect(page.locator('#admin-login')).toBeVisible();
  await expect(page.locator('#auth-message')).toHaveText(/Sign in with an invited ROXR administrator account\.|Account service is not configured yet/);
  expect(await page.locator('a[href="#"], a:not([href])').count()).toBe(0);
  // No Supabase credentials in CI: reveal the shell to exercise UI wiring only.
  await page.evaluate(() => {
    document.querySelector('#admin-login').hidden = true;
    document.querySelector('#admin-workspace').hidden = false;
    window.dispatchEvent(new CustomEvent('roxr:admin-authenticated', { detail: { role: 'owner' } }));
  });
  await expect(page.locator('.store-link')).toHaveAttribute('href', 'index.html');

  const clickNav = async name => {
    if (await page.locator('#admin-menu-toggle').isVisible()) await page.locator('#admin-menu-toggle').click();
    await page.locator(`.nav-item[data-page="${name}"]`).click();
    await expect(page.locator(`#page-${name}`)).toHaveClass(/active/);
  };

  const sections = await page.locator('.nav-item').evaluateAll(nodes => nodes.map(node => node.dataset.page));
  expect(sections).toEqual([
    'dashboard', 'products', 'inventory', 'orders', 'customers', 'coupons', 'content',
    'settings', 'support', 'inbox', 'newsletter', 'admin-users', 'audit', 'security',
  ]);
  for (const name of sections) await clickNav(name);

  await clickNav('products');
  await page.locator('#add-product').click();
  await expect(page.locator('#product-dialog')).toBeVisible();
  await expect(page.locator('#product-form [name="sku"]')).toBeAttached();
  await page.locator('#product-dialog-close').click();
  await expect(page.locator('#product-dialog')).toBeHidden();
  await page.locator('#add-product').click();
  await page.locator('#product-dialog-cancel').click();
  await expect(page.locator('#product-dialog')).toBeHidden();

  await page.locator('#add-product').click();
  const form = page.locator('#product-form');
  await form.locator('[name="name"]').fill('Test product');
  await form.locator('[name="price"]').fill('999');
  await form.locator('[name="tag"]').fill('OVERSIZED');
  await form.locator('[name="images"]').fill('https://example.com/image.jpg');
  await form.locator('[name="sku"]').fill('TEST-SKU');
  await form.locator('[type="submit"]').click();
  await expect(page.locator('#admin-toast')).toHaveClass(/error/);
  await expect(page.locator('#admin-toast')).not.toBeEmpty();
  await page.locator('#product-dialog-cancel').click();

  await page.locator('#product-search').fill('nothing');
  await page.locator('#product-reset').click();
  await expect(page.locator('#product-search')).toHaveValue('');
  await page.locator('#product-next').click();
  await page.locator('#product-prev').click();

  const [productsDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-products').click(),
  ]);
  expect(productsDownload.suggestedFilename()).toBe('roxr-products.csv');

  await clickNav('inventory');
  await page.locator('#inventory-search').fill('shirt');
  await page.locator('#inventory-filter').selectOption('low');
  await page.locator('#low-stock-threshold').fill('9');

  await clickNav('orders');
  await page.locator('#order-search').fill('ROXR');
  await page.locator('#order-status-filter').selectOption('pending');
  await page.locator('#order-payment-filter').selectOption('paid');
  await page.locator('#order-reset').click();
  await expect(page.locator('#order-search')).toHaveValue('');
  const [ordersDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-orders').click(),
  ]);
  expect(ordersDownload.suggestedFilename()).toBe('roxr-orders.csv');

  await clickNav('dashboard');
  await page.locator('[data-range="30days"]').click();
  await expect(page.locator('[data-range="30days"]')).toHaveClass(/active/);

  await clickNav('support');
  await page.locator('#support-status-filter').selectOption('resolved');
  await page.locator('#support-status-filter').selectOption('all');

  await clickNav('audit');
  await page.locator('#audit-search').fill('order');

  await clickNav('security');
  await expect(page.locator('#mfa-status')).toBeVisible();

  expect(errors).toEqual([]);
});
