import { authClient } from '../lib/auth.js';
import { escapeHtml } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';
import { contentFields, defaultSettings, formatPairs, parsePairs, whatsappLink } from '../lib/settings.js';
import { allowedPages, canAccess, defaultPage } from '../lib/admin-permissions.js';
import { parseCsv, toCsv } from '../lib/csv.js';
import { createImageSizes, validateImageFile } from '../lib/image-compress.js';
import { ORDER_STATUSES, canTransition } from '../lib/order-flow.js';

(() => {
  const $ = selector => document.querySelector(selector);
  const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
  const PAGE_SIZE = 12;
  let products = [], variants = [], requests = [], orders = [], coupons = [], contacts = [], audit = [];
  let adminUsers = [], newsletter = [], newsletterUnavailable = false, settings = { ...defaultSettings };
  let productPage = 1, orderPage = 1, dashboardRange = 'today';
  let sharedCatalog = false, toastTimer, role = 'support', dashboard = null;

  const money = value => `₹${(Number(value || 0) / 100).toLocaleString('en-IN')}`;
  const mailto = email => `mailto:${encodeURIComponent(String(email || '')).replace(/%40/g, '@').replace(/%2E/gi, '.')}`;
  const dateText = value => (value ? new Date(value).toLocaleString() : '—');
  const productImages = product => Array.isArray(product?.images) && product.images.length
    ? product.images.filter(Boolean) : product?.image ? [product.image] : [];
  const slugFor = (name, id) => `${String(name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product'}-${id}`;
  const lowThreshold = () => Math.max(0, Math.floor(Number(settings.lowStockThreshold ?? 5)));
  const fromRow = (row, rows) => ({
    ...row,
    id: String(row.id),
    name: row.name,
    price: Number(row.price_paise) / 100,
    compareAt: Number(row.compare_at_paise || 0) / 100,
    tag: row.tag || '', gender: row.gender || 'Unisex', fit: row.fit || '', sku: row.sku || '',
    colors: row.colors || [], images: row.images || [], image: (row.images || [])[0] || '',
    badge: row.badge || '', description: row.description || '', slug: row.slug || '',
    seoTitle: row.seo_title || '', seoDescription: row.seo_description || '',
    archived: row.archived === true, published: row.published !== false,
    stock: Number(row.stock) || 0, updated_at: row.updated_at,
    sizes: Object.fromEntries(rows.filter(v => String(v.product_id) === String(row.id)).map(v => [v.size, Number(v.stock)])),
    reserved: Object.fromEntries(rows.filter(v => String(v.product_id) === String(row.id)).map(v => [v.size, Number(v.reserved)])),
  });

  function notify(message, isError = false) {
    const el = $('#admin-toast');
    el.textContent = message;
    el.classList.toggle('error', isError);
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 4000);
  }

  async function withButton(button, action, success, errorHost) {
    const original = button?.disabled;
    if (button) button.disabled = true;
    try {
      const result = await action();
      if (success) notify(typeof success === 'function' ? success(result) : success);
      return result;
    } catch (error) {
      const text = error.message || 'That action could not be completed.';
      if (errorHost) errorHost.textContent = text;
      notify(text, true);
      return undefined;
    } finally {
      if (button) button.disabled = Boolean(original);
    }
  }

  async function log(db, action, target, detail = {}) {
    const { error } = await db.rpc('log_admin_action', { p_action: action, p_target: String(target), p_detail: detail });
    if (error) notify(`Saved, but the audit entry failed: ${error.message}`, true);
  }

  async function invokeAdminUsers(db, body) {
    const { data, error } = await db.functions.invoke('admin-users', { body });
    if (error) {
      let message = error.message || 'Admin user request failed.';
      if (error.context && typeof error.context.json === 'function') {
        try { const details = await error.context.json(); message = details.error || message; } catch { /* keep original */ }
      }
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    return data;
  }

  async function loadCatalog() {
    try {
      const db = await authClient();
      const [productRows, variantRows, saved, supportRows, orderRows, couponRows, contactRows, auditRows, adminRows] = await Promise.all([
        db.from('products').select('*').order('updated_at', { ascending: false }),
        db.from('product_variants').select('product_id,size,stock,reserved'),
        db.from('store_settings').select('data').eq('id', 'storefront').maybeSingle(),
        db.from('support_requests').select('*').order('created_at', { ascending: false }),
        db.from('orders').select('*').order('created_at', { ascending: false }),
        db.from('coupons').select('*').order('created_at', { ascending: false }),
        db.from('contact_messages').select('*').order('created_at', { ascending: false }),
        db.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(100),
        db.from('admin_users').select('user_id,role,created_at'),
      ]);
      const errors = [productRows, variantRows, saved, supportRows, orderRows, couponRows, contactRows, auditRows, adminRows]
        .map(result => result.error).filter(Boolean);
      if (errors.length) throw new Error(errors[0].message || 'Could not load store data.');
      products = (productRows.data || []).map(row => fromRow(row, variantRows.data || []));
      variants = variantRows.data || [];
      requests = supportRows.data || [];
      orders = orderRows.data || [];
      coupons = couponRows.data || [];
      contacts = contactRows.data || [];
      audit = auditRows.data || [];
      adminUsers = adminRows.data || [];
      try {
        const newsletterRows = await db.from('newsletter_subscribers').select('email,created_at,last_subscribed_at,subscribe_count,source').order('last_subscribed_at', { ascending: false });
        if (newsletterRows.error) throw newsletterRows.error;
        newsletter = newsletterRows.data || [];
        newsletterUnavailable = false;
      } catch { newsletter = []; newsletterUnavailable = true; }
      if (saved.data?.data) Object.assign(settings, saved.data.data);
      sharedCatalog = true;
      renderContentFields();
      render();
      if (canAccess(role, 'dashboard')) await loadDashboard();
    } catch (error) {
      sharedCatalog = false;
      notify(`Could not load store data: ${error.message}`, true);
    }
  }

  async function loadDashboard() {
    const host = $('#dashboard-chart');
    if (!host) return;
    try {
      const db = await authClient();
      const { data, error } = await db.rpc('admin_dashboard', { p_range: dashboardRange, p_threshold: lowThreshold() });
      if (error) throw error;
      dashboard = data || {};
      $('#stat-range-orders').textContent = Number(dashboard.orders || 0).toLocaleString('en-IN');
      $('#stat-range-revenue').textContent = money(dashboard.revenue);
      $('#stat-range-aov').textContent = money(dashboard.aov);
      $('#stat-range-pending').textContent = Number(dashboard.pending || 0).toLocaleString('en-IN');
      $('#stat-low').textContent = Number(dashboard.low_stock || 0);
      $('#stat-support').textContent = Number(dashboard.open_support || 0);
      $('#stat-range-orders-label').textContent = dashboardRange === 'today' ? 'Today' : `Last ${dashboard.days} days`;
      const max = Math.max(1, ...(dashboard.chart || []).map(point => Number(point.orders || 0)));
      host.innerHTML = (dashboard.chart || []).map(point => {
        const count = Number(point.orders || 0);
        return `<div class="chart-bar" style="height:${Math.max(4, Math.round(count / max * 100))}%" title="${escapeHtml(point.date)}: ${count}">${count || ''}</div>`;
      }).join('') || '<p class="page-footnote">No orders in this range.</p>';
      $('#top-products').innerHTML = (dashboard.top_products || []).length
        ? dashboard.top_products.map(item => `<div class="compact-row"><b>${escapeHtml(item.name)}</b><span>${Number(item.orders)} orders</span><span>${money(item.revenue)}</span></div>`).join('')
        : '<p class="page-footnote">No sales in this range yet.</p>';
      renderLowStock();
    } catch (error) {
      notify(`Dashboard unavailable: ${error.message}`, true);
    }
  }

  function renderLowStock() {
    const low = products.filter(p => !p.archived && p.published && Number(p.stock) <= lowThreshold());
    $('#low-stock-list').innerHTML = low.length
      ? low.map(p => `<div class="compact-row"><b>${escapeHtml(p.name)}</b><span class="stock-warning">${Number(p.stock)} left</span><button class="text-button" data-edit="${escapeHtml(p.id)}">EDIT</button></div>`).join('')
      : `<p class="page-footnote">All published products have more than ${lowThreshold()} pieces in stock.</p>`;
  }

  function filteredProducts() {
    const q = ($('#product-search')?.value || '').trim().toLowerCase();
    const category = ($('#product-category')?.value || '').trim().toLowerCase();
    const gender = $('#product-gender')?.value || 'all';
    const published = $('#product-published')?.value || 'all';
    const sort = $('#product-sort')?.value || 'updated';
    return products.filter(product => {
      const match = `${product.name} ${product.tag} ${product.fit} ${product.sku}`.toLowerCase().includes(q);
      const categoryMatch = !category || product.tag.toLowerCase().includes(category);
      const genderMatch = gender === 'all' || product.gender === gender;
      const stateMatch = published === 'all'
        || (published === 'published' && product.published && !product.archived)
        || (published === 'hidden' && !product.published && !product.archived)
        || (published === 'archived' && product.archived);
      return match && categoryMatch && genderMatch && stateMatch;
    }).sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'price-low') return a.price - b.price;
      if (sort === 'price-high') return b.price - a.price;
      return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
    });
  }

  function statusOf(product) {
    if (product.archived) return '<span class="status hidden-status">ARCHIVED</span>';
    if (!product.published) return '<span class="status hidden-status">HIDDEN</span>';
    return Number(product.stock) <= lowThreshold() ? '<span class="status low">LOW STOCK</span>' : '<span class="status">PUBLISHED</span>';
  }

  function productActions(product) {
    if (!canAccess(role, 'products')) return '';
    return `<button data-edit="${escapeHtml(product.id)}">EDIT</button><button data-duplicate="${escapeHtml(product.id)}">COPY</button><button data-archive="${escapeHtml(product.id)}">ARCHIVE</button>`;
  }

  function productRows() {
    const list = filteredProducts();
    const start = (productPage - 1) * PAGE_SIZE;
    const visible = list.slice(start, start + PAGE_SIZE);
    $('#product-page-label').textContent = `Page ${productPage} of ${Math.max(1, Math.ceil(list.length / PAGE_SIZE))}`;
    return visible.map(product => `<tr>
      <td><input type="checkbox" data-select-product="${escapeHtml(product.id)}" aria-label="Select ${escapeHtml(product.name)}"/></td>
      <td><div class="product-cell"><img src="${escapeHtml(imageUrl(product.image))}" alt=""/><div><b>${escapeHtml(product.name)}</b><small>${escapeHtml(product.tag)} · ${escapeHtml(product.gender)}</small></div></div></td>
      <td>${money(product.price_paise)}</td><td>${Number(product.stock)}</td><td>${statusOf(product)}</td>
      <td class="row-actions">${productActions(product)}</td></tr>`).join('') || '<tr><td colspan="6">No products match this filter.</td></tr>';
  }

  function mobileRows() {
    const list = filteredProducts();
    const start = (productPage - 1) * PAGE_SIZE;
    return list.slice(start, start + PAGE_SIZE).map(product => `<article class="mobile-product">
      <img src="${escapeHtml(imageUrl(product.image))}" alt=""/><div><b>${escapeHtml(product.name)}</b><small>${money(product.price_paise)} · ${Number(product.stock)} in stock</small><br>${statusOf(product)}</div>
      <div class="row-actions">${productActions(product)}</div></article>`).join('') || '<p class="page-footnote">No matching products.</p>';
  }

  function renderInventory() {
    const map = new Map(products.map(product => [String(product.id), product]));
    const q = ($('#inventory-search')?.value || '').trim().toLowerCase();
    const filter = $('#inventory-filter')?.value || 'all';
    const rows = variants.filter(variant => {
      const product = map.get(String(variant.product_id));
      if (!product || !String(`${product.name} ${product.sku}`).toLowerCase().includes(q)) return false;
      const left = Number(variant.stock) - Number(variant.reserved);
      return filter === 'all' || (filter === 'low' && left <= lowThreshold()) || (filter === 'out' && left <= 0);
    });
    $('#inventory-table').innerHTML = rows.map(variant => {
      const product = map.get(String(variant.product_id));
      const left = Number(variant.stock) - Number(variant.reserved);
      const state = left <= 0 ? 'OUT' : left <= lowThreshold() ? 'LOW' : 'OK';
      return `<tr><td><b>${escapeHtml(product.name)}</b><small>${escapeHtml(product.sku || product.id)}</small></td><td>${escapeHtml(variant.size)}</td>
        <td><input type="number" min="0" step="1" value="${Number(variant.stock)}" data-variant="${escapeHtml(`${variant.product_id}|${variant.size}`)}" aria-label="Stock for ${escapeHtml(product.name)} size ${escapeHtml(variant.size)}"/></td>
        <td>${Number(variant.reserved)}</td><td><span class="status ${state === 'OK' ? '' : 'low'}">${state}</span></td></tr>`;
    }).join('') || '<tr><td colspan="5">No stock rows match this filter.</td></tr>';
    const out = variants.filter(variant => Number(variant.stock) - Number(variant.reserved) <= 0);
    $('#out-of-stock-list').innerHTML = out.length
      ? out.map(variant => {
        const product = map.get(String(variant.product_id));
        return `<div class="compact-row"><b>${escapeHtml(product?.name || variant.product_id)}</b><span>${escapeHtml(variant.size)}</span><span class="stock-warning">OUT</span></div>`;
      }).join('')
      : '<p class="page-footnote">Every size has stock available.</p>';
  }

  function filteredOrders() {
    const q = ($('#order-search')?.value || '').trim().toLowerCase();
    const status = $('#order-status-filter')?.value || 'all';
    const payment = $('#order-payment-filter')?.value || 'all';
    const from = $('#order-from')?.value;
    const to = $('#order-to')?.value;
    return orders.filter(order => {
      const haystack = `${order.reference || ''} ${order.id} ${order.phone || ''} ${order.email || ''} ${order.customer_name || ''}`.toLowerCase();
      const date = new Date(order.created_at);
      return (!q || haystack.includes(q))
        && (status === 'all' || order.status === status)
        && (payment === 'all' || order.payment_status === payment)
        && (!from || date >= new Date(`${from}T00:00:00`))
        && (!to || date <= new Date(`${to}T23:59:59`));
    });
  }

  function renderOrders() {
    const list = filteredOrders();
    const start = (orderPage - 1) * PAGE_SIZE;
    $('#order-page-label').textContent = `Page ${orderPage} of ${Math.max(1, Math.ceil(list.length / PAGE_SIZE))}`;
    const canEdit = canAccess(role, 'orders') && (role === 'owner' || role === 'manager');
    $('#orders-list').innerHTML = list.slice(start, start + PAGE_SIZE).map(order => {
      const options = ORDER_STATUSES.filter(status => canEdit && canTransition(order.status, status))
        .map(status => `<option value="${status}" ${order.status === status ? 'selected' : ''}>${status}</option>`).join('');
      const statusControl = canEdit
        ? `<label>Fulfilment <select data-order-status="${escapeHtml(order.id)}">${options}</select></label><button class="secondary-button" data-order-detail="${escapeHtml(order.id)}">DETAIL ↗</button>`
        : '<button class="secondary-button" data-order-detail="' + escapeHtml(order.id) + '">VIEW DETAIL ↗</button>';
      return `<article class="support-card"><div><h3>Order ${escapeHtml(order.reference || order.id)}</h3>
        <p>${escapeHtml(order.customer_name)} · ${escapeHtml(order.email)} · ${escapeHtml(order.phone)}</p>
        <p>${money(order.total_paise)} · Payment: ${escapeHtml(order.payment_status)} · Status: ${escapeHtml(order.status)} · ${escapeHtml(dateText(order.created_at))}</p>
        <p>${escapeHtml(JSON.stringify(order.delivery_address))}</p></div><div class="form-actions">${statusControl}</div></article>`;
    }).join('') || '<div class="empty-state"><h3>No orders match</h3><p>Adjust the filters or wait for the first order.</p></div>';
  }

  async function showOrderDetail(id) {
    const host = $('#order-detail'), order = orders.find(item => String(item.id) === String(id));
    if (!host || !order) return;
    host.hidden = false;
    host.innerHTML = '<p>Loading order detail…</p>';
    try {
      const db = await authClient();
      const [itemResult, eventResult] = await Promise.all([
        db.from('order_items').select('*').eq('order_id', order.id),
        db.from('order_events').select('*').eq('order_id', order.id).order('created_at'),
      ]);
      if (itemResult.error || eventResult.error) throw new Error((itemResult.error || eventResult.error).message);
      const items = itemResult.data || [], events = eventResult.data || [];
      const canEdit = role === 'owner' || role === 'manager';
      const refundable = order.payment_provider === 'razorpay' && order.payment_status === 'paid';
      host.innerHTML = `<div class="panel-head"><div><p class="eyebrow">ORDER DETAIL</p><h3>${escapeHtml(order.reference || order.id)}</h3></div><button class="text-button" id="order-detail-close">CLOSE ×</button></div>
        <p><b>${escapeHtml(order.customer_name)}</b> · ${escapeHtml(order.email)} · ${escapeHtml(order.phone)}</p>
        <p>${escapeHtml(JSON.stringify(order.delivery_address))}</p>
        <h4>Items</h4>${items.map(item => `<p>${escapeHtml(item.name)} · ${escapeHtml(item.size)} · ${escapeHtml(item.colour || '')} · ${item.quantity} × ${money(item.unit_price_paise)}</p>`).join('') || '<p class="page-footnote">No item snapshots recorded.</p>'}
        <p><b>Payment:</b> ${escapeHtml(order.payment_status)} · ${escapeHtml(order.payment_provider)} · ${money(order.total_paise)}</p>
        ${canEdit ? `<form id="tracking-form" class="content-form"><h4>Tracking</h4><label>Courier<input name="courier" value="${escapeHtml(order.courier || '')}"/></label><label>Tracking number<input name="awb" value="${escapeHtml(order.awb || '')}"/></label><label>Tracking URL<input name="url" value="${escapeHtml(order.tracking_url || '')}"/></label><div class="form-actions"><button class="primary-button" type="submit">SAVE TRACKING</button><span id="tracking-status" role="status"></span></div></form>` : ''}
        <h4>Timeline</h4>${events.map(event => `<p>${escapeHtml(dateText(event.created_at))} · ${escapeHtml(event.status || event.payment_status || 'update')} · ${escapeHtml(event.note || '')}</p>`).join('') || '<p class="page-footnote">No events yet.</p>'}
        <div class="form-actions">
          <button class="secondary-button" id="print-invoice" type="button">PRINT INVOICE</button>
          <button class="secondary-button" id="print-slip" type="button">PRINT PACKING SLIP</button>
          ${canEdit && order.payment_provider === 'cod' && order.payment_status === 'unpaid' && !['cancelled', 'refunded'].includes(order.status) ? '<button class="secondary-button" id="mark-cod-paid" type="button">MARK COD PAID</button>' : ''}
          ${canEdit && refundable ? `<label class="check-label"><input type="checkbox" id="refund-restore"/> Restore stock</label><button class="secondary-button" id="refund-order" type="button">REFUND ↗</button>` : ''}
        </div><p id="order-detail-status" role="status"></p>`;
      $('#order-detail-close')?.addEventListener('click', () => { host.hidden = true; });
      $('#tracking-form')?.addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        await withButton(form.querySelector('button'), async () => {
          const db = await authClient();
          const { error } = await db.rpc('admin_set_order_tracking', {
            p_order: order.id, p_awb: form.elements.awb.value.trim(),
            p_courier: form.elements.courier.value.trim(), p_url: form.elements.url.value.trim(),
          });
          if (error) throw error;
          await loadCatalog(); await showOrderDetail(order.id);
        }, 'Tracking saved.', $('#tracking-status'));
      });
      $('#mark-cod-paid')?.addEventListener('click', async event => {
        if (!confirm(`Mark order ${order.reference || order.id} as paid and deduct stock?`)) return;
        await withButton(event.currentTarget, async () => {
          const db = await authClient();
          const { error } = await db.rpc('admin_mark_cod_paid', { p_order: order.id });
          if (error) throw error;
          await loadCatalog(); await showOrderDetail(order.id);
        }, 'COD marked as paid.', $('#order-detail-status'));
      });
      $('#refund-order')?.addEventListener('click', async event => {
        if (!confirm(`Start a Razorpay refund for ${order.reference || order.id}?`)) return;
        const restore = $('#refund-restore').checked;
        await withButton(event.currentTarget, async () => {
          const db = await authClient();
          const { data } = await db.auth.getSession();
          const base = import.meta.env.VITE_SUPABASE_URL;
          if (!base || !data.session) throw new Error('Sign in again before refunding.');
          const response = await fetch(`${base}/functions/v1/refund-order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
            body: JSON.stringify({ order_id: order.id, restore_stock: restore }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || 'The refund could not be started.');
          await loadCatalog(); await showOrderDetail(order.id);
          return result;
        }, refundResult => `Refund ${refundResult?.refund_id || ''} started.`.trim(), $('#order-detail-status'));
      });
      $('#print-invoice')?.addEventListener('click', () => printOrder(order, items, false));
      $('#print-slip')?.addEventListener('click', () => printOrder(order, items, true));
    } catch (error) {
      host.innerHTML = `<p class="auth-message error">${escapeHtml(error.message)}</p>`;
      notify(error.message, true);
    }
  }

  function printOrder(order, items, packing) {
    const address = order.delivery_address || {};
    $('#print-area').innerHTML = `<h1>${packing ? 'PACKING SLIP' : 'ROXR INVOICE'}</h1>
      <p>Order ${escapeHtml(order.reference || order.id)} · ${escapeHtml(dateText(order.created_at))}</p>
      <p><b>${escapeHtml(address.name || order.customer_name)}</b><br>${escapeHtml(address.address || '')}<br>${escapeHtml(address.city || '')}<br>${escapeHtml(address.pin || '')}</p>
      <table><thead><tr><th>Item</th><th>Size</th><th>Colour</th><th>Qty</th><th>Amount</th></tr></thead><tbody>
      ${items.map(item => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.size)}</td><td>${escapeHtml(item.colour || '')}</td><td>${Number(item.quantity)}</td><td>${money(item.line_total_paise)}</td></tr>`).join('')}
      </tbody></table><h2>Total ${money(order.total_paise)}</h2>`;
    window.print();
  }

  function renderSupport() {
    const normalize = status => ['open', null, undefined].includes(status) ? 'new' : status;
    const statusSelect = (kind, item) => {
      const current = normalize(item.status);
      const options = ['new', 'in_progress', 'resolved']
        .map(status => `<option value="${status}" ${status === current ? 'selected' : ''}>${status.replace('_', ' ')}</option>`).join('');
      return `<select data-inbox-status="${kind}|${escapeHtml(item.id)}">${options}</select>`;
    };
    const assigneeSelect = (kind, item) => {
      const options = adminUsers.map(user =>
        `<option value="${escapeHtml(user.user_id)}" ${user.user_id === item.assignee ? 'selected' : ''}>${escapeHtml(user.user_id.slice(0, 8))} · ${escapeHtml(user.role)}</option>`).join('');
      return `<select data-inbox-assignee="${kind}|${escapeHtml(item.id)}"><option value="">Unassigned</option>${options}</select>`;
    };
    const noteField = (kind, item) =>
      `<textarea data-inbox-note="${kind}|${escapeHtml(item.id)}" rows="2">${escapeHtml(item.internal_note || '')}</textarea>`;
    const filter = $('#support-status-filter')?.value || 'all';
    const supportHtml = requests.filter(item => filter === 'all' || normalize(item.status) === filter).map(item => {
      const wa = whatsappLink(item.phone || '');
      return `<article class="support-card"><div><h3>${escapeHtml(item.reason)}</h3><p>Order ${escapeHtml(item.order_reference)} · ${escapeHtml(item.phone || 'No phone saved')}</p><p>${escapeHtml(item.notes || 'No notes')}</p><small>${escapeHtml(normalize(item.status))} · ${escapeHtml(dateText(item.created_at))}</small></div>
        <label>Status${statusSelect('support', item)}</label>
        <label>Internal note${noteField('support', item)}</label>
        <label>Assignee${assigneeSelect('support', item)}</label>
        <div class="form-actions"><button class="secondary-button" data-inbox-save="support|${escapeHtml(item.id)}">SAVE</button>
        ${item.email ? `<a class="secondary-button" href="${escapeHtml(mailto(item.email))}">REPLY BY EMAIL</a>` : ''}
        ${wa ? `<a class="secondary-button" href="${escapeHtml(wa)}" target="_blank" rel="noopener">WHATSAPP</a>` : ''}</div></article>`;
    }).join('') || '<div class="empty-state"><h3>No support requests</h3></div>';
    $('#support-list').innerHTML = supportHtml;

    const contactCard = item => {
      const wa = whatsappLink(item.phone || '');
      return `<article class="support-card"><div><h3>${escapeHtml(item.name)} · ${escapeHtml(item.email)}</h3><p>${escapeHtml(item.message)}</p><small>${escapeHtml(item.phone || 'No phone')} · ${escapeHtml(normalize(item.status))} · ${escapeHtml(dateText(item.created_at))}</small></div>
        <label>Status${statusSelect('contact', item)}</label>
        <label>Internal note${noteField('contact', item)}</label>
        <label>Assignee${assigneeSelect('contact', item)}</label>
        <div class="form-actions"><button class="secondary-button" data-inbox-save="contact|${escapeHtml(item.id)}">SAVE</button>
        <a class="secondary-button" href="${escapeHtml(mailto(item.email))}">REPLY BY EMAIL</a>
        ${wa ? `<a class="secondary-button" href="${escapeHtml(wa)}" target="_blank" rel="noopener">WHATSAPP</a>` : ''}</div></article>`;
    };
    const visibleContacts = contacts.filter(item => filter === 'all' || normalize(item.status) === filter);
    $('#contact-list').innerHTML = visibleContacts.map(contactCard).join('') || '<div class="empty-state"><h3>No messages</h3></div>';
    $('#inbox-list').innerHTML = visibleContacts.map(contactCard).join('') || '<div class="empty-state"><h3>No messages</h3></div>';
  }

  function render() {
    if (!$('#products-table')) return;
    $('#products-table').innerHTML = productRows();
    $('#mobile-products').innerHTML = mobileRows();
    renderLowStock();
    $('#audit-recent').innerHTML = audit.slice(0, 5).map(row => `<div class="compact-row"><b>${escapeHtml(row.action)}</b><span>${escapeHtml(row.target)}</span><small>${escapeHtml(dateText(row.created_at))}</small></div>`).join('') || '<p class="page-footnote">No changes recorded yet.</p>';
    const query = ($('#audit-search')?.value || '').trim().toLowerCase();
    $('#audit-list').innerHTML = audit.filter(row => `${row.action} ${row.target}`.toLowerCase().includes(query))
      .map(row => `<article class="support-card"><div><h3>${escapeHtml(row.action)}</h3><p>${escapeHtml(row.target)}</p><small>${escapeHtml(dateText(row.created_at))}</small><pre>${escapeHtml(JSON.stringify(row.detail || {}))}</pre></div></article>`).join('') || '<div class="empty-state"><h3>No recorded changes</h3></div>';
    renderOrders();
    renderInventory();
    renderSupport();
    renderCustomers();
    renderNewsletter();
    renderAdminUsers();
    renderSettingsFields();
    renderContentFields();
    $('#coupons-list').innerHTML = coupons.map(coupon => `<article class="support-card"><div><h3>${escapeHtml(coupon.code)} · ${coupon.active ? 'ACTIVE' : 'INACTIVE'}</h3>
      <p>${coupon.type === 'percent' ? `${Number(coupon.value)}% off` : `${money(coupon.value)} off`} · Minimum ${money(coupon.min_order_paise)} · Used ${Number(coupon.used_count)}${coupon.max_uses ? ` / ${Number(coupon.max_uses)}` : ''}</p>
      <small>${coupon.expires_at ? `Expires ${escapeHtml(dateText(coupon.expires_at))}` : 'No expiry'}</small></div>
      <button data-edit-coupon="${escapeHtml(coupon.code)}">EDIT</button><button data-delete-coupon="${escapeHtml(coupon.code)}">DELETE</button></article>`).join('') || '<div class="empty-state"><h3>No coupons yet</h3></div>';
    const form = $('#content-form');
    for (const key of contentFields) {
      const element = form.elements[key];
      if (element) element.value = key === 'faq' || key === 'policies' || key === 'categoryChips' ? formatPairs(settings[key]) : (settings[key] || '');
    }
    $('#low-stock-threshold').value = lowThreshold();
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

  function currentPage() {
    return document.querySelector('.admin-page.active')?.id.replace('page-', '') || 'dashboard';
  }

  function applyRole(nextRole) {
    role = allowedPages(nextRole).length ? nextRole : 'support';
    document.querySelectorAll('.nav-item').forEach(button => { button.hidden = !canAccess(role, button.dataset.page); });
    if (!canAccess(role, currentPage())) showPage(defaultPage(role));
    else render();
  }

  function showPage(name) {
    if (!canAccess(role, name)) { notify('Your role cannot open that section.', true); return; }
    document.querySelectorAll('.admin-page').forEach(page => page.classList.toggle('active', page.id === `page-${name}`));
    document.querySelectorAll('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.page === name));
    $('#page-title').textContent = pageNames[name] || 'Dashboard';
    closeMenu();
    if (name === 'dashboard') loadDashboard();
    if (name === 'orders') renderOrders();
    if (name === 'inventory') renderInventory();
    if (name === 'support' || name === 'inbox') renderSupport();
  }

  $('#admin-menu-toggle')?.addEventListener('click', () => {
    const open = $('#admin-sidebar').classList.toggle('is-open');
    $('.admin-shell').classList.toggle('sidebar-open', open);
    $('#admin-menu-toggle').setAttribute('aria-expanded', String(open));
  });
  $('#admin-menu-close')?.addEventListener('click', closeMenu);

  function customerKey(order) {
    return String(order.email || '').trim().toLowerCase() || String(order.phone || '').trim() || String(order.customer_name || order.id || '').trim().toLowerCase();
  }

  function customerList() {
    const customers = new Map();
    for (const order of orders) {
      const email = String(order.email || '').trim().toLowerCase();
      const phone = String(order.phone || '').trim();
      const key = customerKey(order);
      if (!key) continue;
      const createdAt = String(order.created_at || '');
      const existing = customers.get(key) || {
        key, name: order.customer_name || '', email, phone, orders: 0, total_paise: 0,
        first_order: createdAt, last_order: createdAt, pin: order.delivery_address?.pin || '', city: order.delivery_address?.city || '',
      };
      existing.orders += 1;
      existing.total_paise += Number(order.total_paise || 0);
      existing.name ||= order.customer_name || '';
      existing.email ||= email;
      existing.phone ||= phone;
      existing.pin ||= order.delivery_address?.pin || '';
      existing.city ||= order.delivery_address?.city || '';
      if (!existing.first_order || createdAt < existing.first_order) existing.first_order = createdAt;
      if (!existing.last_order || createdAt > existing.last_order) existing.last_order = createdAt;
      customers.set(key, existing);
    }
    return [...customers.values()].sort((a, b) => String(b.last_order || '').localeCompare(String(a.last_order || '')));
  }

  function renderAdminUsers() {
    const host = $('#admin-users-list');
    if (!host) return;
    host.innerHTML = adminUsers.map(user => `<article class="support-card"><div><h3>${escapeHtml(user.user_id)}</h3><p>${escapeHtml(user.role)} · added ${escapeHtml(dateText(user.created_at))}</p></div><div class="form-two"><label>Role<select data-role-user="${escapeHtml(user.user_id)}"><option value="support" ${user.role === 'support' ? 'selected' : ''}>support</option><option value="manager" ${user.role === 'manager' ? 'selected' : ''}>manager</option><option value="owner" ${user.role === 'owner' ? 'selected' : ''}>owner</option></select></label><button data-remove-user="${escapeHtml(user.user_id)}">REMOVE</button></div></article>`).join('') || '<div class="empty-state"><h3>No admin users</h3></div>';
  }

  function renderCustomers() {
    const host = $('#customers-list');
    if (!host) return;
    const query = ($('#customer-search')?.value || '').trim().toLowerCase();
    const list = customerList().filter(customer => [customer.name, customer.email, customer.phone, customer.pin, customer.city].some(value => String(value || '').toLowerCase().includes(query)));
    host.innerHTML = list.map(customer => `<article class="support-card"><div><h3>${escapeHtml(customer.name || customer.email || 'Customer')}</h3><p>${escapeHtml(customer.email)} · ${escapeHtml(customer.phone)}</p><small>${customer.orders} order${customer.orders === 1 ? '' : 's'} · ${money(customer.total_paise)} · last ${escapeHtml(dateText(customer.last_order))}</small></div><button data-customer-detail="${escapeHtml(customer.key)}">DETAIL</button></article>`).join('') || '<div class="empty-state"><h3>No customers found</h3><p>Orders create customer records. Try another search.</p></div>';
  }

  function renderCustomerDetail(key) {
    const host = $('#customers-list');
    if (!host) return;
    const customer = customerList().find(item => item.key === key);
    if (!customer) { renderCustomers(); return; }
    const history = orders.filter(order => customerKey(order) === key)
      .slice(0, 20)
      .map(order => `<div class="notice-box"><b>${escapeHtml(order.reference || order.id)}</b> · ${money(order.total_paise)} · ${escapeHtml(order.status)}<br><small>${escapeHtml(dateText(order.created_at))}</small></div>`).join('');
    host.innerHTML = `<article class="support-card customer-detail"><h3>${escapeHtml(customer.name || 'Customer')}</h3><p>${escapeHtml(customer.email)} · ${escapeHtml(customer.phone)}</p><p>${customer.orders} orders · ${money(customer.total_paise)}</p><small>${escapeHtml(customer.city || '')}${customer.pin ? ` · PIN ${escapeHtml(customer.pin)}` : ''}</small><button data-customer-back>BACK TO CUSTOMERS</button></article>${history}`;
  }

  function renderNewsletter() {
    const host = $('#newsletter-list');
    if (!host) return;
    if (newsletterUnavailable) {
      host.innerHTML = '<div class="empty-state"><h3>Newsletter list unavailable</h3><p>Admin read access for subscribers is not configured yet. Subscriptions are still being collected from the storefront.</p></div>';
      return;
    }
    const query = ($('#subscriber-search')?.value || '').trim().toLowerCase();
    const list = newsletter.filter(row => String(row.email || '').toLowerCase().includes(query) || String(row.source || '').toLowerCase().includes(query));
    host.innerHTML = list.map(row => `<article class="support-card"><div><h3>${escapeHtml(row.email)}</h3><p>Subscribed ${escapeHtml(dateText(row.created_at))} · last ${escapeHtml(dateText(row.last_subscribed_at))}</p><small>${Number(row.subscribe_count || 1)} subscribe${Number(row.subscribe_count || 1) === 1 ? '' : 's'} · ${escapeHtml(row.source || 'storefront')}</small></div></article>`).join('') || '<div class="empty-state"><h3>No subscribers found</h3></div>';
  }

  function renderContentFields() {
    const host = $('#content-fields');
    if (!host || host.childElementCount) return;
    const labels = {
      heroTop: 'Hero heading, first line', heroEm: 'Hero heading, second line', heroSub: 'Hero subtitle',
      announcement: 'Announcement bar', dropNote: 'Promo / collection note', heroOffer: 'Hero offer',
      heroCashback: 'Hero cashback line (leave blank to hide)', heroVoucher: 'Hero voucher text',
      couponCode: 'Checkout coupon code', supportWhatsapp: 'Support WhatsApp number (with country code)',
      supportEmail: 'Support email', faq: 'Frequently asked questions', policies: 'Policies',
      categoryChips: 'Category chips',
    };
    host.innerHTML = contentFields.map(key => {
      const label = labels[key] || key;
      if (key === 'faq' || key === 'policies' || key === 'categoryChips') return `<label>${label}<textarea name="${key}" rows="6">${escapeHtml(formatPairs(settings[key]))}</textarea><small>${key === 'categoryChips' ? 'One "Label | Filter" per line.' : 'One "Question | Answer" per line.'}</small></label>`;
      return `<label>${label}<input name="${key}" maxlength="160" value="${escapeHtml(settings[key] || '')}"/></label>`;
    }).join('');
  }

  function renderSettingsFields() {
    const host = $('#settings-fields');
    if (!host) return;
    const moneyValue = key => (Number(settings[key] || 0) / 100).toFixed(2);
    const pins = Array.isArray(settings.serviceablePins) ? settings.serviceablePins : String(settings.serviceablePins || '').split(/[\s,]+/).filter(Boolean);
    host.innerHTML = `
      <div class="form-two"><label>Shipping rate (₹ per order)<input name="shippingPaise" type="number" min="0" step="1" value="${moneyValue('shippingPaise')}"/></label><label>Free-shipping threshold (₹, 0 = off)<input name="freeShippingThresholdPaise" type="number" min="0" step="1" value="${moneyValue('freeShippingThresholdPaise')}"/></label></div>
      <label class="check-label"><input name="codEnabled" type="checkbox" ${settings.codEnabled === false ? '' : 'checked'}/> Cash on delivery on</label>
      <label>COD limit (₹ per order, 0 = no limit)<input name="codLimitPaise" type="number" min="0" step="1" value="${moneyValue('codLimitPaise')}"/></label>
      <label>Serviceable PIN codes (one per line or comma-separated; blank = no PIN restriction)<textarea name="serviceablePins" rows="4">${escapeHtml(pins.join('\n'))}</textarea></label>
      <div class="form-two"><label>Support phone<input name="supportPhone" maxlength="80" value="${escapeHtml(settings.supportPhone || '')}"/></label><label>Support email<input name="supportEmail" type="email" maxlength="320" value="${escapeHtml(settings.supportEmail || '')}"/></label></div>
      <div class="form-two"><label>Support WhatsApp number<input name="supportWhatsapp" maxlength="80" value="${escapeHtml(settings.supportWhatsapp || '')}"/></label><label>Seller legal name<input name="sellerLegalName" maxlength="160" value="${escapeHtml(settings.sellerLegalName || '')}"/></label></div>
      <label>Seller legal address<textarea name="sellerAddress" rows="3" maxlength="500">${escapeHtml(settings.sellerAddress || '')}</textarea></label>
      <div class="form-two"><label>GST number<input name="sellerGst" maxlength="80" value="${escapeHtml(settings.sellerGst || '')}"/></label><label>Grievance officer<input name="grievanceOfficer" maxlength="160" value="${escapeHtml(settings.grievanceOfficer || '')}"/></label></div>
    `;
  }

  function renderImageList() {
    const host = $('#product-image-list');
    const textarea = $('#product-form')?.elements.images;
    if (!host || !textarea) return;
    const refs = textarea.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean);
    host.replaceChildren();
    refs.forEach((ref, index) => {
      const card = document.createElement('div');
      card.className = 'image-card';
      card.draggable = true;
      card.dataset.index = String(index);
      const image = document.createElement('img');
      image.src = imageUrl(ref);
      image.alt = '';
      const label = document.createElement('span');
      label.textContent = index === 0 ? 'COVER' : String(index + 1);
      const cover = document.createElement('button');
      cover.type = 'button';
      cover.textContent = 'SET COVER';
      cover.dataset.cover = String(index);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'REMOVE';
      remove.dataset.removeImage = String(index);
      card.addEventListener('dragstart', drag => drag.dataTransfer?.setData('text/plain', String(index)));
      card.addEventListener('dragover', drag => drag.preventDefault());
      card.addEventListener('drop', drag => {
        drag.preventDefault();
        const from = Number(drag.dataTransfer?.getData('text/plain'));
        const refs = textarea.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean);
        if (!Number.isInteger(from) || from === index || from >= refs.length) return;
        const [moved] = refs.splice(from, 1);
        refs.splice(index, 0, moved);
        setImageRefs(refs);
      });
      card.append(image, label, cover, remove);
      host.append(card);
    });
  }

  function setImageRefs(refs) {
    $('#product-form').elements.images.value = refs.join('\n');
    renderImageList();
  }

  function openEditor(product) {
    const form = $('#product-form');
    form.reset();
    form.elements.id.value = product?.id || '';
    form.elements.name.value = product?.name || '';
    form.elements.slug.value = product?.slug || '';
    form.elements.description.value = product?.description || '';
    form.elements.price.value = product?.price ?? '';
    form.elements.compareAt.value = product?.compareAt ?? 0;
    form.elements.tag.value = product?.tag || '';
    form.elements.sku.value = product?.sku || '';
    form.elements.gender.value = product?.gender || 'Men';
    form.elements.fit.value = product?.fit || '';
    form.elements.badge.value = product?.badge || '';
    form.elements.images.value = productImages(product).join('\n');
    form.elements.colors.value = (product?.colors || []).join(',');
    form.elements.seoTitle.value = product?.seoTitle || '';
    form.elements.seoDescription.value = product?.seoDescription || '';
    form.elements.archived.checked = product?.archived === true;
    form.elements.published.checked = product?.published !== false;
    SIZES.forEach(size => { form.elements[`stock-${size}`].value = product?.sizes?.[size] ?? 0; });
    $('#product-dialog-title').textContent = product ? 'Edit product' : 'Add product';
    $('#delete-product').hidden = !product;
    $('#duplicate-product').hidden = !product;
    renderImageList();
    $('#product-dialog').showModal();
  }

  async function uploadImage(file) {
    const safeFile = validateImageFile(file);
    const status = $('#product-upload-status');
    if (status) status.textContent = 'Creating WebP sizes…';
    const sizes = await createImageSizes(safeFile);
    if (status) status.textContent = `Uploading ${sizes.length} sizes…`;
    const db = await authClient();
    const base = globalThis.crypto?.randomUUID?.()?.replace(/-/g, '').slice(0, 16) || `${Date.now()}${Math.random().toString(36).slice(2)}`;
    for (const { width, blob } of sizes) {
      const { error } = await db.storage.from('product-images').upload(`${base}-${width}.webp`, blob, { contentType: 'image/webp', upsert: false });
      if (error) throw error;
    }
    const refs = $('#product-form').elements.images.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean);
    setImageRefs([...refs, `storage:product-images/${base}`]);
    if (status) status.textContent = `${sizes.length} image sizes uploaded.`;
  }

  async function saveProduct(product) {
    if (!sharedCatalog) throw new Error('Store data is not connected.');
    const db = await authClient();
    const pricePaise = Math.round(Number(product.price) * 100);
    const comparePaise = Math.round(Number(product.compareAt || 0) * 100);
    if (!Number.isFinite(pricePaise) || pricePaise < 0) throw new Error('Enter a valid price.');
    if (!Number.isFinite(comparePaise) || comparePaise < 0) throw new Error('Enter a valid compare-at price.');
    if (!product.name || !product.tag) throw new Error('Name and category are required.');
    if (products.some(other => String(other.id) !== String(product.id) && other.slug === product.slug)) throw new Error('That slug is already used.');
    const row = {
      id: String(product.id), name: product.name, price_paise: pricePaise, compare_at_paise: comparePaise,
      tag: product.tag.toUpperCase(), gender: product.gender, fit: product.fit || '',
      colors: product.colors || [], images: productImages(product), badge: product.badge || '',
      description: product.description || '', slug: product.slug, published: product.published !== false,
      archived: product.archived === true, seo_title: product.seoTitle || '',
      seo_description: product.seoDescription || '', sku: product.sku || '',
      stock: SIZES.reduce((sum, size) => sum + Number(product.sizes?.[size] || 0), 0),
    };
    const stocks = Object.fromEntries(SIZES.map(size => [size, Math.max(0, Math.floor(Number(product.sizes?.[size] || 0)))]));
    const { error } = await db.rpc('admin_save_product', { p_product: row, p_stocks: stocks });
    if (error) throw new Error(error.message || 'Could not save product.');
    await loadCatalog();
  }

  $('#admin-invite-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget, status = $('#admin-invite-status');
    const email = form.elements.email.value.trim().toLowerCase();
    const role = form.elements.role.value;
    await withButton(form.querySelector('[type="submit"]'), async () => {
      const db = await authClient();
      await invokeAdminUsers(db, { action: 'invite', email, role });
      form.reset();
      status.textContent = `Invite sent to ${email}.`;
      await loadCatalog();
    }, `Invite sent to ${email}.`, status);
  });

  document.querySelectorAll('#admin-users-list').forEach(host => host.addEventListener('change', async event => {
    const select = event.target.closest('[data-role-user]');
    if (!select) return;
    await withButton(select, async () => {
      const db = await authClient();
      await invokeAdminUsers(db, { action: 'update-role', user_id: select.dataset.roleUser, role: select.value });
      await loadCatalog();
    }, 'Admin role updated.');
  }));

  document.addEventListener('click', async event => {
    const target = event.target;
    const nav = target.closest('[data-page]');
    if (nav) { showPage(nav.dataset.page); return; }
    const go = target.closest('[data-goto]');
    if (go) { showPage(go.dataset.goto); return; }
    if (target.closest('#add-product')) { openEditor(); return; }
    const edit = target.closest('[data-edit]');
    if (edit) { const product = products.find(item => String(item.id) === String(edit.dataset.edit)); if (product) openEditor(product); return; }
    const duplicate = target.closest('[data-duplicate]');
    if (duplicate) {
      const product = products.find(item => String(item.id) === String(duplicate.dataset.duplicate));
      if (!product) return;
      const id = `p-${Date.now()}`, slug = `${product.slug || slugFor(product.name, id)}-copy-${id}`.slice(0, 120).replace(/[^a-z0-9-]/g, '-');
      await withButton(duplicate, async () => {
        const db = await authClient();
        const { error } = await db.rpc('admin_duplicate_product', { p_id: String(product.id), p_new_id: id, p_slug: slug });
        if (error) throw error;
        await loadCatalog();
      }, 'Product duplicated as an unpublished draft.');
      return;
    }
    const archive = target.closest('[data-archive]');
    if (archive) {
      if (!confirm('Archive this product and hide it from the storefront?')) return;
      await withButton(archive, async () => {
        const db = await authClient();
        const { error } = await db.rpc('admin_bulk_products', { p_ids: [archive.dataset.archive], p_action: 'archive' });
        if (error) throw error;
        await loadCatalog();
      }, 'Product archived.');
      return;
    }
    const cover = target.closest('[data-cover]');
    if (cover) {
      const refs = productImages({ images: $('#product-form').elements.images.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean) });
      const index = Number(cover.dataset.cover);
      setImageRefs([refs[index], ...refs.filter((_, i) => i !== index)]);
      return;
    }
    const removeImage = target.closest('[data-remove-image]');
    if (removeImage) {
      const textarea = $('#product-form').elements.images;
      const refs = textarea.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean);
      const [ref] = refs.splice(Number(removeImage.dataset.removeImage), 1);
      if (ref?.startsWith('storage:product-images/') && !confirm('Delete this uploaded image from storage?')) return;
      if (ref?.startsWith('storage:product-images/')) {
        try {
          const db = await authClient();
          const object = ref.slice('storage:product-images/'.length);
          const names = object.endsWith('.webp') ? [object] : [320, 480, 640, 960, 1280, 1600].map(width => `${object}-${width}.webp`);
          const { error } = await db.storage.from('product-images').remove(names);
          if (error) throw error;
        } catch (error) { notify(error.message, true); return; }
      }
      setImageRefs(refs);
      notify('Image removed.');
      return;
    }
    const bulk = target.closest('[data-bulk]');
    if (bulk) {
      const ids = [...document.querySelectorAll('[data-select-product]:checked')].map(input => input.dataset.selectProduct);
      if (!ids.length) { notify('Select at least one product.', true); return; }
      const action = bulk.dataset.bulk;
      if ((action === 'archive' || action === 'delete') && !confirm(`Archive ${ids.length} selected product(s)?`)) return;
      const percent = Number($('#bulk-price-percent').value) || 0;
      if (action === 'price' && percent === 0) { notify('Enter a non-zero percentage.', true); return; }
      await withButton(bulk, async () => {
        const db = await authClient();
        const { data, error } = await db.rpc('admin_bulk_products', {
          p_ids: ids, p_action: action === 'delete' ? 'archive' : action, p_percent: percent,
        });
        if (error) throw error;
        await loadCatalog();
        return data;
      }, `${ids.length} product(s) updated.`);
      return;
    }
    const orderDetail = target.closest('[data-order-detail]');
    if (orderDetail) { await showOrderDetail(orderDetail.dataset.orderDetail); return; }
    const customerDetail = target.closest('[data-customer-detail]');
    if (customerDetail) { renderCustomerDetail(customerDetail.dataset.customerDetail); return; }
    if (target.closest('[data-customer-back]')) { renderCustomers(); return; }
    const removeUser = target.closest('[data-remove-user]');
    if (removeUser) {
      const userId = removeUser.dataset.removeUser;
      if (!confirm('Remove this admin user and revoke access?')) return;
      await withButton(removeUser, async () => {
        const db = await authClient();
        await invokeAdminUsers(db, { action: 'remove', user_id: userId });
        await loadCatalog();
      }, 'Admin user removed.');
      return;
    }
    const couponEdit = target.closest('[data-edit-coupon]');
    if (couponEdit) {
      const coupon = coupons.find(item => item.code === couponEdit.dataset.editCoupon);
      if (!coupon) return;
      const form = $('#coupon-form');
      form.elements.code.value = coupon.code;
      form.elements.type.value = coupon.type;
      form.elements.value.value = coupon.type === 'percent' ? coupon.value : Number(coupon.value) / 100;
      form.elements.minimum.value = Number(coupon.min_order_paise) / 100;
      form.elements.maxUses.value = coupon.max_uses ?? '';
      form.elements.expiresAt.value = coupon.expires_at ? new Date(coupon.expires_at).toISOString().slice(0, 16) : '';
      form.elements.active.checked = coupon.active;
      $('#coupon-status').textContent = `Editing ${coupon.code}.`;
      return;
    }
    const couponDelete = target.closest('[data-delete-coupon]');
    if (couponDelete) {
      if (!confirm(`Delete coupon ${couponDelete.dataset.deleteCoupon}?`)) return;
      await withButton(couponDelete, async () => {
        const db = await authClient();
        const { error } = await db.from('coupons').delete().eq('code', couponDelete.dataset.deleteCoupon);
        if (error) throw error;
        await log(db, 'delete_coupon', couponDelete.dataset.deleteCoupon);
        await loadCatalog();
      }, 'Coupon deleted.');
      return;
    }
    const inboxSave = target.closest('[data-inbox-save]');
    if (inboxSave) {
      const [table, id] = inboxSave.dataset.inboxSave.split('|');
      await withButton(inboxSave, async () => {
        const db = await authClient();
        const status = document.querySelector(`[data-inbox-status="${CSS.escape(inboxSave.dataset.inboxSave)}"]`).value;
        const note = document.querySelector(`[data-inbox-note="${CSS.escape(inboxSave.dataset.inboxSave)}"]`).value;
        const assigneeValue = document.querySelector(`[data-inbox-assignee="${CSS.escape(inboxSave.dataset.inboxSave)}"]`).value;
        const { error } = await db.rpc('admin_set_inbox_item', {
          p_table: table === 'support' ? 'support_requests' : 'contact_messages',
          p_id: id, p_status: status, p_note: note, p_assignee: assigneeValue || null,
        });
        if (error) throw error;
        await loadCatalog();
      }, 'Inbox item updated.');
    }
  });

  $('#product-upload')?.addEventListener('change', async event => {
    const input = event.target;
    const status = $('#product-upload-status');
    try {
      if (input.files?.[0]) await uploadImage(input.files[0]);
      notify('Image uploaded. Save the product to publish it.');
    } catch (error) {
      if (status) status.textContent = error.message;
      notify(error.message, true);
    } finally { input.value = ''; }
  });

  $('#product-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const refs = form.elements.images.value.split(/[\n,]+/).map(value => value.trim()).filter(Boolean);
    if (!refs.length || refs.some(ref => !/^(https?:\/\/\S+|storage:product-images\/[A-Za-z0-9._-]+|photo-[a-zA-Z0-9-]+)$/.test(ref))) {
      notify('Add at least one HTTPS URL or uploaded image reference.', true); return;
    }
    const price = Number(form.elements.price.value), compareAt = Number(form.elements.compareAt.value || 0);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(compareAt) || compareAt < 0) { notify('Enter valid prices.', true); return; }
    const colors = form.elements.colors.value.split(',').map(value => value.trim()).filter(value => /^#[0-9a-fA-F]{6}$/.test(value));
    const id = form.elements.id.value || `p-${Date.now()}`;
    const slug = form.elements.slug.value.trim() || slugFor(form.elements.name.value, id);
    const item = {
      id, name: form.elements.name.value.trim(), slug, price, compareAt,
      tag: form.elements.tag.value.trim().toUpperCase(), gender: form.elements.gender.value,
      sku: form.elements.sku.value.trim(), fit: form.elements.fit.value.trim(), badge: form.elements.badge.value.trim(),
      images: refs, image: refs[0], colors,
      description: form.elements.description.value.trim(), seoTitle: form.elements.seoTitle.value.trim(),
      seoDescription: form.elements.seoDescription.value.trim(),
      sizes: Object.fromEntries(SIZES.map(size => [size, Math.max(0, Math.floor(Number(form.elements[`stock-${size}`].value) || 0))])),
      published: form.elements.published.checked, archived: form.elements.archived.checked,
    };
    const button = form.querySelector('[type="submit"]');
    const saved = await withButton(button, async () => { await saveProduct(item); }, 'Product saved.');
    if (saved !== undefined) $('#product-dialog').close();
  });

  $('#product-dialog-close')?.addEventListener('click', () => $('#product-dialog').close());
  $('#product-dialog-cancel')?.addEventListener('click', () => $('#product-dialog').close());

  $('#delete-product')?.addEventListener('click', async event => {
    const id = $('#product-form').elements.id.value;
    if (!id || !confirm('Archive this product? It will be hidden from the storefront.')) return;
    await withButton(event.currentTarget, async () => {
      const db = await authClient();
      const { error } = await db.rpc('admin_bulk_products', { p_ids: [id], p_action: 'archive' });
      if (error) throw error;
      await loadCatalog();
    }, 'Product archived.');
    $('#product-dialog').close();
  });

  const redrawProducts = () => { $('#products-table').innerHTML = productRows(); $('#mobile-products').innerHTML = mobileRows(); };
  ['#product-search', '#product-category', '#product-gender', '#product-published', '#product-sort'].forEach(selector => {
    $(selector)?.addEventListener('input', redrawProducts);
    $(selector)?.addEventListener('change', redrawProducts);
  });
  $('#product-reset')?.addEventListener('click', () => {
    $('#product-search').value = ''; $('#product-category').value = ''; $('#product-gender').value = 'all';
    $('#product-published').value = 'all'; $('#product-sort').value = 'updated'; productPage = 1; redrawProducts();
  });
  $('#product-prev')?.addEventListener('click', () => { productPage = Math.max(1, productPage - 1); redrawProducts(); });
  $('#product-next')?.addEventListener('click', () => { productPage += 1; redrawProducts(); });
  document.addEventListener('change', event => {
    const checkbox = event.target.closest('[data-select-product]');
    if (checkbox) {
      $('#product-selected').textContent = `${document.querySelectorAll('[data-select-product]:checked').length} selected`;
      $('#product-bulk-bar').hidden = false;
    }
  });

  $('#subscriber-search')?.addEventListener('input', renderNewsletter);
