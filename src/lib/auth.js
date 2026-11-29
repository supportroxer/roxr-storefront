const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
let clientPromise;

export async function authClient() {
  if (!url || !key) throw new Error('Account service is not configured yet.');
  clientPromise ||= import('https://esm.sh/@supabase/supabase-js@2').then(({ createClient }) =>
    createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  );
  return clientPromise;
}
