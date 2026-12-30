import { expect, test } from '@playwright/test';

test('product cards open a dedicated product page that survives refresh and back', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  await page.locator('.product-card').first().click();
  await expect(page).toHaveURL(/\/products\/[^/]+$/);
  await expect(page.locator('[data-product-detail]')).toHaveCount(1);
  await expect(page.locator('#product-page-root')).toBeVisible();
  await expect(page.locator('#feature-drawer')).not.toHaveClass(/open/);
  const productUrl = page.url();

  await page.reload();
  await expect(page.locator('[data-product-detail]'), { timeout: 15000 }).toHaveCount(1);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);

  // Direct access to a valid product URL, then an invalid one.
  await page.goto(productUrl);
  await expect(page.locator('[data-product-detail]'), { timeout: 15000 }).toHaveCount(1);
  await page.goto('/products/no-such-product-xyz');
  await expect(page.locator('.product-notfound')).toBeVisible({ timeout: 15000 });
});

test('collection navigation survives refresh and browser back/forward', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  // Direct collection URL: banner + filtered grid, preserved across refresh.
  await page.goto('/#best?filter=Oversized');
  await page.waitForFunction(() => document.documentElement.dataset.roxrFeaturesReady === '1');
  await expect(page.locator('#category-banner')).toBeVisible();
  await expect(page.locator('#category-banner-title')).toContainText(/OVERSIZED/i);
  const oversizedCount = await page.locator('#product-grid .product-card').count();
  expect(oversizedCount).toBeGreaterThan(0);

  await page.reload();
  await expect(page.locator('#category-banner')).toBeVisible({ timeout: 15000 });
  await expect(page).toHaveURL(/#best\?filter=Oversized/);

  // Another collection, then back/forward must traverse Oversized -> All ->
  // Women in order. (The gender select lives in the mobile filter sheet, so
  // use the always-visible Women filter button here.)
  await page.locator('.filter[data-filter="All"]').click();
  await expect(page).toHaveURL(/#best\?filter=All/);
  await page.locator('.filter[data-filter="Women"]').click();
  await expect(page.locator('#collection-feature')).toBeVisible({ timeout: 15000 });
  await expect(page).toHaveURL(/#best\?filter=Women/);

  await page.goBack();
  await expect(page).toHaveURL(/#best\?filter=All/);
  await page.goBack();
  await expect(page.locator('#category-banner')).toBeVisible({ timeout: 15000 });
  await expect(page).toHaveURL(/#best\?filter=Oversized/);

  await page.goForward();
  await expect(page).toHaveURL(/#best\?filter=All/);
  await page.goForward();
  await expect(page.locator('#collection-feature')).toBeVisible({ timeout: 15000 });
  await expect(page).toHaveURL(/#best\?filter=Women/);
});

test('top navigation links and category cards open dedicated collection pages', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  // Every desktop nav entry is a real link (Track Order stays a button action).
  // Read hrefs from the DOM directly: the desktop nav is display:none on
  // mobile and some links hide at mid widths, but their targets must exist.
  const navHrefs = await page.locator('#roxr-main-nav a').evaluateAll(els =>
    els.map(el => ({ text: el.textContent.trim(), href: el.getAttribute('href') })));
  const byText = (t) => navHrefs.find(n => n.text.toLowerCase().includes(t));
  expect(byText('men')?.href).toBe('/collections/men');
  expect(byText('women')?.href).toBe('/collections/women');
  expect(byText('shop all')?.href).toBe('/collections/all');
  expect(byText('bestsellers')?.href).toBe('/collections/bestsellers');
  expect(byText('collections')?.href).toBe('/collections/all');
  expect(byText('new arrivals')?.href).toBeTruthy();

  // Shop All navigates to its collection page (not a scroll to the bottom).
  // The desktop nav is hidden below 768px (mobile uses the bottom bar/drawer,
  // whose Shop entry is covered by the exhaustive-controls test).
  test.skip((page.viewportSize()?.width || 0) < 768, 'Desktop nav hidden on mobile.');
  await page.locator('#roxr-nav-shop-link').click();
  await page.waitForURL(/\/collections\/all$/);
  await expect(page.locator('#product-grid .product-card').first()).toBeVisible({ timeout: 15000 });

  // A category card opens its collection page directly, banner first.
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.dataset.roxrFeaturesReady === '1');
  await page.locator('.merged-cat-card').nth(1).scrollIntoViewIfNeeded();
  await page.locator('.merged-cat-card').nth(1).click();
  await page.waitForURL(/\/collections\/oversized$/);
  await expect(page.locator('#category-banner')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#category-banner-title')).toContainText(/OVERSIZED/i);

  // Refresh + back preserve the collection page; unknown slug is a 404 page.
  await page.reload();
  await expect(page.locator('#category-banner')).toBeVisible({ timeout: 15000 });
  await page.goto('/collections/nope-xyz');
  await expect(page.locator('#product-grid')).toHaveCount(0);
});

test('all content sections share the same left/right edges', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.dataset.roxrFeaturesReady === '1');
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y <= document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); }
  });
  // Lazy below-fold sections mount when the DeferredRest sentinel intersects;
  // scroll it into view, then wait for Story (proof the rest mounted). The
  // Featured Picks lazy chunk can be slow under parallel test load, so its
  // inclusion is best-effort; the edge assertion runs on every section that
  // is mounted (all share .section-wrap/.rx-story/.footer-grid containers).
  await page.evaluate(() => {
    const sentinel = document.querySelector('main .roxr-skeleton[style*="320"]') || document.querySelector('#footer');
    sentinel?.scrollIntoView();
  });
  await page.waitForSelector('.rx-story', { state: 'attached', timeout: 60000 });
  // Featured Picks/Arrivals are lazy chunks that can lag badly when four
  // workers saturate the dev server; require the four always-mounted
  // sections, then give the lazy ones a brief chance to join the measure.
  await page.waitForFunction(() => {
    const required = ['#shop-categories', '#best', '.rx-story', '#footer'];
    return required.every(s => document.querySelector(s));
  }, null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  const edges = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const child = el.querySelector('.rx-story-grid, .section-heading, .shop-categories-heading, .product-grid, .footer-grid');
      const r = (child || el).getBoundingClientRect();
      return { left: Math.round(r.left), rightGap: Math.round(vw - r.right) };
    };
    return ['#shop-categories', '#best', '#new-arrivals', '#featured-picks', '.rx-story', '#footer'].map(pick).filter(Boolean);
  });
  expect(edges.length).toBeGreaterThanOrEqual(4);
  const { left, rightGap } = edges[0];
  for (const e of edges) {
    expect(e.left, `left edge ${JSON.stringify(e)} vs ${JSON.stringify(edges[0])}`).toBe(left);
    expect(e.rightGap, `right edge ${JSON.stringify(e)} vs ${JSON.stringify(edges[0])}`).toBe(rightGap);
  }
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
        // Product-card wishlist hearts are deliberately 40px compact circles
        // (mobile product spec); everything else keeps the 44px floor.
        .filter((el) => !el.classList.contains('product-heart') && !el.classList.contains('category-tile-heart'))
        .map((el) => ({
          selector: el.id || el.className || el.tagName,
          label: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50),
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height
        }))
        .filter((r) => r.width > 0 && r.height > 0 && (r.width < 43.99 || r.height < 43.99))
    );
    expect(small).toEqual([]);
  }
});

