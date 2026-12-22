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
  let discountPaise = 0;
  let appliedCoupon = '';
  const requested = String(couponCode || '').trim().toUpperCase();
  if (requested) {
    const { data: redeemed, error: couponError } = await db.rpc('redeem_coupon', { code: requested, subtotal: subtotalPaise });
    if (couponError) throw new Error(/INVALID_COUPON/i.test(couponError.message) ? 'Invalid coupon code.' : 'Coupon could not be applied.');
    discountPaise = Math.min(subtotalPaise, Math.max(0, Number(redeemed?.[0]?.discount_paise || 0)));
    appliedCoupon = requested;
  }

  const { data: storedSettings, error: settingsError } = await db.from('store_settings').select('data').eq('id', 'storefront').maybeSingle();
  if (settingsError) throw settingsError;
  const settings = storedSettings?.data || {};
  const envShipping = Number(Deno.env.get('SHIPPING_PAISE') || 0);
  const configuredShipping = Number(settings.shippingPaise ?? envShipping ?? 0);
  const shippingBase = Number.isFinite(configuredShipping) ? Math.max(0, Math.round(configuredShipping)) : 0;
  const freeShippingThreshold = Number(settings.freeShippingThresholdPaise || 0);
  const discountedSubtotal = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise = Number.isFinite(freeShippingThreshold) && freeShippingThreshold > 0 && discountedSubtotal >= freeShippingThreshold ? 0 : shippingBase;
  const taxInput = Number(Deno.env.get('TAX_RATE_BASIS_POINTS') || 0);
  const taxBasisPoints = Number.isFinite(taxInput) ? Math.max(0, Math.round(taxInput)) : 0;
  const taxPaise = Math.round(subtotalPaise * taxBasisPoints / 10000);
  const totalPaise = subtotalPaise - discountPaise + shippingPaise + taxPaise;
  return {
    lines,
    subtotalPaise,
    couponCode: appliedCoupon,
    discountPaise,
    shippingPaise,
    taxPaise,
    totalPaise,
    reserveItems: lines.map(line => ({ product_id: line.product_id, size: line.size, quantity: line.quantity })),
  };
}

export async function releaseCoupon(db: any, couponCode: string) {
  if (!couponCode) return;
  await db.rpc('release_coupon', { code: couponCode });
}
