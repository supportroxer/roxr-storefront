import { corsHeaders, json } from '../_shared/server.ts';
import { serviceClient } from '../_shared/server.ts';

const constantEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let different = 0;
  for (let i = 0; i < a.length; i++) different |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return different === 0;
};

async function validSignature(body: string, signature: string | null) {
  const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
  if (!secret || !signature) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
  const hex = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return constantEqual(hex, signature);
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const raw = await request.text();
  if (!await validSignature(raw, request.headers.get('x-razorpay-signature'))) return json({ error: 'Invalid signature' }, 401);

  const event = JSON.parse(raw);
  const db = serviceClient();
  const payment = event?.payload?.payment?.entity;
  const orderEntity = event?.payload?.order?.entity;
  const razorpayOrderId = payment?.order_id || orderEntity?.id;
  if (!razorpayOrderId) return json({ received: true });

  const { data: order } = await db.from('orders')
    .select('id,payment_status,status,total_paise').eq('razorpay_order_id', razorpayOrderId).maybeSingle();
  if (!order) return json({ received: true });

  const kind = String(event.event || '');
  if (kind === 'payment.captured' || kind === 'order.paid') {
    if (order.payment_status !== 'paid') {
      const mismatch = !payment
        || payment.status !== 'captured'
        || !Number.isInteger(Number(payment.amount)) || Number(payment.amount) !== Number(order.total_paise)
        || String(payment.currency ?? '').toUpperCase() !== 'INR';
      if (mismatch) {
        console.warn(JSON.stringify({ msg: 'razorpay_payment_mismatch', event: kind, order_id: order.id, razorpay_order_id: razorpayOrderId, payment_id: payment?.id ?? null, expected_paise: Number(order.total_paise), received_paise: payment?.amount ?? null, currency: payment?.currency ?? null, payment_status: payment?.status ?? null }));
        await db.from('order_events').insert({ order_id: order.id, payment_status: order.payment_status, note: 'Payment confirmation needs review. Our team will verify this payment shortly.' });
      } else if (order.status === 'cancelled') {
        // Money arrived for a cancelled order: never resurrect or fulfil.
        console.warn(JSON.stringify({ msg: 'razorpay_capture_on_cancelled', event: kind, order_id: order.id, payment_id: payment.id }));
        await db.from('order_events').insert({ order_id: order.id, payment_status: order.payment_status, note: 'Payment captured for a cancelled order; refund review required.' });
      } else {
        const { data: updated } = await db.from('orders')
          .update({ payment_status: 'paid', status: 'confirmed', razorpay_payment_id: payment.id })
          .eq('id', order.id).eq('payment_status', 'unpaid').neq('status', 'cancelled').select('id');
        if (updated?.length) {
          const { error: fulfilError } = await db.rpc('fulfil_stock', { p_order: order.id });
          if (fulfilError) {
            // Unwind the claim so Razorpay's retry can redo capture+fulfil.
            await db.from('orders').update({ payment_status: 'unpaid', status: 'pending', razorpay_payment_id: null })
              .eq('id', order.id).eq('payment_status', 'paid');
            return json({ error: 'Fulfilment failed; retry' }, 500);
          }
          await db.from('order_events').insert({ order_id: order.id, status: 'confirmed', payment_status: 'paid', note: `Razorpay event ${kind}.` });
        }
      }
    }
  } else if (kind === 'payment.failed') {
    // Razorpay allows retrying payment on the same order, so a failure must
    // NOT release stock: the reservation is freed only by cancellation or
    // the stale-reservation expiry (expire_stale_orders).
    if (order.payment_status === 'paid' || order.payment_status === 'refunded' || order.status === 'cancelled') return json({ received: true });
    await db.from('order_events').insert({ order_id: order.id, payment_status: 'unpaid', note: 'Razorpay event payment.failed.' });
  } else if (kind.startsWith('refund.')) {
    // Only a processed refund changes payment; status stays with the admin
    // flow (returned -> refunded), never forced to cancelled here.
    if (kind !== 'refund.processed' || order.payment_status === 'refunded') return json({ received: true });
    await db.from('orders').update({ payment_status: 'refunded' }).eq('id', order.id);
    await db.from('order_events').insert({ order_id: order.id, payment_status: 'refunded', note: `Razorpay event ${kind}.` });
  }
  return json({ received: true });
});
