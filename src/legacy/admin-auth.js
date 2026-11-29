import { authClient } from '../lib/auth.js';

(() => {
  const login = document.querySelector('#admin-login'), workspace = document.querySelector('#admin-workspace');
  const form = document.querySelector('#admin-login-form'), message = document.querySelector('#auth-message');
  const preview = document.querySelector('#local-preview'), logout = document.querySelector('#admin-logout');
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  let client, generation = 0;
  const setMessage = text => { message.textContent = text; };
  const showLogin = () => { workspace.hidden = true; login.hidden = false; };
  async function showForSession(session) {
    const current = ++generation;
    if (!session) { showLogin(); return false; }
    const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle();
    if (current !== generation) return false;
    if (error || !data) { showLogin(); setMessage('This account does not have administrator access.'); return false; }
    login.hidden = true; workspace.hidden = false;
    document.querySelector('.preview-pill').textContent = 'SIGNED IN · ADMIN';
    window.dispatchEvent(new Event('roxr:admin-authenticated'));
    return true;
  }
  if (local) { preview.hidden = false; preview.addEventListener('click', () => { login.hidden = true; workspace.hidden = false; document.querySelector('.preview-pill').textContent = 'LOCAL PREVIEW · NO LOGIN'; }); }
  form.addEventListener('submit', async e => {
    e.preventDefault(); const button = form.querySelector('button'); button.disabled = true;
    try {
      client ||= await authClient();
      const values = new FormData(form);
      const { data, error } = await client.auth.signInWithPassword({ email: String(values.get('email')).trim(), password: String(values.get('password')) });
      if (error) throw error;
      await showForSession(data.session);
      form.elements.password.value = '';
    } catch (error) { setMessage(error.message || 'Sign-in failed.'); }
    finally { button.disabled = false; }
  });
  logout.addEventListener('click', async () => { ++generation; if (client) await client.auth.signOut(); showLogin(); form.reset(); setMessage('You have been signed out.'); });
  authClient().then(async c => { client = c; const { data } = await c.auth.getSession(); await showForSession(data.session); c.auth.onAuthStateChange((_event, session) => { setTimeout(() => showForSession(session), 0); }); }).catch(() => setMessage('Account service is not configured yet.'));
})();
