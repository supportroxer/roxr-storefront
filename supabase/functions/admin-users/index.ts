import { corsHeaders, fail, json, serviceClient, userClient } from '../_shared/server.ts';

const roles = new Set(['owner', 'manager', 'support']);

function message(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

async function ownerCount(db: ReturnType<typeof serviceClient>) {
  const { count, error } = await db.from('admin_users').select('user_id', { count: 'exact', head: true }).eq('role', 'owner');
  if (error) throw error;
  return count || 0;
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

    // getAuthenticatorAssuranceLevel() needs a persisted session, which a
    // header-only client does not have (it always reports aal1). The bearer
    // token was already validated by getUser above, so read its aal claim.
    const payloadBase64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(payloadBase64.padEnd(Math.ceil(payloadBase64.length / 4) * 4, '=')));
    if (claims.aal !== 'aal2') return fail('Two-factor verification is required.', 403);

    const { data: active, error: activeError } = await client.rpc('admin_has_role', { p_roles: ['owner'] });
    if (activeError) throw activeError;
    if (!active) return fail('Your admin session is inactive. Sign in again.', 403);

    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? '');
    const role = String(body.role ?? 'support');
    if (['invite', 'update-role'].includes(action) && !roles.has(role)) return fail('Choose a valid admin role.');

    const audit = async (name: string, target: string, detail: Record<string, unknown> = {}) => {
      const { error } = await db.from('admin_audit_log').insert({ actor: callerId, action: name.slice(0, 80), target: target.slice(0, 160), detail });
      if (error) throw error;
    };

    if (action === 'invite') {
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 320) return fail('Enter a valid email address.');

      const { data: invited, error: inviteError } = await db.auth.admin.inviteUserByEmail(email);
      if (inviteError || !invited.user) return fail(inviteError?.message || 'Could not invite this administrator.', 400);
      const userId = invited.user.id;
      const { data: existingAdmin } = await db.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle();
      if (existingAdmin) return json({ ok: true, user_id: userId });
      const { error: insertError } = await db.from('admin_users').insert({ user_id: userId, role });
      if (insertError) {
        // Only delete the Auth user when THIS request created it. A unique
        // violation means a concurrent invite won the race — deleting would
        // cascade-erase that owner's admin row.
        if (!/23505|duplicate key/i.test(insertError.message || '')) {
          try { await db.auth.admin.deleteUser(userId); } catch { /* best-effort cleanup */ }
        }
        throw insertError;
      }
      await audit('admin_user_invite', userId, { role }); // Do not persist invited email.
      return json({ ok: true, user_id: userId });
    }

    const userId = String(body.user_id ?? '');
    if (!userId) return fail('Choose an administrator.');

    if (action === 'update-role') {
      if (userId === callerId && role !== 'owner') return fail('You cannot demote your own account.');
      const { data: target, error: targetError } = await db.from('admin_users').select('role').eq('user_id', userId).maybeSingle();
      if (targetError) throw targetError;
      if (target?.role === 'owner' && role !== 'owner' && await ownerCount(db) <= 1) {
        return fail('Cannot demote the last owner.');
      }
      const { data: updatedRows, error } = await db.from('admin_users').update({ role }).eq('user_id', userId).select('user_id');
      if (error) throw error;
      if (!updatedRows?.length) return fail('Administrator not found.', 404);
      await audit('admin_user_role', userId, { role });
      return json({ ok: true });
    }

    if (action === 'remove') {
      if (userId === callerId) return fail('You cannot remove your own admin access.');
      const { data: target, error: targetError } = await db.from('admin_users').select('role').eq('user_id', userId).maybeSingle();
      if (targetError) throw targetError;
      const originalRole = target?.role || 'support';
      if (originalRole === 'owner' && await ownerCount(db) <= 1) {
        return fail('Cannot remove the last owner.');
      }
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
    if (message(error, '').includes('LAST_OWNER_PROTECTED')) return fail('Cannot demote or remove the last owner.', 400);
    return fail(message(error, 'Admin user request could not be completed.'), 400);
  }
});
