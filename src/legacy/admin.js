import { authClient } from '../lib/auth.js';
import { escapeHtml } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';
import { contentFields, defaultSettings, formatPairs, parsePairs } from '../lib/settings.js';
import { allowedPages, canAccess, defaultPage } from '../lib/admin-permissions.js';

(() => {
  const $ = s => document.querySelector(s);
  const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
  const settings = { ...defaultSettings };
  let products = [], requests = [], orders = [], coupons = [], contacts = [], audit = [];
  let sharedCatalog = false, toastTimer, role = 'support';

  const productImages = p => Array.isArray(p?.images) && p.images.length ? p.images.filter(Boolean) : p?.image ? [p.image] : [];
  const slugFor = (name, id) => `${String(name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product'}-${id}`;
  const fromRow = (row, variants = []) => ({
    id: row.id, name: row.name, price: Number(row.price_paise) / 100, tag: row.tag || '',
    gender: row.gender || 'Unisex', fit: row.fit || '', colors: row.colors || [],
    images: row.images || [], image: (row.images || [])[0] || '', badge: row.badge || '',
    description: row.description || '', slug: row.slug || '', stock: Number(row.stock) || 0,
    published: row.published, updated_at: row.updated_at,
    sizes: Object.fromEntries(variants.filter(v => String(v.product_id) === String(row.id)).map(v => [v.size, Number(v.stock)])),
    reserved: Object.fromEntries(variants.filter(v => String(v.product_id) === String(row.id)).map(v => [v.size, Number(v.reserved)])),
  });

  function notify(message) {
    const el = $('#admin-toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  async function log(db, action, target, detail = {}) {
    const { error } = await db.rpc('log_admin_action', { p_action: action, p_target: String(target), p_detail: detail });
    if (error) console.warn('Could not write audit entry:', error.message);
  }

  async function loadCatalog() {
    try {
      const db = await authClient();
      const fetchAll = async (table, columns) => {
        const { data, error } = await db.from(table).select(columns).order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
      };
      const [productRows, variantRows, saved, supportRows, orderRows, couponRows, contactRows, auditRows] = await Promise.all([
        (async () => {
          const { data, error } = await db.from('products').select('id,name,price_paise,stock,gender,tag,fit,colors,images,badge,description,slug,published,updated_at').order('updated_at', { ascending: false });
          if (error) throw error;
          return data || [];
        })(),
        (async () => {
          const { data, error } = await db.from('product_variants').select('product_id,size,stock,reserved');
          if (error) throw error;
          return data || [];
        })(),
        db.from('store_settings').select('data').eq('id', 'storefront').maybeSingle(),
        fetchAll('support_requests', '*'), fetchAll('orders', '*'), fetchAll('coupons', '*'),
        fetchAll('contact_messages', '*'), fetchAll('admin_audit_log', '*'),
      ]);
      if (saved.error) throw saved.error;
      products = productRows.map(row => fromRow(row, variantRows));
      if (saved.data) Object.assign(settings, saved.data.data);
      requests = supportRows; orders = orderRows; coupons = couponRows; contacts = contactRows; audit = auditRows;
      sharedCatalog = true;
      renderContentFields();
      render();
    } catch (error) {
      sharedCatalog = false;
      notify('Could not load store data: ' + error.message);
    }
  }
  window.addEventListener('roxr:admin-authenticated', event => {
    applyRole(event.detail?.role || 'support');
    loadCatalog();
  });

  async function saveProduct(product) {
    if (!sharedCatalog) { notify('Store data is not connected.'); return false; }
    try {
      const db = await authClient();
      const id = String(product.id);
      const pricePaise = Math.round(Number(product.price) * 100);
      if (!Number.isFinite(pricePaise) || pricePaise < 0) throw new Error('Enter a valid price.');
      const row = {
        id, name: String(product.name || '').trim(), price_paise: pricePaise,
        tag: String(product.tag || '').toUpperCase(), gender: product.gender || 'Unisex',
        fit: String(product.fit || ''), colors: product.colors || [], images: productImages(product),
        badge: product.badge || '', description: product.description || '',
        slug: product.slug || slugFor(product.name, id), published: product.published !== false,
      };
      const { error } = await db.from('products').upsert(row, { onConflict: 'id' });
      if (error) throw error;
      const stocks = Object.fromEntries(SIZES.map(size => [size, Math.max(0, Math.floor(Number(product.sizes?.[size] || 0)))]));
      const { error: variantError } = await db.rpc('set_product_variants', { p_product_id: id, p_stocks: stocks });
      if (variantError) throw new Error(variantError.message || 'Could not save stock.');
      await log(db, 'save_product', id, { name: row.name, price_paise: pricePaise });
      await loadCatalog();
      return true;
    } catch (error) { notify('Could not save product: ' + error.message); return false; }
  }

  async function deleteProduct(id) {
    if (!sharedCatalog) { notify('Store data is not connected.'); return false; }
    try {
      const db = await authClient();
      const { error } = await db.from('products').delete().eq('id', String(id));
      if (error) throw error;
      await log(db, 'delete_product', id);
      await loadCatalog();
      return true;
    } catch (error) { notify('Could not delete product: ' + error.message); return false; }
  }

  async function adjustStock(id, size, step) {
    if (!sharedCatalog) { notify('Store data is not connected.'); return; }
    try {
      const db = await authClient();
      const { error } = await db.rpc('adjust_product_stock', { p_product_id: String(id), p_size: size, p_delta: step });
      if (error) throw new Error(error.message || 'Could not change stock.');
      await log(db, 'adjust_stock', `${id} ${size}`, { delta: step });
      await loadCatalog();
    } catch (error) { notify(error.message); }
  }

  function filtered() {
    const q = $('#product-search')?.value.trim().toLowerCase() || '';
    const filter = $('#stock-filter')?.value || 'all';
    return products.filter(p => {
      const match = `${p.name} ${p.tag} ${p.fit}`.toLowerCase().includes(q);
      return match && (filter === 'all' || (filter === 'low' && Number(p.stock) <= 5) || (filter === 'hidden' && p.published === false));
    });
  }
  const statusOf = p => p.published === false ? '<span class="status hidden-status">HIDDEN</span>' : Number(p.stock) <= 5 ? '<span class="status low">LOW STOCK</span>' : '<span class="status">PUBLISHED</span>';
  const stockButtons = p => `<button data-stock="${escapeHtml(p.id)}" data-step="-1" aria-label="Reduce selected size">−</button><button data-stock="${escapeHtml(p.id)}" data-step="1" aria-label="Increase selected size">＋</button><button data-edit="${escapeHtml(p.id)}">EDIT</button>`;
  function productRows() {
    return filtered().map(p => `<tr><td><div class="product-cell"><img src="${escapeHtml(imageUrl(p.image))}" alt=""><div><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.tag)} · ${escapeHtml(p.fit)}</small></div></div></td><td>₹${Number(p.price).toLocaleString('en-IN')}</td><td>${Number(p.stock) || 0}</td><td>${statusOf(p)}</td><td class="row-actions">${stockButtons(p)}</td></tr>`).join('') || '<tr><td colspan="5">No products match this filter.</td></tr>';
  }
  function mobileRows() {
    return filtered().map(p => `<article class="mobile-product"><img src="${escapeHtml(imageUrl(p.image))}" alt=""><div><b>${escapeHtml(p.name)}</b><small>₹${Number(p.price).toLocaleString('en-IN')} · ${Number(p.stock) || 0} in stock</small><br>${statusOf(p)}</div><div class="row-actions">${stockButtons(p)}</div></article>`).join('') || '<p class="page-footnote">No matching products.</p>';
  }

  function render() {
    $('#products-table').innerHTML = productRows();
    $('#mobile-products').innerHTML = mobileRows();
    const published = products.filter(p => p.published !== false), low = published.filter(p => Number(p.stock) <= 5);
    const paid = orders.filter(o => o.payment_status === 'paid');
    $('#stat-products').textContent = published.length;
    $('#stat-low').textContent = low.length;
    $('#stat-orders').textContent = orders.length;
    $('#stat-revenue').textContent = '₹' + paid.reduce((sum, o) => sum + Number(o.total_paise), 0).toLocaleString('en-IN');
    $('#stat-contacts').textContent = contacts.filter(c => c.status === 'open').length + requests.filter(r => r.status === 'open').length;
    $('#stat-support').textContent = requests.filter(r => r.status === 'open').length;
    $('#low-stock-list').innerHTML = low.length ? low.map(p => `<div class="compact-row"><b>${escapeHtml(p.name)}</b><span class="stock-warning">${Number(p.stock)} left</span><button class="text-button" data-edit="${escapeHtml(p.id)}">EDIT</button></div>`).join('') : '<p class="page-footnote">All published products have more than 5 pieces in stock.</p>';
    $('#audit-recent').innerHTML = audit.slice(0, 5).map(row => `<div class="compact-row"><b>${escapeHtml(row.action)}</b><span>${escapeHtml(row.target)}</span><small>${escapeHtml(new Date(row.created_at).toLocaleString())}</small></div>`).join('') || '<p class="page-footnote">No changes recorded yet.</p>';
    $('#audit-list').innerHTML = audit.length ? audit.map(row => `<article class="support-card"><div><h3>${escapeHtml(row.action)}</h3><p>${escapeHtml(row.target)}</p><small>${escapeHtml(new Date(row.created_at).toLocaleString())}</small></div></article>`).join('') : '<div class="empty-state"><h3>No recorded changes</h3></div>';
    $('#orders-list').innerHTML = orders.length ? orders.map(o => {
      const canRefund = o.payment_provider === 'razorpay' && o.payment_status === 'paid';
      return `<article class="support-card"><div><h3>Order ${escapeHtml(o.reference || o.id)}</h3><p>${escapeHtml(o.customer_name)} · ${escapeHtml(o.email)} · ${escapeHtml(o.phone)}</p><p>₹${(Number(o.total_paise) / 100).toLocaleString('en-IN')} · Payment: ${escapeHtml(o.payment_status)} · ${escapeHtml(new Date(o.created_at).toLocaleString())}</p><p>${escapeHtml(JSON.stringify(o.delivery_address))}</p><p>${escapeHtml(JSON.stringify(o.items))}</p></div><div class="form-actions"><label>Fulfilment <select data-order-status="${escapeHtml(o.id)}">${['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(status => `<option value="${status}" ${o.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></label>${canRefund ? `<button class="secondary-button" data-refund="${escapeHtml(o.id)}">REFUND ↗</button>` : ''}<span data-refund-status="${escapeHtml(o.id)}" role="status"></span></div></article>`;
    }).join('') : '<div class="empty-state"><h3>No orders yet</h3><p>Orders appear here as soon as customers check out.</p></div>';
    $('#support-list').innerHTML = requests.length ? requests.map(d => `<article class="support-card"><div><h3>${escapeHtml(d.reason)}</h3><p>Order ${escapeHtml(d.order_reference)} · ${escapeHtml(d.notes || 'No notes')}</p><small>${escapeHtml(d.status)} · ${escapeHtml(new Date(d.created_at).toLocaleString())}</small></div><button data-close-support="${escapeHtml(d.id)}" ${d.status === 'closed' ? 'disabled' : ''}>${d.status === 'closed' ? 'CLOSED' : 'CLOSE REQUEST'}</button></article>`).join('') : '<div class="empty-state"><h3>No support requests</h3></div>';
    $('#contact-list').innerHTML = contacts.length ? contacts.map(c => `<article class="support-card"><div><h3>${escapeHtml(c.name)} · ${escapeHtml(c.email)}</h3><p>${escapeHtml(c.message)}</p><small>${escapeHtml(c.phone)} · ${escapeHtml(c.status)} · ${escapeHtml(new Date(c.created_at).toLocaleString())}</small></div><button data-close-contact="${escapeHtml(c.id)}" ${c.status === 'closed' ? 'disabled' : ''}>${c.status === 'closed' ? 'CLOSED' : 'CLOSE'}</button></article>`).join('') : '<div class="empty-state"><h3>No messages yet</h3></div>';
    $('#coupons-list').innerHTML = coupons.length ? coupons.map(c => `<article class="support-card"><div><h3>${escapeHtml(c.code)} · ${c.active ? 'ACTIVE' : 'INACTIVE'}</h3><p>${c.type === 'percent' ? `${Number(c.value)}% off` : `₹${Number(c.value) / 100} off`} · Minimum ₹${Number(c.min_order_paise) / 100} · Used ${Number(c.used_count)}${c.max_uses ? ` / ${Number(c.max_uses)}` : ''}</p><small>${c.expires_at ? `Expires ${escapeHtml(new Date(c.expires_at).toLocaleString())}` : 'No expiry'}</small></div><button data-edit-coupon="${escapeHtml(c.code)}">EDIT</button><button data-delete-coupon="${escapeHtml(c.code)}">DELETE</button></article>`).join('') : '<div class="empty-state"><h3>No coupons yet</h3></div>';
    const form = $('#content-form');
    for (const key of contentFields) {
      const el = form.elements[key];
      if (el) el.value = (key === 'faq' || key === 'policies') ? formatPairs(settings[key]) : (settings[key] || '');
    }
  }

  const pageNames = {
    dashboard: 'Dashboard', products: 'Products', inventory: 'Inventory', orders: 'Orders',
    customers: 'Customers', coupons: 'Coupons', content: 'Content', settings: 'Settings',
    support: 'Support inbox', inbox: 'Messages', newsletter: 'Newsletter',
    'admin-users': 'Admin users', audit: 'Audit log', security: 'Security',
  };

  function closeMenu() {
    $('#admin-sidebar')?.classList.remove('is-open');
    $('.admin-shell')?.classList.remove('sidebar-open');
    $('#admin-menu-toggle')?.setAttribute('aria-expanded', 'false');
  }

  function applyRole(nextRole) {
    role = allowedPages(nextRole).length ? nextRole : 'support';
    document.querySelectorAll('.nav-item').forEach(button => {
      button.hidden = !canAccess(role, button.dataset.page);
    });
    if (!canAccess(role, $('#page-title')?.dataset.page || currentPage())) showPage(defaultPage(role));
  }

  function currentPage() {
    return document.querySelector('.admin-page.active')?.id.replace('page-', '') || 'dashboard';
  }

  function showPage(name) {
    if (!canAccess(role, name)) { notify('Your role cannot open that section.'); return; }
    document.querySelectorAll('.admin-page').forEach(p => p.classList.toggle('active', p.id === `page-${name}`));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === name));
    $('#page-title').textContent = pageNames[name] || 'Dashboard';
    closeMenu();
    if (name === 'dashboard') render();
  }

  $('#admin-menu-toggle')?.addEventListener('click', () => {
    const open = $('#admin-sidebar').classList.toggle('is-open');
    $('.admin-shell').classList.toggle('sidebar-open', open);
    $('#admin-menu-toggle').setAttribute('aria-expanded', String(open));
  });
  $('#admin-menu-close')?.addEventListener('click', closeMenu);

  function renderContentFields() {
    const host = $('#content-fields');
    if (!host) return;
    const labels = {
      heroTop: 'Hero heading, first line', heroEm: 'Hero heading, second line', heroSub: 'Hero subtitle',
      announcement: 'Announcement bar', dropNote: 'Promo / collection note', heroOffer: 'Hero offer',
      heroCashback: 'Hero cashback line (leave blank to hide)', heroVoucher: 'Hero voucher text',
      couponCode: 'Checkout coupon code', supportWhatsapp: 'Support WhatsApp number (with country code)',
      supportEmail: 'Support email', faq: 'Frequently asked questions', policies: 'Policies',
    };
    host.innerHTML = contentFields.map(key => {
      const label = labels[key] || key;
      if (key === 'faq' || key === 'policies') return `<label>${label}<textarea name="${key}" rows="6">${escapeHtml(formatPairs(settings[key]))}</textarea><small>One "Question | Answer" per line.</small></label>`;
      return `<label>${label}<input name="${key}" maxlength="160" value="${escapeHtml(settings[key] || '')}"/></label>`;
    }).join('');
  }

  function openEditor(product) {
    const form = $('#product-form');
    form.reset();
    form.elements.id.value = product?.id || '';
    form.elements.name.value = product?.name || '';
    form.elements.price.value = product?.price ?? '';
    SIZES.forEach(size => { form.elements[`stock-${size}`].value = product?.sizes?.[size] ?? 0; });
    form.elements.tag.value = product?.tag || '';
    form.elements.gender.value = product?.gender || 'Men';
    form.elements.fit.value = product?.fit || '';
    form.elements.images.value = productImages(product).join('\n');
    form.elements.colors.value = (product?.colors || []).join(',');
    form.elements.published.checked = product?.published !== false;
    $('#product-dialog-title').textContent = product ? 'Edit product' : 'Add product';
    $('#delete-product').hidden = !product;
    $('#product-dialog').showModal();
  }

  async function uploadImage(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) throw new Error('Choose a JPEG, PNG, WebP or AVIF image.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Images must be 5 MB or smaller.');
    const db = await authClient();
    const name = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80)}`;
    const { error } = await db.storage.from('product-images').upload(name, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    const textarea = $('#product-form').elements.images;
    const reference = `storage:product-images/${name}`;
    textarea.value = textarea.value.trim() ? `${textarea.value.trim()}\n${reference}` : reference;
    notify('Image uploaded. Save the product to publish it.');
  }

  $('#product-upload').addEventListener('change', async e => {
    const input = e.target;
    try { await uploadImage(input.files?.[0]); }
    catch (error) { notify(error.message || 'Image upload failed.'); }
    finally { input.value = ''; }
  });

  $('#product-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget, old = products.find(p => String(p.id) === String(f.elements.id.value));
    const images = f.elements.images.value.split(/[\n,]+/).map(v => v.trim()).filter(Boolean);
    if (!images.length || images.some(image => !image.startsWith('https://') && !/^photo-[a-zA-Z0-9-]+$/.test(image) && !/^storage:product-images\/[A-Za-z0-9._-]+$/.test(image))) {
      notify('Add one or more HTTPS URLs, Unsplash photo IDs or storage:product-images/<file> paths, one per line.');
      return;
    }
    const price = Number(f.elements.price.value);
    if (!Number.isFinite(price) || price < 0) { notify('Enter a valid price.'); return; }
    const sizes = Object.fromEntries(SIZES.map(size => [size, Math.max(0, Math.floor(Number(f.elements[`stock-${size}`].value) || 0))]));
    const colors = f.elements.colors.value.split(',').map(x => x.trim()).filter(x => /^#[0-9a-fA-F]{6}$/.test(x));
    const item = {
      ...(old || {}), id: old?.id || Date.now(), name: f.elements.name.value.trim(), price,
      tag: f.elements.tag.value.trim().toUpperCase(), gender: f.elements.gender.value,
      fit: f.elements.fit.value.trim(), images, image: images[0], colors, sizes,
      published: f.elements.published.checked, badge: old?.badge || '',
    };
    const button = f.querySelector('[type="submit"]');
    button.disabled = true;
    try { if (await saveProduct(item)) { $('#product-dialog').close(); notify('Product saved to the shared catalog.'); } }
    finally { button.disabled = false; }
  });

  $('#delete-product').addEventListener('click', async () => {
    const id = $('#product-form').elements.id.value;
    if (!id || !confirm('Delete this product from the shared catalog?')) return;
    if (await deleteProduct(id)) { $('#product-dialog').close(); notify('Product deleted from the shared catalog.'); }
  });

  document.addEventListener('click', async e => {
    const nav = e.target.closest('[data-page]');
    if (nav) { showPage(nav.dataset.page); return; }
    const go = e.target.closest('[data-goto]');
    if (go) { showPage(go.dataset.goto); return; }
    if (e.target.closest('#add-product')) { openEditor(); return; }
    const edit = e.target.closest('[data-edit]');
    if (edit) { const p = products.find(x => String(x.id) === String(edit.dataset.edit)); if (p) openEditor(p); return; }
    const stock = e.target.closest('[data-stock]');
    if (stock) { await adjustStock(stock.dataset.stock, $('#stock-size').value, Number(stock.dataset.step)); return; }
    const close = e.target.closest('[data-close-support]');
    if (close) {
      try {
        const db = await authClient();
        const { error } = await db.rpc('set_support_status', { p_id: close.dataset.closeSupport, p_status: 'closed' });
        if (error) throw error;
        await loadCatalog(); notify('Request closed.');
      } catch (error) { notify(error.message); }
      return;
    }
    const contact = e.target.closest('[data-close-contact]');
    if (contact) {
      try {
        const db = await authClient();
        const { error } = await db.rpc('set_contact_status', { p_id: contact.dataset.closeContact, p_status: 'closed' });
        if (error) throw error;
        await loadCatalog(); notify('Message closed.');
      } catch (error) { notify(error.message); }
      return;
    }
    const editCoupon = e.target.closest('[data-edit-coupon]');
    if (editCoupon) {
      const c = coupons.find(item => item.code === editCoupon.dataset.editCoupon);
      if (!c) return;
      const form = $('#coupon-form');
      form.elements.code.value = c.code; form.elements.type.value = c.type;
      form.elements.value.value = c.type === 'percent' ? c.value : c.value;
      form.elements.minimum.value = Number(c.min_order_paise) / 100;
      form.elements.maxUses.value = c.max_uses ?? '';
      form.elements.expiresAt.value = c.expires_at ? new Date(c.expires_at).toISOString().slice(0, 16) : '';
      form.elements.active.checked = c.active;
      $('#coupon-status').textContent = 'Editing ' + c.code + '.';
      return;
    }
    const deleteCoupon = e.target.closest('[data-delete-coupon]');
    if (deleteCoupon) {
      const code = deleteCoupon.dataset.deleteCoupon;
      if (!confirm(`Delete coupon ${code}?`)) return;
      try {
        const db = await authClient();
        const { error } = await db.from('coupons').delete().eq('code', code);
        if (error) throw error;
        await log(db, 'delete_coupon', code);
        await loadCatalog(); notify('Coupon deleted.');
      } catch (error) { notify(error.message); }
      return;
    }
    const refund = e.target.closest('[data-refund]');
    if (refund) {
      const status = $(`[data-refund-status="${CSS.escape(refund.dataset.refund)}"]`);
      refund.disabled = true; status.textContent = 'Starting refund…';
      try {
        const db = await authClient();
        const { data } = await db.auth.getSession();
        const base = import.meta.env.VITE_SUPABASE_URL;
        if (!base || !data.session) throw new Error('Sign in again before refunding.');
        const response = await fetch(`${base}/functions/v1/refund-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
          body: JSON.stringify({ order_id: refund.dataset.refund }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Refund could not be started.');
        status.textContent = `Refund ${result.refund_id || ''} started.`;
        notify('Refund started.');
        await loadCatalog();
      } catch (error) { status.textContent = error.message; notify(error.message); refund.disabled = false; }
    }
  });

  $('#product-search').addEventListener('input', () => { $('#products-table').innerHTML = productRows(); $('#mobile-products').innerHTML = mobileRows(); });
  $('#stock-filter').addEventListener('change', () => { $('#products-table').innerHTML = productRows(); $('#mobile-products').innerHTML = mobileRows(); });
  $('#orders-list').addEventListener('change', async e => {
    const select = e.target.closest('[data-order-status]');
    if (!select) return;
    select.disabled = true;
    try {
      const db = await authClient();
      const { error } = await db.rpc('set_order_status', { p_order: select.dataset.orderStatus, p_status: select.value, p_note: `Changed in admin to ${select.value}.` });
      if (error) throw new Error(error.message || 'Could not update the order.');
      await loadCatalog(); notify('Order status updated.');
    } catch (error) { notify(error.message); render(); }
    finally { select.disabled = false; }
  });

  $('#coupon-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, status = $('#coupon-status');
    const code = form.elements.code.value.trim().toUpperCase();
    const type = form.elements.type.value;
    const value = Math.max(0, Math.floor(Number(form.elements.value.value)));
    if (!/^[A-Z0-9_-]{3,32}$/.test(code) || !Number.isFinite(value)) { status.textContent = 'Enter a valid code and value.'; return; }
    if (type === 'percent' && value > 100) { status.textContent = 'Percent discount cannot exceed 100.'; return; }
    const minimum = Math.max(0, Math.round(Number(form.elements.minimum.value || 0) * 100));
    const maxUses = form.elements.maxUses.value ? Math.max(1, Math.floor(Number(form.elements.maxUses.value))) : null;
    const expiresAt = form.elements.expiresAt.value ? new Date(form.elements.expiresAt.value).toISOString() : null;
    const button = form.querySelector('[type="submit"]');
    button.disabled = true; status.textContent = 'Saving…';
    try {
      const db = await authClient();
      const current = coupons.find(c => c.code === code);
      const { error } = await db.from('coupons').upsert({
        code, type, value, min_order_paise: minimum, max_uses: maxUses, expires_at: expiresAt,
        active: form.elements.active.checked,
        used_count: current?.used_count ?? 0,
      }, { onConflict: 'code' });
      if (error) throw error;
      await log(db, 'save_coupon', code, { type, value });
      form.reset(); form.elements.minimum.value = '0'; form.elements.active.checked = true;
      status.textContent = `Coupon ${code} saved.`;
      await loadCatalog(); notify('Coupon saved.');
    } catch (error) { status.textContent = error.message; notify(error.message); }
    finally { button.disabled = false; }
  });

  $('#content-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!sharedCatalog) { notify('Store data is not connected.'); return; }
    const button = e.target.querySelector('button[type="submit"]'), status = $('#content-saved');
    button.disabled = true; status.textContent = 'Saving…';
    const data = {};
    for (const key of contentFields) {
      const raw = e.target.elements[key]?.value || '';
      data[key] = (key === 'faq' || key === 'policies') ? parsePairs(raw, defaultSettings[key]) : String(raw).trim();
    }
    try {
      const db = await authClient();
      const { error } = await db.from('store_settings').upsert({ id: 'storefront', data });
      if (error) throw error;
      await log(db, 'save_content', 'storefront');
      Object.assign(settings, data);
      status.textContent = 'Saved to the storefront.';
      notify('Storefront content saved.');
    } catch (error) { status.textContent = error.message; notify(error.message); }
    finally { button.disabled = false; }
  });

  const downloadCsv = (name, rows) => {
    const safe = value => {
      let s = String(value ?? '');
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(row => row.map(safe).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.hidden = true;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  $('#export-products').addEventListener('click', () => {
    downloadCsv('roxr-product-catalog.csv', [
      ['Name', 'Tag', 'Audience', 'Price INR', 'Stock', 'Published', 'Image URLs'],
      ...products.map(p => [p.name, p.tag, p.gender, p.price, p.stock, p.published ? 'Yes' : 'No', productImages(p).map(image => imageUrl(image)).join(' | ')]),
    ]);
    notify('Catalog download started.');
  });

  $('#export-orders').addEventListener('click', () => {
    downloadCsv('roxr-orders.csv', [
      ['Reference', 'Date', 'Customer', 'Email', 'Phone', 'Items', 'Subtotal INR', 'Discount INR', 'Shipping INR', 'Tax INR', 'Total INR', 'Payment', 'Status'],
      ...orders.map(o => [o.reference, o.created_at, o.customer_name, o.email, o.phone, JSON.stringify(o.items),
        Number(o.subtotal_paise || 0) / 100, Number(o.discount_paise || 0) / 100, Number(o.shipping_paise || 0) / 100,
        Number(o.tax_paise || 0) / 100, Number(o.total_paise) / 100, o.payment_status, o.status]),
    ]);
    notify('Order download started.');
  });

  renderContentFields();
  render();
})();
