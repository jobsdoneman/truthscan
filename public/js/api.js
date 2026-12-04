// API client + small client-side stores (auth state, guest history, compare tray).
export class ApiError extends Error {
  constructor(status, body) { super(body?.message || body?.error || `Request failed (${status})`); this.status = status; this.body = body; }
}

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// ---- auth state
export const auth = {
  user: null,
  async refresh() { this.user = (await api('/api/auth/me').catch(() => ({ user: null }))).user; return this.user; },
};

// ---- guest history (localStorage) — moved to the account on sign-in
const LS_HIST = 'ts_history';
export const localHistory = {
  all() { try { return JSON.parse(localStorage.getItem(LS_HIST)) || []; } catch { return []; } },
  add(code, name) {
    const list = this.all().filter(x => x.code !== code);
    list.unshift({ code, name, at: new Date().toISOString() });
    localStorage.setItem(LS_HIST, JSON.stringify(list.slice(0, 50)));
  },
  clear() { localStorage.removeItem(LS_HIST); },
};

// ---- compare tray (max 3)
const LS_CMP = 'ts_compare';
export const compareTray = {
  all() { try { return JSON.parse(localStorage.getItem(LS_CMP)) || []; } catch { return []; } },
  has(code) { return this.all().some(x => x.code === code); },
  toggle(code, name) {
    let list = this.all();
    if (list.some(x => x.code === code)) list = list.filter(x => x.code !== code);
    else { if (list.length >= 3) return { full: true }; list.push({ code, name }); }
    localStorage.setItem(LS_CMP, JSON.stringify(list));
    window.dispatchEvent(new Event('compare-changed'));
    return { added: list.some(x => x.code === code) };
  },
  clear() { localStorage.removeItem(LS_CMP); window.dispatchEvent(new Event('compare-changed')); },
};
