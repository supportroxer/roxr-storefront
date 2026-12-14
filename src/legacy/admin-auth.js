import { authClient } from '../lib/auth.js';

(() => {
  const $ = selector => document.querySelector(selector);
  const login = $('#admin-login');
  const workspace = $('#admin-workspace');
  const form = $('#admin-login-form');
  const message = $('#auth-message');
  const mfaForm = $('#admin-mfa-form');
  const gate = $('#admin-mfa-gate');
  const gateEnroll = $('#admin-mfa-enroll-gate');
  const gateEnrollPanel = $('#admin-mfa-gate-enroll');
  const gateVerify = $('#admin-mfa-verify-gate');
  const gateResult = $('#admin-mfa-gate-result');
  const logout = $('#admin-logout');
  const IDLE_MS = 30 * 60 * 1000;
  const PING_MS = 5 * 60 * 1000;
  let client, generation = 0, idleTimer, pingTimer, challenge, lastPing = 0;

  const setMessage = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle('error', isError);
  };
  const setGateResult = (text, isError = false) => {
    gateResult.textContent = text;
    gateResult.classList.toggle('error', isError);
  };
  const clearTimers = () => {
    clearTimeout(idleTimer);
    clearInterval(pingTimer);
    idleTimer = undefined;
    pingTimer = undefined;
  };
  function showLogin(text = 'Sign in with an invited ROXR administrator account.', isError = false) {
    clearTimers();
    mfaForm.hidden = true;
    gate.hidden = true;
    gateEnrollPanel.hidden = true;
    gateVerify.hidden = true;
    workspace.hidden = true;
    login.hidden = false;
    challenge = undefined;
    setMessage(text, isError);
  }

  async function ping() {
    if (!client || workspace.hidden) return;
    const now = Date.now();
    if (now - lastPing < 60 * 1000) return;
    lastPing = now;
    try {
      const { error } = await client.rpc('admin_ping');
      if (error) throw error;
    } catch (error) {
      ++generation;
      clearTimers();
      await client.auth.signOut();
      showLogin(`Session expired: ${error.message || 'could not confirm admin activity.'}`, true);
    }
  }

  function armTimers() {
    clearTimers();
    idleTimer = setTimeout(async () => {
      ++generation;
      setMessage('Signed out after 30 minutes of inactivity.');
      if (client) await client.auth.signOut();
      showLogin();
      setMessage('Signed out after 30 minutes of inactivity.');
    }, IDLE_MS);
    pingTimer = setInterval(ping, PING_MS);
  }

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

  async function showEnrollmentGate() {
    gate.hidden = false;
    gateEnroll.hidden = false;
    gateEnrollPanel.hidden = true;
    gateVerify.hidden = true;
    setMessage('MFA is required before admin access. Set up an authenticator app to continue.', true);
    gateEnroll.focus();
  }

  async function membershipFor(session) {
    const { data, error } = await client
      .from('admin_users')
      .select('user_id,role')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!data || !['owner', 'manager', 'support'].includes(data.role)) return null;
    return data.role;
  }

  async function activate(adminRole, current) {
    await ping();
    if (current !== generation) return false;
    login.hidden = true;
    mfaForm.hidden = true;
    gate.hidden = true;
    workspace.hidden = false;
    setMessage('');
    $('#admin-role').textContent = `${adminRole.toUpperCase()} · AAL2`;
    armTimers();
    window.dispatchEvent(new CustomEvent('roxr:admin-authenticated', { detail: { role: adminRole } }));
    return true;
  }

  async function showForSession(session) {
    const current = ++generation;
    if (!session) { showLogin(); return false; }
    try {
      const adminRole = await membershipFor(session);
      if (current !== generation) return false;
      if (!adminRole) {
        showLogin('This account does not have administrator access.', true);
        return false;
      }
      const level = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (level.error) throw level.error;
      if (current !== generation) return false;
      if (level.data?.currentLevel !== 'aal2') {
        if (await promptForMfa()) return false;
        if (current !== generation) return false;
        await showEnrollmentGate();
        return false;
      }
      return await activate(adminRole, current);
    } catch (error) {
      if (current === generation) showLogin(error.message || 'Could not verify administrator access.', true);
      return false;
    }
  }

  document.addEventListener('click', e => {
    const toggle = e.target.closest?.('[data-password-toggle]');
    if (!toggle) return;
    const input = toggle.closest('.pw-wrap')?.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'HIDE' : 'SHOW';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    input.focus();
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    setMessage('Signing in…');
    try {
      client ||= await authClient();
      const values = new FormData(form);
      const { data, error } = await client.auth.signInWithPassword({
        email: String(values.get('email')).trim(),
        password: String(values.get('password')),
      });
      if (error) throw error;
      form.elements.password.value = '';
      if (data.session) await showForSession(data.session);
    } catch (error) {
      setMessage(error.message || 'Sign-in failed.', true);
    } finally {
      button.disabled = false;
    }
  });

  async function verifyChallenge(formElement, resultElement) {
    if (!challenge) throw new Error('Start sign-in again before entering a code.');
    const button = formElement.querySelector('[type="submit"]');
    button.disabled = true;
    resultElement.textContent = 'Verifying code…';
    try {
      const { error } = await client.auth.mfa.verify({ ...challenge, code: formElement.elements.code.value.trim() });
      if (error) throw error;
      await client.auth.refreshSession();
      challenge = undefined;
      const { data } = await client.auth.getSession();
      await showForSession(data.session);
    } catch (error) {
      resultElement.textContent = error.message || 'Code could not be verified.';
    } finally {
      button.disabled = false;
    }
  }

  mfaForm.addEventListener('submit', async e => {
    e.preventDefault();
    await verifyChallenge(mfaForm, message);
  });

  logout.addEventListener('click', async () => {
    ++generation;
    challenge = undefined;
    const button = logout;
    button.disabled = true;
    try {
      if (client) await client.auth.signOut();
    } catch (error) {
      setMessage(error.message || 'Could not sign out.', true);
      return;
    } finally {
      button.disabled = false;
    }
    showLogin('You have been signed out.');
  });

  gateEnroll.addEventListener('click', async () => {
    gateEnroll.disabled = true;
    setGateResult('Creating enrollment…');
    try {
      client ||= await authClient();
      const { data, error } = await client.auth.mfa.enroll({
        factorType: 'totp', issuer: 'ROXR', friendlyName: 'ROXR Admin',
      });
      if (error) throw error;
      $('#admin-mfa-gate-secret').textContent = data.totp.secret;
      const qr = $('#admin-mfa-gate-qr');
      qr.replaceChildren();
      const img = document.createElement('img');
      img.src = data.totp.qr_code;
      img.alt = 'Authenticator QR code';
      img.width = 180;
      img.height = 180;
      qr.append(img);
      gateVerify.dataset.factor = data.id;
      gateEnrollPanel.hidden = false;
      gateVerify.hidden = false;
      setGateResult('Scan the QR code, then verify with a 6-digit code.');
    } catch (error) {
      setGateResult(error.message || 'Could not start MFA enrollment.', true);
    } finally {
      gateEnroll.disabled = false;
    }
  });

  gateVerify.addEventListener('submit', async e => {
    e.preventDefault();
    const formElement = e.currentTarget, button = formElement.querySelector('[type="submit"]');
    button.disabled = true;
    setGateResult('Verifying enrollment…');
    try {
      const factorId = formElement.dataset.factor;
      const challengeResult = await client.auth.mfa.challenge({ factorId });
      if (challengeResult.error) throw challengeResult.error;
      const { error } = await client.auth.mfa.verify({
        factorId, challengeId: challengeResult.data.id, code: formElement.elements.code.value.trim(),
      });
      if (error) throw error;
      await client.auth.refreshSession();
      const { data } = await client.auth.getSession();
      await showForSession(data.session);
    } catch (error) {
      setGateResult(error.message || 'Code could not be verified.', true);
    } finally {
      button.disabled = false;
    }
  });

  ['click', 'keydown', 'input', 'scroll'].forEach(type => {
    document.addEventListener(type, () => { if (!workspace.hidden) { armIdleTimerOnly(); ping(); } }, { passive: true });
  });
  function armIdleTimerOnly() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(async () => {
      ++generation;
      if (client) await client.auth.signOut();
      showLogin();
      setMessage('Signed out after 30 minutes of inactivity.');
    }, IDLE_MS);
  }

  async function refreshMfaStatus() {
    const status = $('#mfa-status');
    const enrollButton = $('#mfa-enroll-button');
    const unenrollButton = $('#mfa-unenroll-button');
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
    } catch (error) {
      status.textContent = error.message || 'Could not read authenticator status.';
    }
  }
  window.addEventListener('roxr:admin-authenticated', refreshMfaStatus);

  $('#mfa-enroll-button')?.addEventListener('click', async () => {
    const status = $('#mfa-status');
    const button = $('#mfa-enroll-button');
    button.disabled = true;
    try {
      client ||= await authClient();
      status.textContent = 'Creating enrollment…';
      const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', issuer: 'ROXR', friendlyName: 'ROXR Admin' });
      if (error) throw error;
      $('#mfa-secret').textContent = data.totp.secret;
      const qr = $('#mfa-qr');
      qr.replaceChildren();
      const img = document.createElement('img');
      img.src = data.totp.qr_code;
      img.alt = 'Authenticator QR code';
      img.width = 180;
      img.height = 180;
      qr.append(img);
      $('#mfa-enroll').hidden = false;
      $('#mfa-verify-form').hidden = false;
      $('#mfa-verify-form').dataset.factor = data.id;
      status.textContent = 'Scan the code, then verify with a 6-digit code.';
    } catch (error) {
      status.textContent = error.message || 'Could not start MFA enrollment.';
    } finally {
      button.disabled = false;
    }
  });

  $('#mfa-verify-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const formElement = e.currentTarget, result = $('#mfa-result'), button = formElement.querySelector('button');
    button.disabled = true;
    result.textContent = 'Verifying…';
    try {
      const factorId = formElement.dataset.factor;
      const challengeResult = await client.auth.mfa.challenge({ factorId });
      if (challengeResult.error) throw challengeResult.error;
      const { error } = await client.auth.mfa.verify({
        factorId, challengeId: challengeResult.data.id, code: formElement.elements.code.value.trim(),
      });
      if (error) throw error;
      formElement.reset();
      formElement.hidden = true;
      $('#mfa-enroll').hidden = true;
      result.textContent = 'Authenticator enabled.';
      await refreshMfaStatus();
    } catch (error) {
      result.textContent = error.message || 'Code could not be verified.';
    } finally {
      button.disabled = false;
    }
  });

  $('#mfa-unenroll-button')?.addEventListener('click', async () => {
    const button = $('#mfa-unenroll-button');
    const factorId = button.dataset.factor;
    if (!factorId || !confirm('Remove authenticator protection from this admin account?')) return;
    button.disabled = true;
    try {
      const { error } = await client.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      await refreshMfaStatus();
    } catch (error) {
      $('#mfa-status').textContent = error.message || 'Could not remove authenticator.';
    } finally {
      button.disabled = false;
    }
  });

  authClient().then(async c => {
    client = c;
    const { data } = await c.auth.getSession();
    await showForSession(data.session);
    c.auth.onAuthStateChange(event => {
      if (event !== 'SIGNED_OUT') return;
      ++generation;
      showLogin('Your session ended. Sign in again.');
    });
  }).catch(error => showLogin(error.message || 'Account service is unavailable.', true));
})();