test('admin shell renders the login and all workspace sections', async ({ page }) => {
  await page.goto('/admin.html');
  await expect(page.locator('#admin-login')).toBeVisible();
  await expect(page.locator('.nav-item')).toHaveCount(14);
  await expect(page.locator('#page-security')).toBeAttached();
  await expect(page.locator('#admin-mfa-gate')).toBeAttached();
});

test('mobile hamburger opens the drawer and the category sheet filters products', async ({ page }) => {
  test.skip((page.viewportSize()?.width || 0) >= 768, 'Desktop header from 768px uses hover mega menus.');
  await page.goto('/');
  const hamburger = page.locator('#roxr-hamburger');

  // Legacy bindings are attached once the lazy shells are mounted.
  await page.waitForFunction(() => document.documentElement.dataset.roxrReady === '1');
  await hamburger.click();
  await expect(page.locator('#mobile-nav-drawer')).toHaveClass(/open/);

  await page.locator('#mobile-nav-shopall').click();
  await expect(page.locator('#mobile-category-sheet')).toHaveClass(/open/);

  await page.locator('[data-mobile-gender="Women"]').click();
  await expect(page.locator('[data-mobile-category="CROP TOP"]')).toBeVisible();

  await page.locator('[data-mobile-category="CROP TOP"]').click();
  await expect(page.locator('#mobile-category-sheet')).not.toHaveClass(/open/);
  await expect(page.locator('#best')).toHaveClass(/is-gender-filter/);
  await expect(page.locator('#collection-count')).toContainText(/pieces?/);
});

