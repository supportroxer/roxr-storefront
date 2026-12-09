import { createClient } from 'npm:@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

export const fail = (message: string, status = 400) => json({ error: message }, status);

export function serviceClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Checkout service is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the Edge Function secrets.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function userClient(request: Request) {
  const header = request.headers.get('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!token || !url || !anonKey) throw new Error('Sign in before placing an order.');
  return { token, client: createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  }) };
}

export async function requireUser(request: Request) {
  const { token, client } = userClient(request);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error('Your session has expired. Sign in again.');
  return data.user;
}

export async function storeSettings(db: any) {
  const { data, error } = await db.from('store_settings').select('data').eq('id', 'storefront').maybeSingle();
  if (error) throw error;
  return data?.data || {};
}

export async function assertPinServiceable(db: any, pin: string) {
  const settings = await storeSettings(db);
  const raw = settings.serviceablePins ?? settings.serviceablePINs ?? settings.serviceablePinCodes ?? '';
  const pins = (Array.isArray(raw) ? raw : String(raw).split(/[\s,]+/))
    .map((value: unknown) => String(value || '').trim())
    .filter(Boolean);
  if (pins.length > 0 && !pins.includes(pin)) throw new Error('We cannot deliver to this PIN code yet.');
}

export async function assertCodOrder(db: any, totalPaise: number) {
  const settings = await storeSettings(db);
  if (settings.codEnabled === false) throw new Error('Cash on delivery is not available. Choose another payment method.');
  const limit = Number(settings.codLimitPaise ?? settings.codLimit ?? 0);
  if (Number.isFinite(limit) && limit > 0 && totalPaise > limit) {
    throw new Error('Cash on delivery is not available for orders above the configured limit.');
  }
}

export const errorMessage = (error: unknown, status = 400) => {
  const message = error instanceof Error ? error.message : 'Request could not be completed.';
  const known = /^(Sign in|Your session|Enter|Enter a|Invalid|This|That|Order|Address|Payment|Items|Product|Sizes|We|Cash|COD)/i.test(message);
  return fail(known ? message : 'Request could not be completed.', status);
};

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateCheckout(body: Record<string, unknown>) {
  const phone = String(body.phone ?? '').replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Error('Enter a valid 10-digit Indian mobile number.');
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 320) throw new Error('Enter a valid email address.');
  const name = String(body.name ?? '').trim();
  if (name.length < 2 || name.length > 120) throw new Error('Enter the full delivery name.');
  const pin = String(body.pin ?? '').trim();
  if (!/^[1-9]\d{5}$/.test(pin)) throw new Error('Enter a valid 6-digit PIN code.');
  const address = String(body.address ?? '').trim();
  if (address.length < 5 || address.length > 200) throw new Error('Enter the house number and street.');
  const city = String(body.city ?? '').trim();
  if (city.length < 2 || city.length > 120) throw new Error('Enter area, city and state.');
  const coupon = String(body.coupon ?? '').trim().toUpperCase();
  if (coupon && !/^[A-Z0-9_-]{3,32}$/.test(coupon)) throw new Error('Enter a valid coupon code.');
  if (!['razorpay', 'cod'].includes(String(body.payment))) throw new Error('Choose a payment method.');
  if (!uuidPattern.test(String(body.idempotency_key ?? ''))) throw new Error('Checkout could not be started. Refresh and try again.');
  return {
    phone,
    email,
    name,
    pin,
    address,
    city,
    coupon,
    payment: String(body.payment),
    idempotencyKey: String(body.idempotency_key),
    deliveryAddress: { name, phone, email, address, city, pin },
  };
}
