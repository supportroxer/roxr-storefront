import { authClient } from '../lib/auth.js';

(() => {
  const login = document.querySelector('#admin-login'), workspace = document.querySelector('#admin-workspace');
  const form = document.querySelector('#admin-login-form'), message = document.querySelector('#auth-message');
  const mfaForm = document.querySelector('#admin-mfa-form'), logout = document.querySelector('#admin-logout');
  const IDLE_MS = 15 * 60 * 1000;
  let client, generation = 0, idleTimer, challenge;

  const setMessage = (text, isError = false) => { message.textContent = text; message.classList.toggle('error', isError); };
  const clearIdleTimer = () => { clearTimeout(idleTimer); idleTimer = undefined; };
  function armIdleTimer() {
    clearIdleTimer();
    idleTimer = setTimeout(async () => {
      ++generation;
      setMessage('Signed out after 15 minutes of inactivity.');
      if (client) await client.auth.signOut();
      showLogin();
    }, IDLE_MS);
  }
  const showLogin = () => { clearIdleTimer(); mfaForm.hidden = true; workspace.hidden = true; login.hidden = false; };

  async function promptForMfa() {
    const { data, error } = await client.auth.mfa.listFactors();
    if (error) throw error;
    const factor = (data?.all || []).find(item => item.factor_type === 'totp' && item.status === 'verified');
    if (!factor) return false;
    const result = await client.auth.mfa.challenge({ factorId: factor.id });
    if (result.error) throw result.error;
    challenge = { factorId: factor.id, challengeId: result.data.id };
    mfaForm.hidden = false;
    setMessage('Enter the 6-digit code from your authenticator app.');
    mfaForm.elements.code.focus();
    return true;
  }

  async function showForSession(session) {
    const current = ++generation;
    if (!session) { showLogin(); setMessage('Sign in with an invited ROXR administrator account.'); return false; }
    try {
      const level = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (level.error) throw level.error;
      if (current !== generation || challenge) return false;
      if (level.data?.nextLevel === 'aal2' && level.data?.currentLevel !== 'aal2') {
        await promptForMfa();
        return false;
      }
      const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (current !== generation) return false;
      if (error || !data) { showLogin(); setMessage('This account does not have administrator access.', true); return false; }
      login.hidden = true; mfaForm.hidden = true; workspace.hidden = false; setMessage('');
      document.querySelector('.preview-pill').textContent = 'SIGNED IN · ADMIN';
      challenge = undefined;
      armIdleTimer();
      window.dispatchEvent(new Event('roxr:admin-authenticated'));
      return true;
    } catch (error) {
      if (current === generation) { showLogin(); setMessage(error.message || 'Could not verify administrator access.', true); }
      return false;
    }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true; setMessage('Signing in…');
    try {
      client ||= await authClient();
      const values = new FormData(form);
      const { data, error } = await client.auth.signInWithPassword({
        email: String(values.get('email')).trim(), password: String(values.get('password')),
      });
      if (error) throw error;
      form.elements.password.value = '';
      if (data.session) await showForSession(data.session);
    } catch (error) { setMessage(error.message || 'Sign-in failed.', true); }
    finally { button.disabled = false; }
  });

  mfaForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (!challenge) { setMessage('Start sign-in again before entering a code.', true); return; }
    const button = mfaForm.querySelector('button');
    button.disabled = true; setMessage('Verifying code…');
    try {
      const { error } = await client.auth.mfa.verify({ ...challenge, code: mfaForm.elements.code.value.trim() });
      if (error) throw error;
      challenge = undefined;
      const { data } = await client.auth.getSession();
      await showForSession(data.session);
    } catch (error) { setMessage(error.message || 'Code could not be verified.', true); }
    finally { button.disabled = false; }
  });

  logout.addEventListener('click', async () => {
    ++generation; challenge = undefined;
    try { if (client) await client.auth.signOut(); }
    catch (error) { setMessage(error.message || 'Could not sign out.', true); return; }
    showLogin(); form.reset(); setMessage('You have been signed out.');
  });

  ['click', 'keydown', 'input', 'scroll'].forEach(type => {
    document.addEventListener(type, () => { if (!workspace.hidden) armIdleTimer(); }, { passive: true });
  });

  async function refreshMfaStatus() {
    const status = document.querySelector('#mfa-status');
    const enrollButton = document.querySelector('#mfa-enroll-button');
    const unenrollButton = document.querySelector('#mfa-unenroll-button');
    if (!status || !client) return;
    status.textContent = 'Checking authenticator status…';
    try {
      const { data, error } = await client.auth.mfa.listFactors();
      if (error) throw error;
      const factor = (data?.all || []).find(item => item.factor_type === 'totp' && item.status === 'verified');
      status.textContent = factor ? `Authenticator enabled (${factor.friendly_name || 'TOTP'}).` : 'No authenticator is enabled for this account.';
      enrollButton.hidden = Boolean(factor);
      unenrollButton.hidden = !factor;
      unenrollButton.dataset.factor = factor?.id || '';
    } catch (error) { status.textContent = error.message; }
  }
  window.addEventListener('roxr:admin-authenticated', refreshMfaStatus);

  document.querySelector('#mfa-enroll-button')?.addEventListener('click', async () => {
    const status = document.querySelector('#mfa-status');
    try {
      client ||= await authClient();
      status.textContent = 'Creating enrollment…';
      const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', issuer: 'ROXR', friendlyName: 'ROXR Admin' });
      if (error) throw error;
      document.querySelector('#mfa-secret').textContent = data.totp.secret;
      document.querySelector('#mfa-qr').innerHTML = `<img src="${data.totp.qr_code}" alt="Authenticator QR code" width="180" height="180"/>`;
      document.querySelector('#mfa-enroll').hidden = false;
      document.querySelector('#mfa-verify-form').hidden = false;
      document.querySelector('#mfa-verify-form').dataset.factor = data.id;
      status.textContent = 'Scan the code, then verify with a 6-digit code.';
    } catch (error) { status.textContent = error.message; }
  });

  document.querySelector('#mfa-verify-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const formElement = e.currentTarget, result = document.querySelector('#mfa-result');
    const button = formElement.querySelector('button');
    button.disabled = true; result.textContent = 'Verifying…';
    try {
      const factorId = formElement.dataset.factor;
      const challengeResult = await client.auth.mfa.challenge({ factorId });
      if (challengeResult.error) throw challengeResult.error;
      const { error } = await client.auth.mfa.verify({ factorId, challengeId: challengeResult.data.id, code: formElement.elements.code.value.trim() });
      if (error) throw error;
      formElement.reset();
      formElement.hidden = true;
      document.querySelector('#mfa-enroll').hidden = true;
      result.textContent = 'Authenticator enabled.';
      await refreshMfaStatus();
    } catch (error) { result.textContent = error.message; }
    finally { button.disabled = false; }
  });

  document.querySelector('#mfa-unenroll-button')?.addEventListener('click', async () => {
    const factorId = document.querySelector('#mfa-unenroll-button').dataset.factor;
    if (!factorId || !confirm('Remove authenticator protection from this admin account?')) return;
    try {
      const { error } = await client.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      await refreshMfaStatus();
    } catch (error) { document.querySelector('#mfa-status').textContent = error.message; }
  });

  authClient().then(async c => {
    client = c;
    const { data } = await c.auth.getSession();
    await showForSession(data.session);
    c.auth.onAuthStateChange(event => {
      if (event !== 'SIGNED_OUT') return;
      ++generation; challenge = undefined;
      showLogin(); setMessage('Your session ended. Sign in again.');
    });
  }).catch(error => setMessage(error.message || 'Account service is unavailable.', true));
})();
