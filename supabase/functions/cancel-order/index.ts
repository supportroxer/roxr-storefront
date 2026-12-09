import { corsHeaders, errorMessage, fail, json, requireUser, serviceClient } from '../_shared/server.ts';

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const reference = String(body.reference || '').trim().toUpperCase();
    if (!/^ROXR-[A-Z0-9]{8}$/.test(reference)) return fail('Enter a valid ROXR order number.');
    const db = serviceClient();
    const { data: order, error } = await db.from('orders')
      .select('id,status,payment_status,customer_id').eq('reference', reference).maybeSingle();
    if (error) throw error;
    if (!order || order.customer_id !== user.id) return fail('Order not found.', 404);
    if (order.payment_status === 'paid') return fail('Paid orders cannot be cancelled here. Contact ROXR support for a refund.');
    if (!['pending', 'confirmed'].includes(order.status)) return fail('This order can no longer be cancelled.');

    const { data: items } = await db.from('order_items').select('product_id,size,quantity').eq('order_id', order.id);
    if (items?.length) await db.rpc('release_stock', { items });
    const { error: updateError } = await db.from('orders')
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() }).eq('id', order.id);
    if (updateError) throw updateError;
    await db.from('order_events').insert({ order_id: order.id, status: 'cancelled', note: 'Cancelled by customer.' });
    return json({ reference, status: 'cancelled' });
  } catch (error) {
    return errorMessage(error, 400);
  }
});