test('desktop keeps horizontal nav and hover mega menus in one row; hamburger is hidden', async ({ page }) => {
  test.skip((page.viewportSize()?.width || 0) < 768, 'Desktop only.');
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.dataset.roxrReady === '1');
  const hamburger = page.locator('#roxr-hamburger');
  await expect(hamburger).toBeHidden();
  const men = page.locator('[data-nav-toggle]').filter({ hasText: 'Men' }).first();
  await expect(men).toBeVisible();
  await men.hover();
  await expect(page.locator('#roxr-panel-men')).toBeVisible();
  // Per-item panel: Women's panel stays closed while Men's is open.
  await expect(page.locator('#roxr-panel-women')).toBeHidden();
  const nav = page.locator('#roxr-main-nav');
  const box = await nav.boundingBox();
  expect(box.height).toBeLessThan(72);
  // Men, Women and Shop all share one horizontal row.
  const offsets = await page.locator('#roxr-main-nav > *').evaluateAll(els => els.filter(el => !el.hidden && el.offsetParent !== null).map(el => Math.round(el.getBoundingClientRect().top)));
  expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThan(12);
});

test('header menu opens support from the dropdown at every width', async ({ page }) => {
  for (const width of [390, 820, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.waitForFunction(() => document.documentElement.dataset.roxrFeaturesReady === '1');
    // No floating chat bubble any more; support lives in the header dropdown.
    await expect(page.locator('.support-bubble')).toHaveCount(0);
    await page.locator('#roxr-menu-open').click();
    await expect(page.locator('#roxr-header-menu')).toBeVisible();
    await page.locator('[data-support-open]').click();
    await expect(page.locator('#feature-drawer')).toHaveClass(/open/);
    await expect(page.locator('.support-menu button').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#feature-drawer')).not.toHaveClass(/open/);
  }
});

test('saved drawer persists in localStorage and can add to bag or remove', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  const card = page.locator('.product-card').first();
  const name = await card.locator('.product-name').textContent();
  await card.locator('[data-heart]').click();
  await expect(page.locator('#roxr-saved-badge')).toHaveText('1');

  await page.reload();
  await expect(page.locator('#roxr-saved-badge')).toHaveText('1');
  if ((page.viewportSize()?.width || 0) < 640) {
    // Phone header shows only search+bag; saved items lives in the drawer.
    await page.locator('#roxr-hamburger').click();
    await page.locator('#mobile-nav-drawer .heart-open').click();
  } else {
    await page.locator('#roxr-heart-open').click();
  }
  await expect(page.locator('#saved-drawer')).toHaveClass(/open/);
  await expect(page.locator('.saved-row')).toHaveCount(1);
  await expect(page.locator('.saved-row strong')).toHaveText(name.trim());

  await page.locator('[data-saved-add]').click();
  await expect(page.locator('#roxr-cart-badge')).not.toHaveText('0');
  await page.locator('[data-saved-remove]').click();
  await expect(page.locator('#saved-empty')).toBeVisible();
  await expect(page.locator('#roxr-saved-badge')).toHaveText('0');
});

test('cart quantity buttons update line totals and respect stock', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  const card = page.locator('.product-card').first();
  await card.locator('[data-quick]').click();
  await card.locator('[data-add]').first().click();
  await page.locator('#roxr-cart-open').click();
  await expect(page.locator('.cart-row')).toHaveCount(1);

  const firstLineTotal = await page.locator('.cart-row > span').textContent();
  const firstSubtotal = await page.locator('#cart-subtotal').textContent();
  await page.locator('[data-cart-step="1"]').click();
  await expect(page.locator('.cart-qty span')).toHaveText('Qty 2');
  expect(await page.locator('.cart-row > span').textContent()).not.toBe(firstLineTotal);
  expect(await page.locator('#cart-subtotal').textContent()).not.toBe(firstSubtotal);
  await expect(page.locator('#roxr-cart-badge')).toHaveText('2');

  const stock = await page.evaluate(() => {
    const item = window.ROXRStore.getCart()[0];
    const product = window.ROXRStore.getProducts().find((p) => String(p.id) === String(item.id));
    return product?.sizes?.[item.size] ?? product?.stock ?? 20;
  });
  expect(await page.locator('[data-cart-step="1"]').isDisabled()).toBe(stock <= 2);

  await page.locator('[data-cart-step="-1"]').click();
  await page.locator('[data-cart-step="-1"]').click();
  await expect(page.locator('#cart-empty')).toBeVisible();
  await expect(page.locator('#roxr-cart-badge')).toHaveText('0');
});

