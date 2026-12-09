import { corsHeaders, fail, json, serviceClient, userClient } from '../_shared/server.ts';

const roles = new Set(['owner', 'manager', 'support']);

function message(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { token, client } = userClient(request);
    const { data: sessionData, error: sessionError } = await client.auth.getUser(token);
    if (sessionError || !sessionData.user) return fail('Your session has expired. Sign in again.', 401);

    const callerId = sessionData.user.id;
    const db = serviceClient();
    const { data: caller, error: callerError } = await db.from('admin_users').select('role').eq('user_id', callerId).maybeSingle();
    if (callerError) throw callerError;
    if (caller?.role !== 'owner') return fail('Only owners can manage admin users.', 403);

    const { data: aal, error: aalError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalError) throw aalError;
    if (aal?.currentLevel !== 'aal2') return fail('Two-factor verification is required.', 403);

    const { data: active, error: activeError } = await client.rpc('admin_has_role', { p_roles: ['owner'] });
    if (activeError) throw activeError;
    if (!active) return fail('Your admin session is inactive. Sign in again.', 403);

    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? '');
    const role = String(body.role ?? 'support');
    if (['invite', 'update-role'].includes(action) && !roles.has(role)) return fail('Choose a valid admin role.');

    const audit = async (name: string, target: string, detail: Record<string, unknown> = {}) => {
      await db.from('admin_audit_log').insert({ actor: callerId, action: name.slice(0, 80), target: target.slice(0, 160), detail });
    };

    if (action === 'invite') {
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 320) return fail('Enter a valid email address.');

      const { data: invited, error: inviteError } = await db.auth.admin.inviteUserByEmail(email);
      if (inviteError || !invited.user) return fail(inviteError?.message || 'Could not invite this administrator.', 400);
      const userId = invited.user.id;
      const { error: insertError } = await db.from('admin_users').insert({ user_id: userId, role });
      if (insertError) {
        try { await db.auth.admin.deleteUser(userId); } catch { /* best-effort cleanup */ }
        throw insertError;
      }
      await audit('admin_user_invite', userId, { role }); // Do not persist invited email.
      return json({ ok: true, user_id: userId });
    }

    const userId = String(body.user_id ?? '');
    if (!userId) return fail('Choose an administrator.');

    if (action === 'update-role') {
      const { error } = await db.from('admin_users').update({ role }).eq('user_id', userId);
      if (error) throw error;
      await audit('admin_user_role', userId, { role });
      return json({ ok: true });
    }

    if (action === 'remove') {
      if (userId === callerId) return fail('You cannot remove your own admin access.');
      const { data: target } = await db.from('admin_users').select('role').eq('user_id', userId).maybeSingle();
      const originalRole = target?.role || 'support';
      const { error: membershipError } = await db.from('admin_users').delete().eq('user_id', userId);
      if (membershipError) throw membershipError;
      const { error: deleteError } = await db.auth.admin.deleteUser(userId);
      if (deleteError) {
        // Keep access revocation complete if Auth deletion fails.
        await db.from('admin_users').insert({ user_id: userId, role: originalRole });
        throw deleteError;
      }
      await audit('admin_user_remove', userId);
      return json({ ok: true });
    }

    return fail('Unknown admin user action.');
  } catch (error) {
    return fail(message(error, 'Admin user request could not be completed.'), 400);
  }
});
