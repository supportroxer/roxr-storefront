import { corsHeaders, errorMessage, fail, json, requireUser, serviceClient, userClient, uuidPattern } from '../_shared/server.ts';

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await requireUser(request);
    const { client: caller } = userClient(request);
    const { data: allowed, error: roleError } = await caller.rpc('admin_has_role', { p_roles: ['owner', 'manager'] });
    if (roleError) throw roleError;
    if (!allowed) return fail('Administrator access with MFA is required.', 403);
    const body = await request.json();
    const orderId = String(body.order_id ?? '');
    if (!uuidPattern.test(orderId)) return fail('Enter a valid order.', 400);
    const db = serviceClient();

    const { data: order, error: orderError } = await db.from('orders')
      .select('id,reference,payment_status,payment_provider,razorpay_payment_id,total_paise')
      .eq('id', orderId).maybeSingle();
    if (orderError) throw orderError;
    if (!order) return fail('Order not found.', 404);
    if (order.payment_provider !== 'razorpay') return fail('Only paid Razorpay orders can be refunded here.');
    if (order.payment_status === 'refunded') return json({ reference: order.reference, refunded: true });
    if (order.payment_status !== 'paid' || !order.razorpay_payment_id) return fail('Only paid orders can be refunded.');

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const secret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !secret) return fail('Payments are not configured yet.', 503);

    // Claim the refund in the DB before calling the provider so concurrent
    // admin calls cannot both start a refund; revert if the provider fails.
    const { data: claimed, error: claimError } = await db.from('orders')
      .update({ payment_status: 'refunded' }).eq('id', order.id).eq('payment_status', 'paid')
      .select('id').maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return fail('A refund is already being processed for this order.', 409);

    const revertClaim = async () => {
      const { error: revertError } = await db.from('orders')
        .update({ payment_status: 'paid' }).eq('id', order.id).eq('payment_status', 'refunded');
      if (revertError) console.error('refund claim revert failed', order.id, revertError.message);
      return !revertError;
    };

    let response: Response;
    try {
      response = await fetch('https://api.razorpay.com/v1/refunds', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${btoa(`${keyId}:${secret}`)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payment_id: order.razorpay_payment_id,
          notes: { order_reference: order.reference, requested_by: user.id },
        }),
      });
    } catch (fetchError) {
      await revertClaim();
      console.error('refund fetch failed', order.id, fetchError);
      return fail('The refund could not be started. Check the payment dashboard and try again.', 502);
    }
    if (!response.ok) {
      await revertClaim();
      return fail('The refund could not be started. Check the payment dashboard and try again.', 502);
    }
    const refund = await response.json();

    await db.from('order_events').insert({
      order_id: order.id,
      payment_status: 'refunded',
      note: `Refund ${refund.id} started for ${order.reference}.`,
    });
    await db.from('admin_audit_log').insert({
      actor: user.id,
      action: 'refund_order',
      target: order.reference,
      detail: { refund_id: refund.id, amount_paise: order.total_paise },
    });
    if (body.restore_stock === true) {
      const { data: restored, error: restoreError } = await db.rpc('restock_order_items', { p_order: order.id });
      if (restoreError) return fail('Refund completed, but stock could not be restored. Check the order before retrying.', 409);
      if (!restored) return fail('Refund completed, but stock was already restored.', 409);
    }
    return json({ reference: order.reference, refund_id: refund.id, refunded: true });
  } catch (error) {
    return errorMessage(error, 400);
  }
});