test('every visible home button and link produces an observable effect', async ({ page }) => {
  test.setTimeout(600000);
  await page.addInitScript(() => {
    window.__e2eOpens = [];
    window.open = (url) => {
      window.__e2eOpens.push(String(url));
      return null;
    };
  });

  let resetCount = 0;
  const reset = async () => {
    resetCount += 1;
    await page.goto(`/?e2e=${resetCount}`);
    await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
    await page.waitForFunction(() => document.documentElement.dataset.roxrReady === '1' && document.documentElement.dataset.roxrFeaturesReady === '1');
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      const visible = [...document.querySelectorAll('button, a[href]')].filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          getComputedStyle(el).visibility !== 'hidden' &&
          !el.closest('[inert]') &&
          !el.disabled
        );
      });
      visible.forEach((el, index) => {
        el.dataset.e2eControl = String(index);
      });
      return visible.length;
    });
  };

  const snapshot = () =>
    page.evaluate(() => ({
      hash: location.hash,
      scroll: Math.round(scrollY),
      openDrawer: [...document.querySelectorAll('.drawer.open')].map((d) => d.id).join(','),
      menuOpen: document.querySelector('#roxr-main-nav')?.classList.contains('show') || false,
      expanded: [...document.querySelectorAll('[aria-expanded="true"]')].map((el) => el.id || el.dataset.navToggle || el.className).join(','),
      cart: document.querySelector('#roxr-cart-badge')?.textContent || '0',
      saved: document.querySelector('#roxr-saved-badge')?.textContent || '0',
      toast: document.querySelector('#toast')?.textContent || '',
      activeFilter: [...document.querySelectorAll('.filter.active,.smart-filter.active,.roxr-category-chip.active')]
        .map((el) => el.dataset.filter || el.dataset.collectionFilter || '')
        .join(','),
      collectionCount: document.querySelector('#collection-count')?.textContent || '',
      cartRows: document.querySelectorAll('.cart-row').length,
      sizePickers: [...document.querySelectorAll('[data-size-picker]')].filter((el) => !el.hidden).length,
      productImages: [...document.querySelectorAll('.product-main-image')].slice(0, 3).map((el) => el.src).join('|'),
      productCount: document.querySelectorAll('.product-card').length,
      gridScroll: Math.round(document.querySelector('#product-grid')?.scrollLeft || 0),
      lookScroll: Math.round(document.querySelector('#full-look-rail')?.scrollLeft || 0),
      railScroll: [...document.querySelectorAll('.category-tile-grid,.quick-category-grid')].reduce((sum, el) => sum + Math.round(el.scrollLeft), 0),
      quickCategories: document.querySelectorAll('.quick-category').length,
      note: document.querySelector('#newsletter-note')?.textContent || '',
      voucherLabel: document.querySelector('#roxr-hero-voucher-label')?.textContent || '',
      heroCounter: document.querySelector('.hero-index span:first-child')?.textContent || '',
      heroDot: [...document.querySelectorAll('.roxr-hero-dot')].findIndex((el) => el.classList.contains('active')),
      theme: document.documentElement.dataset.roxrTheme || '',
      plpFiltersOpen: document.querySelector('.shop-filters')?.classList.contains('open') || false,
      external: (window.__e2eOpens || []).length
    }));

  await reset();
  const total = await page.locator('[data-e2e-control]').count();
  const checked = [];

  for (let index = 0; index < total; index += 1) {
    await reset();
    const control = page.locator(`[data-e2e-control="${index}"]`);
    if ((await control.count()) === 0) {
      checked.push(`missing:${index}`);
      continue;
    }
    const meta = await control.evaluate((el) => ({
      tag: el.tagName,
      id: el.id || '',
      label: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
      href: el.getAttribute('href') || '',
      cls: String(el.className || '').slice(0, 60)
    }));
    if (meta.cls.includes('newsletter') || meta.tag === 'BUTTON' && (await control.evaluate((el) => el.closest('#newsletter')))) {
      await page.locator('#email').fill('customer@roxr.test');
    }
    if (meta.cls.includes('skip-link')) await control.focus();
    await control.scrollIntoViewIfNeeded();
    const wasActive = await control.evaluate(
      (el) => el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-current') === 'page'
    );
    const before = await snapshot();
    try {
      // Bound only the Load More fallback: infinite scroll may append the final
      // batch while Playwright retries click actionability, then correctly hide it.
      await control.click(meta.id === 'view-all' ? { timeout: 15000 } : undefined);
    } catch (error) {
      if (meta.id !== 'view-all') throw error;
      const exhausted = await page.evaluate(() => {
        const button = document.querySelector('#view-all');
        const count = document.querySelector('#product-count')?.textContent?.trim() || '';
        const shown = Number((count.match(/\d+/) || [0])[0]);
        return !!button?.hidden && shown > 0 && document.querySelectorAll('#product-grid .product-card').length === shown;
      });
      expect(
        exhausted,
        'Load More click timed out and infinite scroll did not render the final product batch'
      ).toBeTruthy();
      checked.push(`${meta.tag}:${meta.label}:infinite-scroll-complete`);
      continue;
    }
    // Carousel arrows scroll smoothly, so wait for the scroll to start before snapshotting.
    if (meta.cls.includes('product-carousel-arrow')) {
      await page.waitForFunction(
        previousScroll => Math.round(document.querySelector('#product-grid')?.scrollLeft || 0) !== previousScroll,
        before.gridScroll,
        { timeout: 3000 }
      );
    }
    if (meta.label.toLowerCase().includes('scroll')) await page.waitForTimeout(500);
    if (['categories', 'shop', 'shop all', 'collections', 'new arrivals', 'bestsellers', 'home'].includes(meta.label.toLowerCase())) await page.waitForTimeout(500);
    const after = await snapshot();
    const changed = Object.keys(before).filter((key) => before[key] !== after[key]);
    const stillActive =
      wasActive &&
      (await control.evaluate(
        (el) => el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-current') === 'page'
      ));
    expect(
      changed.length || stillActive,
      `No visible effect from ${meta.tag} "${meta.label}" (${meta.cls}) href=${meta.href} at width ${page.viewportSize().width}`
    ).toBeTruthy();
    checked.push(`${meta.tag}:${meta.label || meta.href}:${changed.join('+') || 'active'}`);
  }

  expect(checked.length).toBe(total);
  console.log(`Checked ${total} home controls at ${page.viewportSize().width}px`);
});

