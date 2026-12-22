import { assertPinServiceable, corsHeaders, errorMessage, fail, json, requireUser, serviceClient, validateCheckout } from '../_shared/server.ts';
import { buildQuote, releaseCoupon } from '../_shared/quote.ts';

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  let db: any;
  let couponCode = '';
  let orderId = '';
  let reserveItems: unknown[] = [];
  let stockReserved = false;
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const input = validateCheckout(body);
    db = serviceClient();
    await assertPinServiceable(db, input.pin);

    const existing = await db.from('orders')
      .select('id,reference,total_paise,discount_paise,coupon_code,payment_provider,razorpay_order_id,payment_status,status')
      .eq('idempotency_key', input.idempotencyKey).eq('customer_id', user.id).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) return json(existing.data);

    if (input.payment !== 'razorpay') return fail('Choose a payment method.', 400);
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !secret) return fail('Payments are not configured yet.', 503);

    const quote = await buildQuote(db, body.items, input.coupon);
    couponCode = quote.couponCode;
    reserveItems = quote.reserveItems;
    const rollback = async (message: string, status: number) => {
      const code = couponCode;
      couponCode = '';
      if (code) await releaseCoupon(db, code);
      if (orderId) { await db.from('orders').delete().eq('id', orderId); orderId = ''; }
      return fail(message, status);
    };

    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${keyId}:${secret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: quote.totalPaise, currency: 'INR', receipt: `ROXR-${Date.now()}` }),
    });
    if (!razorpayResponse.ok) return await rollback('Payment could not be started. Please try again.', 502);
    const razorpayOrder = await razorpayResponse.json();

    const { data: order, error: orderError } = await db.from('orders').insert({
      customer_id: user.id,
      customer_name: input.name,
      email: input.email,
      phone: input.phone,
      delivery_address: input.deliveryAddress,
      items: quote.lines,
      subtotal_paise: quote.subtotalPaise,
      discount_paise: quote.discountPaise,
      coupon_code: quote.couponCode || null,
      shipping_paise: quote.shippingPaise,
      tax_paise: quote.taxPaise,
      total_paise: quote.totalPaise,
      payment_provider: 'razorpay',
      razorpay_order_id: razorpayOrder.id,
      idempotency_key: input.idempotencyKey,
      status: 'pending',
      payment_status: 'unpaid',
    }).select('id,reference,total_paise,discount_paise,coupon_code,razorpay_order_id,payment_status,status').single();
    if (orderError) throw orderError;
    orderId = order.id;

    const { error: itemsError } = await db.from('order_items').insert(quote.lines.map(line => ({
      order_id: order.id,
      product_id: line.product_id,
      name: line.name,
      size: line.size,
      colour: line.colour,
      unit_price_paise: line.unit_price_paise,
      quantity: line.quantity,
      line_total_paise: line.line_total_paise,
    })));
    if (itemsError) throw itemsError;

    const { error: reserveError } = await db.rpc('reserve_stock', { items: reserveItems });
    if (reserveError) return await rollback('An item sold out while you were checking out. Refresh the bag and try again.', 409);
    stockReserved = true;
    const note = `Order created; awaiting payment.${quote.couponCode ? ` Coupon ${quote.couponCode} applied.` : ''}`;
    await db.from('order_events').insert({ order_id: order.id, status: 'pending', payment_status: 'unpaid', note });

    couponCode = '';
    return json({ ...order, key_id: keyId, amount: quote.totalPaise, currency: 'INR' });
  } catch (error) {
    if (db && stockReserved) await db.rpc('release_stock', { items: reserveItems });
    if (db && orderId) await db.from('orders').delete().eq('id', orderId);
    if (db && couponCode) await releaseCoupon(db, couponCode);
    return errorMessage(error, error instanceof Error && /sign in|session/i.test(error.message) ? 401 : 400);
  }
});
