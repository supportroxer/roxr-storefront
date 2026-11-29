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

test('drawer traps focus and restores it on Escape', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  await page.locator('#roxr-cart-open').click();
  await expect(page.locator('#cart-drawer')).toHaveClass(/open/);
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest?.('.drawer.open')));
    expect(inside).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#cart-drawer')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('roxr-cart-open');
});

test('interactive controls meet the 44px touch target floor', async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('button, a, input, select')]
        .map((el) => ({
          selector: el.className || el.tagName,
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height
        }))
        .filter((r) => r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44))
    );
    expect(small).toEqual([]);
  }
});

test('admin shell renders the login and all workspace sections', async ({ page }) => {
  await page.goto('/admin.html');
  await expect(page.locator('#admin-login')).toBeVisible();
  await expect(page.locator('.nav-item')).toHaveCount(9);
  await expect(page.locator('#page-security')).toBeAttached();
});
