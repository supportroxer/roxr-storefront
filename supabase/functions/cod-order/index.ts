import { corsHeaders, errorMessage, fail, json, requireUser, serviceClient, validateCheckout } from '../_shared/server.ts';
import { buildQuote } from '../_shared/quote.ts';

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const input = validateCheckout(body);
    const db = serviceClient();

    const existing = await db.from('orders')
      .select('id,reference,total_paise,payment_provider,payment_status,status')
      .eq('idempotency_key', input.idempotencyKey).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) return json(existing.data);

    if (input.payment !== 'cod') return fail('Choose a payment method.', 400);
    const quote = await buildQuote(db, body.items);
    const { data: order, error: orderError } = await db.from('orders').insert({
      customer_id: user.id,
      customer_name: input.name,
      email: input.email,
      phone: input.phone,
      delivery_address: input.deliveryAddress,
      items: quote.lines,
      subtotal_paise: quote.subtotalPaise,
      discount_paise: 0,
      shipping_paise: quote.shippingPaise,
      tax_paise: quote.taxPaise,
      total_paise: quote.totalPaise,
      payment_provider: 'cod',
      idempotency_key: input.idempotencyKey,
      status: 'pending',
      payment_status: 'unpaid',
    }).select('id,reference,total_paise,payment_provider,payment_status,status').single();
    if (orderError) throw orderError;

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

    const { error: reserveError } = await db.rpc('reserve_stock', { items: quote.reserveItems });
    if (reserveError) {
      await db.from('orders').delete().eq('id', order.id);
      return fail('An item sold out while you were checking out. Refresh the bag and try again.', 409);
    }
    await db.from('order_events').insert({ order_id: order.id, status: 'pending', payment_status: 'unpaid', note: 'Cash on delivery order received.' });
    return json(order);
  } catch (error) {
    return errorMessage(error, error instanceof Error && /sign in|session/i.test(error.message) ? 401 : 400);
  }
});
