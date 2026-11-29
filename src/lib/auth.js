import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let client;

export function authClient() {
  // Reject rather than throw so existing .then(...).catch(...) callers still receive the error.
  if (!url || !key)
    return Promise.reject(
      new Error(
        'Account service is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.'
      )
    );
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }
  return Promise.resolve(client);
}
