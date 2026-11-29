import { authClient } from '../lib/auth.js';

(() => {
  const login = document.querySelector('#admin-login'), workspace = document.querySelector('#admin-workspace');
  const form = document.querySelector('#admin-login-form'), message = document.querySelector('#auth-message');
  const logout = document.querySelector('#admin-logout');
  let client, generation = 0;
  const setMessage = (text, isError = false) => { message.textContent = text; message.classList.toggle('error', isError); };
  const showLogin = () => { workspace.hidden = true; login.hidden = false; };
  async function showForSession(session) {
    const current = ++generation;
    if (!session) { showLogin(); setMessage('Sign in with an invited ROXR administrator account.'); return false; }
    try {
      const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (current !== generation) return false;
      if (error || !data) { showLogin(); setMessage('This account does not have administrator access.', true); return false; }
      login.hidden = true; workspace.hidden = false; setMessage('');
      document.querySelector('.preview-pill').textContent = 'SIGNED IN · ADMIN';
      window.dispatchEvent(new Event('roxr:admin-authenticated'));
      return true;
    } catch (error) {
      if (current === generation) { showLogin(); setMessage(error.message || 'Could not verify administrator access.', true); }
      return false;
    }
  }
  form.addEventListener('submit', async e => {
    e.preventDefault(); const button = form.querySelector('button'); button.disabled = true; setMessage('Signing in…');
    try {
      client ||= await authClient();
      const values = new FormData(form);
      const { data, error } = await client.auth.signInWithPassword({ email: String(values.get('email')).trim(), password: String(values.get('password')) });
      if (error) throw error;
      await showForSession(data.session);
      form.elements.password.value = '';
    } catch (error) { setMessage(error.message || 'Sign-in failed.', true); }
    finally { button.disabled = false; }
  });
  logout.addEventListener('click', async () => {
    ++generation;
    try { if (client) await client.auth.signOut(); }
    catch (error) { setMessage(error.message || 'Could not sign out.', true); return; }
    showLogin(); form.reset(); setMessage('You have been signed out.');
  });
  authClient().then(async c => {
    client = c;
    const { data } = await c.auth.getSession();
    await showForSession(data.session);
    c.auth.onAuthStateChange((_event, session) => { setTimeout(() => showForSession(session), 0); });
  }).catch(error => setMessage(error.message || 'Account service is unavailable.', true));
})();
