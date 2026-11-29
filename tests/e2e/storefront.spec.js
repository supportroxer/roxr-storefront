import { expect, test } from '@playwright/test';

test('product cards open a shareable drawer and close cleanly', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  await page.locator('.product-card').first().click();
  await expect(page.locator('#feature-drawer')).toHaveClass(/open/);
  await expect(page).toHaveURL(/#\/product\//);
  const hash = new URL(page.url()).hash;

  await page.keyboard.press('Escape');
  await expect(page.locator('#feature-drawer')).not.toHaveClass(/open/);
  expect(new URL(page.url()).hash).not.toContain('#/product/');

  await page.goto(`/${hash}`);
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  await expect(page.locator('#feature-drawer')).toHaveClass(/open/, { timeout: 10000 });
  await expect(page.locator('[data-product-detail]')).toHaveCount(1);
});

test('admin shell renders the login and all workspace sections', async ({ page }) => {
  await page.goto('/admin.html');
  await expect(page.locator('#admin-login')).toBeVisible();
  await expect(page.locator('.nav-item')).toHaveCount(9);
  await expect(page.locator('#page-security')).toBeAttached();
});
