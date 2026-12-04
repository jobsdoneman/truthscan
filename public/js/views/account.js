import { icon, esc, toast, fmtDate, disclaimerFooter } from '../ui.js';
import { api, auth, localHistory } from '../api.js';

export async function accountView({ el }) {
  if (auth.user) {
    el.innerHTML = `
      <h1>My Account</h1>
      <div class="card">
        <div class="row">${icon('user', 32)}<div><strong>${esc(auth.user.email)}</strong><div class="small muted">Member since ${fmtDate(auth.user.created_at)}</div></div></div>
        <div class="row wrap" style="margin-top:16px"><a class="btn" href="#/history?tab=saved">${icon('save', 18)} Saved products</a><button class="btn ghost" id="logout">Sign out</button></div>
      </div>
      ${privacyCard()}
      <div class="card flat">
        <h3>Delete account</h3>
        <p class="small muted">Permanently deletes your account, scan history and saved products.</p>
        <button class="btn danger" id="del">Delete my account</button>
      </div>
      ${disclaimerFooter()}`;
    el.querySelector('#logout').onclick = async () => { await api('/api/auth/logout', { method: 'POST' }); auth.user = null; toast('Signed out'); accountView({ el }); };
    el.querySelector('#del').onclick = async () => {
      if (!confirm('Delete your account and all its data? This cannot be undone.')) return;
      await api('/api/account', { method: 'DELETE' }); auth.user = null; toast('Account deleted'); accountView({ el });
    };
    return;
  }

  let mode = 'login';
  const draw = () => {
    el.innerHTML = `
      <h1>My Account</h1>
      <p class="muted">An account is optional. It lets you keep scan history and saved products across devices.</p>
      <div class="card">
        <div class="tabs"><button class="${mode === 'login' ? 'active' : ''}" data-m="login">Sign in</button><button class="${mode === 'register' ? 'active' : ''}" data-m="register">Create account</button></div>
        <form id="authForm">
          <div class="field"><label for="email">Email</label><input id="email" type="email" class="input" autocomplete="email" required></div>
          <div class="field"><label for="pw">Password</label><input id="pw" type="password" class="input" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" minlength="8" required>
            ${mode === 'register' ? '<span class="xs faint">At least 8 characters.</span>' : ''}</div>
          <div id="authErr"></div>
          <button class="btn primary block">${mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
      </div>
      ${privacyCard()}
      ${disclaimerFooter()}`;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    el.querySelector('#authForm').onsubmit = async e => {
      e.preventDefault();
      try {
        const { user } = await api(`/api/auth/${mode}`, { method: 'POST', body: { email: el.querySelector('#email').value, password: el.querySelector('#pw').value } });
        const local = localHistory.all();
        if (local.length) { await api('/api/history/import', { method: 'POST', body: { items: local } }).catch(() => {}); localHistory.clear(); }
        await auth.refresh();
        toast(`Signed in as ${user.email}`);
        location.hash = '#/history';
      } catch (err) {
        el.querySelector('#authErr').innerHTML = `<div class="callout bad" style="margin-bottom:12px">${esc(err.message)}</div>`;
      }
    };
  };
  draw();
}

const privacyCard = () => `
  <div class="card flat">
    <h3>${icon('shield', 18)} What we store</h3>
    <ul class="small muted" style="margin:0;padding-left:18px">
      <li>Your email address and a securely hashed password.</li>
      <li>Barcodes you scanned and products you saved (only when signed in).</li>
      <li>No health information is needed or collected to use the food scanner.</li>
      <li>Label photos are sent for text reading and are not stored.</li>
    </ul>
  </div>`;
