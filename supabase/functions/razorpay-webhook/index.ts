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
    .select('id,payment_status,status').eq('razorpay_order_id', razorpayOrderId).maybeSingle();
  if (!order) return json({ received: true });

  const kind = String(event.event || '');
  if (kind === 'payment.captured' || kind === 'order.paid') {
    if (order.payment_status !== 'paid') {
      const { data: updated } = await db.from('orders')
        .update({ payment_status: 'paid', status: 'confirmed' })
        .eq('id', order.id).eq('payment_status', 'unpaid').select('id');
      if (updated?.length) {
        await db.rpc('fulfil_stock', { p_order: order.id });
        await db.from('order_events').insert({ order_id: order.id, status: 'confirmed', payment_status: 'paid', note: `Razorpay event ${kind}.` });
      }
    }
  } else if (kind === 'payment.failed') {
    const { data: items } = await db.from('order_items').select('product_id,size,quantity').eq('order_id', order.id);
    if (items?.length) await db.rpc('release_stock', { items });
    await db.from('orders').update({ payment_status: 'unpaid' }).eq('id', order.id);
    await db.from('order_events').insert({ order_id: order.id, payment_status: 'unpaid', note: 'Payment failed; stock released.' });
  } else if (kind.startsWith('refund.')) {
    await db.from('orders').update({ payment_status: 'refunded', status: 'cancelled' }).eq('id', order.id);
    await db.from('order_events').insert({ order_id: order.id, payment_status: 'refunded', note: `Razorpay event ${kind}.` });
  }
  return json({ received: true });
});
