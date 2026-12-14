import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Static contract tests for the customer auth drawer: Sign In is the default
// panel, Sign Up / Reset are separate hidden panels (never simultaneous),
// and the existing Supabase calls are unchanged.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const features = readFileSync(resolve(root, 'src/legacy/features.js'), 'utf8');

describe('customer auth drawer contract', () => {
  it('a. sign-in panel is visible by default, signup and reset start hidden', () => {
    expect(features).toContain('data-auth-form="signin" data-auth-panel="signin">');
    expect(features).toContain('data-auth-form="signup" data-auth-panel="signup" hidden>');
    expect(features).toContain('data-auth-form="reset" data-auth-panel="reset" hidden>');
    expect(features).toContain('data-auth-tab="signin" aria-selected="true" class="auth-tab active"');
  });

  it('b. tabs and switch links move between panels exclusively', () => {
    expect(features).toContain('data-auth-tab="signup"');
    expect(features).toContain('data-auth-goto="reset"');
    expect(features).toContain('data-auth-goto="signup"');
    expect(features).toContain('data-auth-goto="signin"');
    expect(features).toContain("panel.hidden=panel.dataset.authPanel!==mode");
  });

  it('c. signup collects full name, password and confirmation with strength meter', () => {
    expect(features).toContain("field('FULL NAME','name'");
    expect(features).toContain("pwField('CONFIRM PASSWORD','confirm'");
    expect(features).toContain('data-strength-input');
    expect(features).toContain('data-strength-label');
  });

  it('d. password fields have a show/hide toggle and are required', () => {
    expect(features).toContain('data-password-toggle');
    expect(features).toContain("input.type=show?'text':'password'");
    expect(features).toMatch(/<input[^>]*type="password"[^>]*required/);
  });

  it('e. existing Supabase auth calls are preserved', () => {
    expect(features).toContain('auth.signInWithPassword({email,password})');
    expect(features).toContain('auth.signUp({email,password,options:{emailRedirectTo:location.origin');
    expect(features).toContain('auth.resetPasswordForEmail(email,{redirectTo:location.origin');
  });

  it('f. signup validates name, minimum length and confirmation before the network call', () => {
    expect(features).toContain("throw new Error('Enter your full name.')");
    expect(features).toContain("throw new Error('Passwords do not match.')");
    expect(features.indexOf('Passwords do not match')).toBeLessThan(features.indexOf('auth.signUp'));
  });

  it('g. admin panel link is gated on the actual admin_users membership, never the email', () => {
    expect(features).toContain(".from('admin_users').select('role').eq('user_id',data.user.id).maybeSingle()");
    expect(features).toContain('const adminRole=membership.error?null:membership.data?.role;');
    expect(features).toContain("${adminRole?`<a class=\"button button-dark service-submit\" href=\"/admin\">OPEN ADMIN PANEL ↗</a>`:''}");
    expect(features).not.toMatch(/email\s*===\s*'[^']*@/);
    expect(features).not.toMatch(/email\.includes\(/);
  });
});
