import { assertCodOrder, assertPinServiceable, corsHeaders, errorMessage, fail, json, requireUser, serviceClient, validateCheckout } from '../_shared/server.ts';
import { buildQuote } from '../_shared/quote.ts';

const ORDER_SELECT = 'id,reference,total_paise,discount_paise,coupon_code,payment_provider,payment_status,status,razorpay_order_id';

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
      if (existing.data.payment_provider !== 'cod') return fail('This checkout was already started with a different payment method.', 409);
      return json(existing.data);
    }

    if (input.payment !== 'cod') return fail('Choose a payment method.', 400);

    // Reclaim abandoned reservations, then take an atomic rate-limit slot.
    await db.rpc('expire_stale_orders', { p_minutes: 30, p_batch: 20 });
    const { error: limitError } = await db.rpc('check_order_rate_limit', { p_customer: user.id });
    if (limitError) {
      if (/RATE_LIMITED/i.test(limitError.message || '')) return fail('Too many orders were placed recently. Please wait an hour and try again.', 429);
      throw limitError;
    }

    const quote = await buildQuote(db, body.items, input.coupon);
    await assertCodOrder(db, quote.totalPaise);

    const { data: order, error: orderError } = await db.rpc('create_order_atomic', {
      p_order: {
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
        payment_provider: 'cod',
        idempotency_key: input.idempotencyKey,
      },
      p_items: quote.lines,
      p_reserve: quote.reserveItems,
    });
    if (orderError) {
      if (/23505|orders_customer_idempotency/.test(orderError.message || '')) {
        const replay = await db.from('orders').select(ORDER_SELECT)
          .eq('idempotency_key', input.idempotencyKey).eq('customer_id', user.id).maybeSingle();
        if (replay.data) return json(replay.data);
      }
      if (/INVALID_COUPON/i.test(orderError.message || '')) return fail('Invalid coupon code.', 400);
      if (/INSUFFICIENT_STOCK/i.test(orderError.message || '')) return fail('An item sold out while you were checking out. Refresh the bag and try again.', 409);
      throw orderError;
    }
    const row = Array.isArray(order) ? order[0] : order;
    return json({
      id: row.id, reference: row.reference, total_paise: row.total_paise,
      discount_paise: row.discount_paise, coupon_code: row.coupon_code,
      payment_provider: row.payment_provider, payment_status: row.payment_status, status: row.status,
    });
  } catch (error) {
    return errorMessage(error, error instanceof Error && /sign in|session/i.test(error.message) ? 401 : 400);
  }
});
