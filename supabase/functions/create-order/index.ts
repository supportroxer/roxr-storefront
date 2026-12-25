import { assertPinServiceable, corsHeaders, errorMessage, fail, json, requireUser, serviceClient, validateCheckout } from '../_shared/server.ts';
import { buildQuote } from '../_shared/quote.ts';

const ORDER_SELECT = 'id,reference,total_paise,discount_paise,coupon_code,payment_provider,razorpay_order_id,razorpay_payment_id,payment_status,status';

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const input = validateCheckout(body);
    const db = serviceClient();
    await assertPinServiceable(db, input.pin);

    const existing = await db.from('orders')
      .select(ORDER_SELECT)
      .eq('idempotency_key', input.idempotencyKey).eq('customer_id', user.id).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) {
      if (existing.data.payment_provider !== 'razorpay') return fail('This checkout was already started with a different payment method.', 409);
      const keyId = Deno.env.get('RAZORPAY_KEY_ID');
      if (existing.data.payment_status === 'paid') return json(existing.data);
      return json({ ...existing.data, key_id: keyId, amount: existing.data.total_paise, currency: 'INR' });
    }

    if (input.payment !== 'razorpay') return fail('Choose a payment method.', 400);

    await db.rpc('expire_stale_orders', { p_minutes: 30, p_batch: 20 });
    const { error: limitError } = await db.rpc('check_order_rate_limit', { p_customer: user.id });
    if (limitError) {
      if (/RATE_LIMITED/i.test(limitError.message || '')) return fail('Too many orders were placed recently. Please wait an hour and try again.', 429);
      throw limitError;
    }

    const quote = await buildQuote(db, body.items, input.coupon);

    // Razorpay rejects amounts below 100 paise (₹1). A fully-discounted order
    // is created locally and marked paid without a Razorpay order.
    if (quote.totalPaise < 100) {
      const { data: order, error: orderError } = await db.rpc('create_order_atomic', {
        p_order: {
          customer_id: user.id, customer_name: input.name, email: input.email, phone: input.phone,
          delivery_address: input.deliveryAddress, items: quote.lines,
          subtotal_paise: quote.subtotalPaise, discount_paise: quote.discountPaise,
          coupon_code: quote.couponCode || null, shipping_paise: quote.shippingPaise,
          tax_paise: quote.taxPaise, total_paise: quote.totalPaise,
          payment_provider: 'razorpay', idempotency_key: input.idempotencyKey,
        },
        p_items: quote.lines,
        p_reserve: quote.reserveItems,
      });
      if (orderError) {
        if (/INVALID_COUPON/i.test(orderError.message || '')) return fail('Invalid coupon code.', 400);
        if (/INSUFFICIENT_STOCK/i.test(orderError.message || '')) return fail('An item sold out while you were checking out. Refresh the bag and try again.', 409);
        throw orderError;
      }
      const row = Array.isArray(order) ? order[0] : order;
      const { error: payError } = await db.from('orders')
        .update({ payment_status: 'paid', status: 'confirmed' }).eq('id', row.id).eq('payment_status', 'unpaid');
      if (payError) throw payError;
      const { error: fulfilError } = await db.rpc('fulfil_stock', { p_order: row.id });
      if (fulfilError) {
        await db.from('orders').update({ payment_status: 'unpaid', status: 'pending' }).eq('id', row.id);
        throw fulfilError;
      }
      return json({ ...row, payment_status: 'paid', status: 'confirmed', amount: quote.totalPaise, currency: 'INR' });
    }

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !secret) return fail('Payments are not configured yet.', 503);

    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${keyId}:${secret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: quote.totalPaise, currency: 'INR', receipt: `ROXR-${Date.now()}` }),
    });
    if (!razorpayResponse.ok) return fail('Payment could not be started. Please try again.', 502);
    const razorpayOrder = await razorpayResponse.json();

    const { data: order, error: orderError } = await db.rpc('create_order_atomic', {
      p_order: {
        customer_id: user.id, customer_name: input.name, email: input.email, phone: input.phone,
        delivery_address: input.deliveryAddress, items: quote.lines,
        subtotal_paise: quote.subtotalPaise, discount_paise: quote.discountPaise,
        coupon_code: quote.couponCode || null, shipping_paise: quote.shippingPaise,
        tax_paise: quote.taxPaise, total_paise: quote.totalPaise,
        payment_provider: 'razorpay', razorpay_order_id: razorpayOrder.id,
        idempotency_key: input.idempotencyKey,
      },
      p_items: quote.lines,
      p_reserve: quote.reserveItems,
    });
    if (orderError) {
      if (/23505|orders_customer_idempotency/.test(orderError.message || '')) {
        const replay = await db.from('orders').select(ORDER_SELECT)
          .eq('idempotency_key', input.idempotencyKey).eq('customer_id', user.id).maybeSingle();
        if (replay.data) return json({ ...replay.data, key_id: keyId, amount: replay.data.total_paise, currency: 'INR' });
      }
      if (/INVALID_COUPON/i.test(orderError.message || '')) return fail('Invalid coupon code.', 400);
      if (/INSUFFICIENT_STOCK/i.test(orderError.message || '')) return fail('An item sold out while you were checking out. Refresh the bag and try again.', 409);
      throw orderError;
    }
    const row = Array.isArray(order) ? order[0] : order;
    return json({
      id: row.id, reference: row.reference, total_paise: row.total_paise,
      discount_paise: row.discount_paise, coupon_code: row.coupon_code,
      razorpay_order_id: row.razorpay_order_id, payment_status: row.payment_status, status: row.status,
      key_id: keyId, amount: quote.totalPaise, currency: 'INR',
    });
  } catch (error) {
    return errorMessage(error, error instanceof Error && /sign in|session/i.test(error.message) ? 401 : 400);
  }
});
