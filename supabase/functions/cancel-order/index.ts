import { corsHeaders, errorMessage, fail, json, requireUser, serviceClient } from '../_shared/server.ts';

const RELEASE_NOTE = 'Stock/coupon released on cancel.';

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const reference = String(body.reference || '').trim().toUpperCase();
    if (!/^ROXR-[A-Z0-9]{8}$/.test(reference)) return fail('Enter a valid ROXR order number.');
    const db = serviceClient();
    const { data: order, error } = await db.from('orders')
      .select('id,status,payment_status,customer_id,coupon_code').eq('reference', reference).maybeSingle();
    if (error) throw error;
    if (!order || order.customer_id !== user.id) return fail('Order not found.', 404);
    if (order.payment_status === 'paid') return fail('Paid orders cannot be cancelled here. Contact ROXR support for a refund.');

    const releaseOnce = async () => {
      const { data: done } = await db.from('order_events').select('id')
        .eq('order_id', order.id).eq('note', RELEASE_NOTE).maybeSingle();
      if (done) return;
      const { data: items, error: itemsError } = await db.from('order_items').select('product_id,size,quantity').eq('order_id', order.id);
      if (itemsError) throw itemsError;
      if (items?.length) {
        const { error: releaseError } = await db.rpc('release_stock', { items });
        if (releaseError) throw releaseError;
      }
      if (order.coupon_code) {
        const { error: couponError } = await db.rpc('release_coupon', { p_code: order.coupon_code });
        if (couponError) throw couponError;
      }
      const { error: noteError } = await db.from('order_events').insert({ order_id: order.id, status: 'cancelled', note: RELEASE_NOTE });
      if (noteError) throw noteError;
    };

    // Already cancelled (e.g. a prior attempt died mid-release): repair the
    // releases exactly once instead of refusing forever.
    if (order.status === 'cancelled' && order.payment_status === 'unpaid') {
      await releaseOnce();
      return json({ reference, status: 'cancelled' });
    }
    if (!['pending', 'confirmed'].includes(order.status)) return fail('This order can no longer be cancelled.');

    // Claim the cancellation atomically first: only the request that flips
    // the status may release stock/coupon, so concurrent cancels cannot
    // double-release into the pooled reserved counter.
    const { data: claimed, error: claimError } = await db.from('orders')
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', order.id).eq('customer_id', user.id)
      .in('status', ['pending', 'confirmed']).eq('payment_status', 'unpaid')
      .select('id').maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return fail('This order can no longer be cancelled.');

    try {
      await releaseOnce();
    } catch (releaseFailure) {
      // Order is cancelled; surface loudly instead of pretending success.
      // A retry takes the repair path above and finishes the releases.
      console.error('cancel release failed', order.id, releaseFailure);
      return fail('Order cancelled, but stock release needs attention. Please retry cancelling.', 500);
    }
    await db.from('order_events').insert({ order_id: order.id, status: 'cancelled', note: 'Cancelled by customer.' });
    return json({ reference, status: 'cancelled' });
  } catch (error) {
    return errorMessage(error, 400);
  }
});