$('#export-subscribers')?.addEventListener('click', () => {
  const rows = [['Email', 'Created', 'Last subscribed', 'Subscribe count', 'Source']];
  newsletter.forEach(row => rows.push([row.email, row.created_at, row.last_subscribed_at, row.subscribe_count, row.source]));
  downloadCsv('roxr-newsletter.csv', rows);
});
$('#customer-search')?.addEventListener('input', renderCustomers);
$('#export-customers')?.addEventListener('click', () => {
  const rows = [['Name', 'Email', 'Phone', 'Orders', 'Total spent INR', 'First order', 'Last order', 'PIN', 'City']];
  customerList().forEach(customer => rows.push([
    customer.name, customer.email, customer.phone, customer.orders, Number(customer.total_paise || 0) / 100,
    customer.first_order, customer.last_order, customer.pin, customer.city,
  ]));
  downloadCsv('roxr-customers.csv', rows);
});

$('#inventory-search')?.addEventListener('input', renderInventory);
  $('#inventory-filter')?.addEventListener('change', renderInventory);
  $('#low-stock-threshold')?.addEventListener('change', async event => {
    const input = event.currentTarget;
    await withButton(input, async () => {
      const db = await authClient();
      const data = { ...settings, lowStockThreshold: Math.max(0, Math.floor(Number(input.value))) };
      const { error } = await db.from('store_settings').upsert({ id: 'storefront', data });
      if (error) throw error;
      settings.lowStockThreshold = data.lowStockThreshold;
      renderInventory();
      if (canAccess(role, 'dashboard')) await loadDashboard();
    }, 'Low-stock threshold saved.');
  });
  $('#inventory-table')?.addEventListener('change', async event => {
    const input = event.target.closest('[data-variant]');
    if (!input) return;
    const [productId, size] = input.dataset.variant.split('|');
    const variant = variants.find(item => String(item.product_id) === String(productId) && item.size === size);
    const previous = Number(variant?.stock ?? input.value);
    const next = Math.max(0, Math.floor(Number(input.value)));
    if (variant) variant.stock = next;
    const product = products.find(item => String(item.id) === String(productId));
    if (product) product.stock = variants.filter(item => String(item.product_id) === String(productId))
      .reduce((sum, item) => sum + Math.max(0, item.stock - item.reserved), 0);
    input.disabled = true;
    try {
      const db = await authClient();
      const { error } = await db.rpc('admin_set_variant_stock', { p_product_id: productId, p_size: size, p_stock: next });
      if (error) throw error;
      renderInventory(); renderLowStock();
      notify('Stock updated.');
    } catch (error) {
      if (variant) variant.stock = previous;
      input.value = previous;
      notify(error.message, true);
    } finally { input.disabled = false; }
  });

  ['#order-search', '#order-status-filter', '#order-payment-filter', '#order-from', '#order-to'].forEach(selector => {
    $(selector)?.addEventListener('input', () => { orderPage = 1; renderOrders(); });
    $(selector)?.addEventListener('change', () => { orderPage = 1; renderOrders(); });
  });
  $('#order-reset')?.addEventListener('click', () => {
    ['#order-search', '#order-from', '#order-to'].forEach(selector => { $(selector).value = ''; });
    $('#order-status-filter').value = 'all'; $('#order-payment-filter').value = 'all'; orderPage = 1; renderOrders();
  });
  $('#order-prev')?.addEventListener('click', () => { orderPage = Math.max(1, orderPage - 1); renderOrders(); });
  $('#order-next')?.addEventListener('click', () => { orderPage += 1; renderOrders(); });
  $('#orders-list')?.addEventListener('change', async event => {
    const select = event.target.closest('[data-order-status]');
    if (!select) return;
    const order = orders.find(item => String(item.id) === String(select.dataset.orderStatus));
    if (!order || !canTransition(order.status, select.value)) { select.value = order?.status || 'pending'; notify('That status change is not allowed.', true); return; }
    if (['cancelled', 'returned', 'refunded'].includes(select.value) && !confirm(`Change order to ${select.value}?`)) { select.value = order.status; return; }
    select.disabled = true;
    try {
      const db = await authClient();
      const { error } = await db.rpc('set_order_status', { p_order: order.id, p_status: select.value, p_note: `Changed in admin to ${select.value}.` });
      if (error) throw error;
      await loadCatalog();
      notify('Order status updated.');
    } catch (error) {
      select.value = order.status;
      notify(error.message, true);
    } finally { select.disabled = false; }
  });

  document.querySelectorAll('[data-range]').forEach(button => button.addEventListener('click', async () => {
    dashboardRange = button.dataset.range;
    document.querySelectorAll('[data-range]').forEach(item => item.classList.toggle('active', item === button));
    await withButton(button, loadDashboard);
  }));

  $('#support-status-filter')?.addEventListener('change', renderSupport);
  $('#audit-search')?.addEventListener('input', render);

  $('#coupon-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget, status = $('#coupon-status');
    const code = form.elements.code.value.trim().toUpperCase();
    const type = form.elements.type.value;
    const entered = Number(form.elements.value.value);
    const value = Math.max(0, Math.floor(type === 'flat' ? entered * 100 : entered));
    if (!/^[A-Z0-9_-]{3,32}$/.test(code) || !Number.isFinite(value)) { status.textContent = 'Enter a valid code and value.'; return; }
    if (type === 'percent' && value > 100) { status.textContent = 'Percent discount cannot exceed 100.'; return; }
    const minimum = Math.max(0, Math.round(Number(form.elements.minimum.value || 0) * 100));
    const maxUses = form.elements.maxUses.value ? Math.max(1, Math.floor(Number(form.elements.maxUses.value))) : null;
    const expiresAt = form.elements.expiresAt.value ? new Date(form.elements.expiresAt.value).toISOString() : null;
    await withButton(form.querySelector('[type="submit"]'), async () => {
      const db = await authClient();
      const current = coupons.find(item => item.code === code);
      const { error } = await db.from('coupons').upsert({
        code, type, value, min_order_paise: minimum, max_uses: maxUses, expires_at: expiresAt,
        active: form.elements.active.checked, used_count: current?.used_count ?? 0,
      }, { onConflict: 'code' });
      if (error) throw error;
      await log(db, 'save_coupon', code, { type, value });
      form.reset(); form.elements.minimum.value = '0'; form.elements.active.checked = true;
      status.textContent = `Coupon ${code} saved.`;
      await loadCatalog();
    }, `Coupon ${code} saved.`, status);
  });

  $('#settings-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!sharedCatalog) { notify('Store data is not connected.', true); return; }
    const form = event.currentTarget, status = $('#settings-status');
    const rupees = name => Math.round(Number(form.elements[name].value || 0) * 100);
    const rawPins = String(form.elements.serviceablePins.value || '').split(/[\s,]+/).map(pin => pin.trim()).filter(Boolean);
    const invalidPin = rawPins.find(pin => !/^[1-9][0-9]{5}$/.test(pin));
    if (invalidPin) { status.textContent = `Invalid PIN code: ${invalidPin}. Use six digits.`; return; }
    const numeric = ['shippingPaise', 'freeShippingThresholdPaise', 'codLimitPaise'].map(rupees);
    if (numeric.some(value => !Number.isFinite(value) || value < 0)) { status.textContent = 'Enter valid non-negative amounts.'; return; }
    const patch = {
      shippingPaise: numeric[0],
      freeShippingThresholdPaise: numeric[1],
      codLimitPaise: numeric[2],
      codEnabled: form.elements.codEnabled.checked,
      serviceablePins: rawPins,
      supportPhone: form.elements.supportPhone.value.trim(),
      supportEmail: form.elements.supportEmail.value.trim(),
      supportWhatsapp: form.elements.supportWhatsapp.value.trim(),
      sellerLegalName: form.elements.sellerLegalName.value.trim(),
      sellerAddress: form.elements.sellerAddress.value.trim(),
      sellerGst: form.elements.sellerGst.value.trim(),
      grievanceOfficer: form.elements.grievanceOfficer.value.trim(),
    };
    if (patch.supportEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(patch.supportEmail)) { status.textContent = 'Enter a valid support email.'; return; }
    await withButton(form.querySelector('[type="submit"]'), async () => {
      const db = await authClient();
      const { error } = await db.from('store_settings').upsert({ id: 'storefront', data: { ...settings, ...patch } });
      if (error) throw error;
      await log(db, 'save_settings', 'storefront');
      Object.assign(settings, patch);
      status.textContent = 'Settings saved.';
    }, 'Settings saved.', status);
  });

  $('#admin-invite-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget, status = $('#admin-invite-status');
    if (!canAccess(role, 'admin-users')) { status.textContent = 'Only owners can manage admin users.'; return; }
    const userId = String(form.elements.user_id.value || '').trim().toLowerCase();
    const newRole = form.elements.role.value;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(userId)) { status.textContent = 'Enter a valid user UUID.'; return; }
    await withButton(form.querySelector('[type="submit"]'), async () => {
      const db = await authClient();
      const { error } = await db.from('admin_users').insert({ user_id: userId, role: newRole });
      if (error) throw error;
      await log(db, 'invite_admin_user', userId);
      const { data, error: loadError } = await db.from('admin_users').select('user_id,role,created_at');
      if (loadError) throw loadError;
      adminUsers = data || [];
      renderAdminUsers();
      form.reset();
      status.textContent = 'Admin user added.';
    }, 'Admin user added.', status);
  });

  $('#admin-users-list')?.addEventListener('change', async event => {
    const select = event.target.closest('[data-role-user]');
    if (!select) return;
    if (!canAccess(role, 'admin-users')) { notify('Only owners can manage admin users.', true); renderAdminUsers(); return; }
    const userId = select.dataset.roleUser, newRole = select.value;
    await withButton(select, async () => {
      const db = await authClient();
      const { data: session } = await db.auth.getUser();
      if (session.user?.id === userId && newRole !== 'owner') throw new Error('You cannot demote your own account.');
      const { error } = await db.from('admin_users').update({ role: newRole }).eq('user_id', userId);
      if (error) throw error;
      await log(db, 'change_admin_role', userId);
      adminUsers = adminUsers.map(user => user.user_id === userId ? { ...user, role: newRole } : user);
      renderAdminUsers();
    }, 'Admin role updated.');
  });

  $('#admin-users-list')?.addEventListener('click', async event => {
    const remove = event.target.closest('[data-remove-user]');
    if (!remove) return;
    if (!canAccess(role, 'admin-users')) { notify('Only owners can manage admin users.', true); return; }
    const userId = remove.dataset.removeUser;
    if (!confirm(`Remove admin access for ${userId}?`)) return;
    await withButton(remove, async () => {
      const db = await authClient();
      const { data: session } = await db.auth.getUser();
      if (session.user?.id === userId) throw new Error('You cannot remove your own account.');
      const { error } = await db.from('admin_users').delete().eq('user_id', userId);
      if (error) throw error;
      await log(db, 'remove_admin_user', userId);
      adminUsers = adminUsers.filter(user => user.user_id !== userId);
      renderAdminUsers();
    }, 'Admin user removed.');
  });

  $('#content-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!sharedCatalog) { notify('Store data is not connected.', true); return; }
    const form = event.currentTarget, status = $('#content-saved'), data = {};
    for (const key of contentFields) {
      const raw = form.elements[key]?.value || '';
      data[key] = key === 'faq' || key === 'policies' || key === 'categoryChips' ? parsePairs(raw, defaultSettings[key]) : String(raw).trim();
    }
    await withButton(form.querySelector('[type="submit"]'), async () => {
      const db = await authClient();
      const { error } = await db.from('store_settings').upsert({ id: 'storefront', data: { ...settings, ...data } });
      if (error) throw error;
      await log(db, 'save_content', 'storefront');
      Object.assign(settings, data);
      status.textContent = 'Saved to the storefront.';
    }, 'Storefront content saved.', status);
  });

  $('#import-products')?.addEventListener('click', () => $('#import-products-file').click());
  $('#import-products-file')?.addEventListener('change', async event => {
    const input = event.target, file = input.files?.[0];
    if (!file) return;
    const button = $('#import-products');
    button.disabled = true;
    try {
      const rows = parseCsv(await file.text());
      const headers = (rows.shift() || []).map(value => value.trim().toLowerCase());
      const cell = (row, name) => row[headers.indexOf(name)] || '';
      let imported = 0;
      for (const row of rows) {
        if (!cell(row, 'name')) continue;
        const id = `p-${Date.now()}-${imported}`;
        await saveProduct({
          id, name: cell(row, 'name'), slug: cell(row, 'slug') || slugFor(cell(row, 'name'), id),
          price: Number(cell(row, 'price') || 0), compareAt: Number(cell(row, 'compare_at') || 0),
          tag: cell(row, 'category') || cell(row, 'tag') || 'APPAREL', gender: cell(row, 'gender') || 'Unisex',
          sku: cell(row, 'sku') || '', fit: cell(row, 'fit') || '', badge: cell(row, 'badge') || '',
          description: cell(row, 'description') || '',
          images: (cell(row, 'images') || '').split('|').map(value => value.trim()).filter(Boolean),
          colors: (cell(row, 'colors') || '').split('|').map(value => value.trim()).filter(Boolean),
          sizes: Object.fromEntries(SIZES.map(size => [size, Number(cell(row, `stock_${size.toLowerCase()}`) || 0)])),
          published: cell(row, 'published') !== 'false', archived: false,
          seoTitle: cell(row, 'seo_title') || '', seoDescription: cell(row, 'seo_description') || '',
        });
        imported += 1;
      }
      notify(`Imported ${imported} product(s).`);
    } catch (error) {
      notify(`Import failed: ${error.message}`, true);
    } finally { button.disabled = false; input.value = ''; }
  });

  $('#export-products')?.addEventListener('click', () => {
    const rows = [['name', 'slug', 'sku', 'price', 'compare_at', 'category', 'gender', 'fit', 'badge', 'description', 'colors', 'images',
      ...SIZES.map(size => `stock_${size.toLowerCase()}`), 'published', 'seo_title', 'seo_description']];
    products.forEach(product => rows.push([
      product.name, product.slug, product.sku || '', product.price, product.compareAt, product.tag, product.gender, product.fit,
      product.badge, product.description, (product.colors || []).join('|'), productImages(product).join('|'),
      ...SIZES.map(size => product.sizes?.[size] || 0), product.published && !product.archived ? 'true' : 'false',
      product.seoTitle, product.seoDescription,
    ]));
    downloadCsv('roxr-products.csv', rows);
  });

  $('#export-orders')?.addEventListener('click', () => {
    const rows = [['Reference', 'Date', 'Customer', 'Email', 'Phone', 'Items', 'Subtotal INR', 'Discount INR', 'Shipping INR', 'Tax INR', 'Total INR', 'Payment', 'Status', 'Courier', 'Tracking']];
    filteredOrders().forEach(order => rows.push([
      order.reference, order.created_at, order.customer_name, order.email, order.phone, JSON.stringify(order.items),
      Number(order.subtotal_paise || 0) / 100, Number(order.discount_paise || 0) / 100,
      Number(order.shipping_paise || 0) / 100, Number(order.tax_paise || 0) / 100,
      Number(order.total_paise) / 100, order.payment_status, order.status, order.courier || '', order.awb || '',
    ]));
    downloadCsv('roxr-orders.csv', rows);
  });

  function downloadCsv(name, rows) {
    const url = URL.createObjectURL(new Blob(['\ufeff' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = name; link.hidden = true;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('CSV download started.');
  }

  window.addEventListener('roxr:admin-authenticated', event => {
    applyRole(event.detail?.role || 'support');
    loadCatalog();
  });
  renderContentFields();
  render();
})();
