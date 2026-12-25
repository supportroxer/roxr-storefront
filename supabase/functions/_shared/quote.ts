type QuoteLine = {
  product_id: string;
  name: string;
  size: string;
  colour: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
};

const sizes = ['S', 'M', 'L', 'XL', 'XXL'];

export async function buildQuote(db: any, rawItems: unknown, couponCode = '') {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 20) {
    throw new Error('Items could not be read. Refresh the bag and try again.');
  }
  const quantities = new Map<string, number>();
  const colours = new Map<string, string>();
  for (const raw of rawItems) {
    const id = String((raw as any)?.id ?? '');
    const size = String((raw as any)?.size ?? '');
    const quantity = Number((raw as any)?.quantity ?? 1);
    if (!id || !sizes.includes(size) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      throw new Error('Items could not be read. Refresh the bag and try again.');
    }
    const key = `${id}|${size}`;
    quantities.set(key, (quantities.get(key) || 0) + quantity);
    colours.set(key, String((raw as any)?.color ?? '').slice(0, 64));
  }
  for (const quantity of quantities.values()) {
    if (quantity > 10) throw new Error('Items could not be read. Refresh the bag and try again.');
  }
  const ids = [...new Set([...quantities.keys()].map(key => key.split('|')[0]))];
  const { data: products, error: productError } = await db.from('products')
    .select('id,name,price_paise,published,archived,images').in('id', ids);
  if (productError) throw productError;
  const productsById = new Map((products || []).map((p: any) => [String(p.id), p]));
  const { data: variants, error: variantError } = await db.from('product_variants')
    .select('product_id,size,stock,reserved').in('product_id', ids);
  if (variantError) throw variantError;
  const available = new Map((variants || []).map((v: any) => [`${v.product_id}|${v.size}`, v]));

  const lines: QuoteLine[] = [];
  for (const [key, quantity] of quantities) {
    const [id, size] = key.split('|');
    const product: any = productsById.get(id);
    const variant: any = available.get(key);
    if (!product || !product.published || product.archived || !variant) throw new Error('This product is no longer available.');
    if (Number(variant.stock) - Number(variant.reserved) < quantity) {
      throw new Error(`${product.name} · size ${size} is sold out.`);
    }
    const unit = Number(product.price_paise);
    if (!Number.isInteger(unit) || unit < 0) throw new Error('This product has an invalid price.');
    lines.push({
      product_id: id,
      name: product.name,
      size,
      colour: colours.get(key) || '',
      unit_price_paise: unit,
      quantity,
      line_total_paise: unit * quantity,
    });
  }

  const subtotalPaise = lines.reduce((sum, line) => sum + line.line_total_paise, 0);

  // Settings first: a settings failure must never burn a coupon redemption.
  const { data: storedSettings, error: settingsError } = await db.from('store_settings').select('data').eq('id', 'storefront').maybeSingle();
  if (settingsError) throw settingsError;
  const settings = storedSettings?.data || {};

  // Coupon is READ-ONLY here (peek): the authoritative claim is
  // redeem_coupon inside create_order_atomic. Mirrors redeem_coupon rules.
  let discountPaise = 0;
  let appliedCoupon = '';
  const requested = String(couponCode || '').trim().toUpperCase();
  if (requested) {
    const { data: coupon, error: couponError } = await db.from('coupons')
      .select('active,expires_at,max_uses,used_count,min_order_paise,type,value')
      .ilike('code', requested).maybeSingle();
    if (couponError) throw couponError;
    const valid = coupon && coupon.active
      && (!coupon.expires_at || new Date(coupon.expires_at) > new Date())
      && (coupon.max_uses == null || Number(coupon.used_count) < Number(coupon.max_uses))
      && Number(coupon.min_order_paise || 0) <= subtotalPaise;
    if (!valid) throw new Error('Invalid coupon code.');
    discountPaise = coupon.type === 'percent'
      ? Math.min(subtotalPaise, Math.round(subtotalPaise * Number(coupon.value || 0) / 100))
      : Math.min(subtotalPaise, Math.max(0, Number(coupon.value || 0)));
    appliedCoupon = requested;
  }

  const envShipping = Number(Deno.env.get('SHIPPING_PAISE') || 0);
  const configuredShipping = Number(settings.shippingPaise ?? envShipping ?? 0);
  const shippingBase = Number.isFinite(configuredShipping) ? Math.max(0, Math.round(configuredShipping)) : 0;
  const freeShippingThreshold = Number(settings.freeShippingThresholdPaise || 0);
  const discountedSubtotal = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise = Number.isFinite(freeShippingThreshold) && freeShippingThreshold > 0 && discountedSubtotal >= freeShippingThreshold ? 0 : shippingBase;
  const taxInput = Number(Deno.env.get('TAX_RATE_BASIS_POINTS') || 0);
  const taxBasisPoints = Number.isFinite(taxInput) ? Math.max(0, Math.round(taxInput)) : 0;
  const taxPaise = Math.round(discountedSubtotal * taxBasisPoints / 10000);
  const totalPaise = subtotalPaise - discountPaise + shippingPaise + taxPaise;
  return {
    lines,
    subtotalPaise,
    couponCode: appliedCoupon,
    discountPaise,
    shippingPaise,
    taxPaise,
    totalPaise,
    // Sorted so concurrent reservations lock variant rows in one global
    // order (no opposite-order deadlocks in reserve_stock).
    reserveItems: lines
      .map(line => ({ product_id: line.product_id, size: line.size, quantity: line.quantity }))
      .sort((a, b) => `${a.product_id}|${a.size}`.localeCompare(`${b.product_id}|${b.size}`)),
  };
}

export async function releaseCoupon(db: any, couponCode: string) {
  if (!couponCode) return;
  const { error } = await db.rpc('release_coupon', { p_code: couponCode });
  if (error) console.error('release_coupon failed', couponCode, error.message);
}