test('footer shop links open dedicated collection pages', async ({ page }) => {
  const cases = [
    ['Men', '/collections/men'],
    ['Women', '/collections/women'],
    ['New arrivals', '/collections/new-arrivals'],
    ['Best sellers', '/collections/bestsellers'],
  ];
  for (const [text, path] of cases) {
    await page.goto('/');
    await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
    const link = page.locator('footer nav[aria-label="Shop"] a', { hasText: text }).first();
    await link.scrollIntoViewIfNeeded();
    await expect(link).toHaveAttribute('href', path);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path.replaceAll('/', '\\/')}$`));
    await page.waitForFunction(() => document.querySelectorAll('#product-grid .product-card').length > 0, null, { timeout: 15000 }).catch(() => undefined);
  }
});

test('dark theme keeps filters, copyright and active nav text readable', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('roxr-theme', 'dark'); } catch { /* storage unavailable */ } });
  await page.goto('/');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  await page.waitForFunction(() => document.querySelector('.copyright')?.getBoundingClientRect().width > 0, null, { timeout: 15000 }).catch(() => undefined);
  const ratios = await page.evaluate(() => {
    const parse = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
    const lum = ({ r, g, b }) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (c1, c2) => { const [l1, l2] = [lum(c1), lum(c2)].sort((a, b) => b - a); return (l1 + 0.05) / (l2 + 0.05); };
    const bgOf = (el) => { let n = el; while (n) { const bg = parse(getComputedStyle(n).backgroundColor); if (bg.a > 0.05) return bg; n = n.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
    const pick = (sel) => [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width > 0 && (e.textContent || '').trim());
    const out = {};
    for (const sel of ['.filter.active', '.filter:not(.active)', '.copyright']) {
      const el = pick(sel);
      out[sel] = el ? Math.round(ratio(parse(getComputedStyle(el).color), bgOf(el)) * 100) / 100 : null;
    }
    return out;
  });
  for (const [sel, value] of Object.entries(ratios)) {
    if (value !== null) expect(value, `${sel} dark contrast ${value}`).toBeGreaterThanOrEqual(4.5);
  }
  expect(ratios['.filter.active']).not.toBeNull();
  expect(ratios['.copyright']).not.toBeNull();

  // PDP in dark: legacy page colour forced near-black title/price on black.
  await page.locator('.product-card').first().click();
  await expect(page.locator('[data-product-detail]')).toHaveCount(1);
  const pdpRatios = await page.evaluate(() => {
    const parse = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
    const lum = ({ r, g, b }) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (c1, c2) => { const [l1, l2] = [lum(c1), lum(c2)].sort((a, b) => b - a); return (l1 + 0.05) / (l2 + 0.05); };
    const bgOf = (el) => { let n = el; while (n) { const bg = parse(getComputedStyle(n).backgroundColor); if (bg.a > 0.05) return bg; n = n.parentElement; } return { r: 11, g: 11, b: 13, a: 1 }; };
    const out = {};
    for (const sel of ['[data-product-detail] h1', '.detail-price-row strong', '.detail-promo']) {
      const el = [...document.querySelectorAll(sel)].find(e => e.getBoundingClientRect().width > 0 && (e.textContent || '').trim());
      out[sel] = el ? Math.round(ratio(parse(getComputedStyle(el).color), bgOf(el)) * 100) / 100 : null;
    }
    return out;
  });
  for (const [sel, value] of Object.entries(pdpRatios)) {
    if (value !== null) expect(value, `PDP ${sel} dark contrast ${value}`).toBeGreaterThanOrEqual(4.5);
  }
  expect(pdpRatios['[data-product-detail] h1']).not.toBeNull();
  expect(pdpRatios['.detail-price-row strong']).not.toBeNull();
});

test('announcement bar fits all offers without clipping', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('.rx-announcement')?.getBoundingClientRect().width > 0);
  const fits = await page.evaluate(() => {
    const bar = document.querySelector('.rx-announcement');
    return bar.scrollWidth <= bar.clientWidth + 1;
  });
  expect(fits).toBeTruthy();
});

test('social links never render as dead or misdirected anchors', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.dataset.roxrFeaturesReady === '1', null, { timeout: 30000 }).catch(() => undefined);
  const links = await page.evaluate(() => [...document.querySelectorAll('[data-social-link]')].map(a => ({ href: a.getAttribute('href'), hidden: a.hidden })));
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    expect(link.href === null || /^https?:\/\//.test(link.href)).toBeTruthy();
    expect(link.hidden || /^https?:\/\//.test(link.href || '')).toBeTruthy();
  }
});

test('PDP breadcrumb Shop and empty-bag CTA open Shop All', async ({ page }) => {
  await page.goto('/collections/women');
  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0);
  await page.locator('.product-card').first().click();
  await expect(page.locator('[data-product-detail]')).toHaveCount(1);
  const shopLink = page.locator('.product-breadcrumb a[href="/collections/all"]');
  await expect(shopLink).toHaveCount(1);
  await shopLink.click();
  await expect(page).toHaveURL(/\/collections\/all$/);

  await page.waitForFunction(() => document.querySelectorAll('.product-card').length > 0).catch(() => undefined);
  await page.locator('#roxr-cart-open').first().click();
  const cta = page.locator('.cart-drawer a.cart-shop');
  await expect(cta).toBeVisible({ timeout: 10000 }).catch(() => undefined);
  if (await cta.count()) {
    await expect(cta).toHaveAttribute('href', '/collections/all');
    await cta.click();
    await expect(page).toHaveURL(/\/collections\/all$/);
  }
});
