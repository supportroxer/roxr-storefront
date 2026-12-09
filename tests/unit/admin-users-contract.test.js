import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Static contract tests: live authenticated verification requires a deployed
// admin-users Edge Function + Supabase project and is NOT covered here.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const adminJs = readFileSync(resolve(root, 'src/legacy/admin.js'), 'utf8');
const edgeFn = readFileSync(resolve(root, 'supabase/functions/admin-users/index.ts'), 'utf8');
const guardMigration = readFileSync(resolve(root, 'supabase/migrations/0013_admin_users_last_owner_guard.sql'), 'utf8');
const count = (source, needle) => source.split(needle).length - 1;

describe('admin-users Edge Function contract', () => {
  it('a. owner invites a user by email', () => {
    expect(edgeFn).toContain("action === 'invite'");
    expect(edgeFn).toContain('inviteUserByEmail(email)');
    expect(edgeFn).toContain(".from('admin_users').insert({ user_id: userId, role })");
    expect(adminJs).toContain("invokeAdminUsers(db, { action: 'invite', email, role })");
  });

  it('b. owner changes another user role', () => {
    expect(edgeFn).toContain("action === 'update-role'");
    expect(edgeFn).toContain(".from('admin_users').update({ role })");
    expect(adminJs).toContain("{ action: 'update-role', user_id: select.dataset.roleUser, role: select.value }");
  });

  it('c. owner removes another user and revokes Auth identity', () => {
    expect(edgeFn).toContain("action === 'remove'");
    expect(edgeFn).toContain(".from('admin_users').delete().eq('user_id', userId)");
    expect(edgeFn).toContain('db.auth.admin.deleteUser(userId)');
    expect(adminJs).toContain("{ action: 'remove', user_id: userId }");
  });

  it('d. owner cannot demote themselves (server-side identity check)', () => {
    expect(edgeFn).toContain("userId === callerId && role !== 'owner'");
    expect(edgeFn).toContain('You cannot demote your own account.');
  });

  it('e. sole owner cannot be demoted (pre-check + atomic trigger backstop)', () => {
    expect(edgeFn).toContain("target?.role === 'owner' && role !== 'owner' && await ownerCount(db) <= 1");
    expect(edgeFn).toContain('Cannot demote the last owner.');
    expect(guardMigration).toContain('pg_advisory_xact_lock');
    expect(guardMigration).toContain("tg_op = 'UPDATE' and old.role = 'owner'");
    expect(guardMigration).toContain('LAST_OWNER_PROTECTED');
    expect(edgeFn).toContain("includes('LAST_OWNER_PROTECTED')");
  });

  it('f. sole owner cannot be removed (pre-check + trigger DELETE branch)', () => {
    expect(edgeFn).toContain("userId === callerId) return fail('You cannot remove your own admin access.')");
    expect(edgeFn).toContain("originalRole === 'owner' && await ownerCount(db) <= 1");
    expect(edgeFn).toContain('Cannot remove the last owner.');
    expect(guardMigration).toContain("tg_op = 'DELETE' and old.role = 'owner'");
  });

  it('g. non-owner / non-AAL2 callers are rejected server-side', () => {
    expect(edgeFn).toContain("caller?.role !== 'owner'");
    expect(edgeFn).toContain('Only owners can manage admin users.');
    expect(edgeFn).toContain("aal?.currentLevel !== 'aal2'");
    expect(edgeFn).toContain("client.rpc('admin_has_role', { p_roles: ['owner'] })");
    expect(edgeFn).toContain("!roles.has(role)");
  });

  it('h. exactly one UI handler per action; no direct admin_users mutations in UI', () => {
    expect(count(adminJs, "$('#admin-invite-form')?.addEventListener('submit'")).toBe(1);
    expect(count(adminJs, "invokeAdminUsers(db, { action: 'invite'")).toBe(1);
    expect(count(adminJs, "invokeAdminUsers(db, { action: 'update-role'")).toBe(1);
    expect(count(adminJs, "invokeAdminUsers(db, { action: 'remove'")).toBe(1);
    expect(adminJs).not.toContain(".from('admin_users').insert(");
    expect(adminJs).not.toContain(".from('admin_users').update(");
    expect(adminJs).not.toContain(".from('admin_users').delete(");
  });

  it('audit failures surface instead of silent success', () => {
    expect(edgeFn).toContain("const { error } = await db.from('admin_audit_log').insert(");
    expect(edgeFn).toContain('if (error) throw error;');
  });
});
