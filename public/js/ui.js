// Shared UI helpers: escaping, icons, chips, status, modal, toast.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  barcode: '<path d="M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12" stroke-width="2"/>',
  pill: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M9.5 8.3l5 7.4" transform="rotate(0)"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  save: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
  saved: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" fill="currentColor"/>',
  compare: '<path d="M8 4v16M16 4v16M4 8h4M16 16h4M4 16h4M16 8h4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
export const icon = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

export const STATUS_LABEL = { green: 'No concerns found', yellow: 'Caution / limited evidence', red: 'Serious warning', grey: 'No data available' };
export const statusPill = (status, label) => `<span class="status-pill s-${status}"><span class="dot s-${status}" style="width:8px;height:8px;box-shadow:none"></span>${esc(label || STATUS_LABEL[status])}</span>`;
export const dot = status => `<span class="dot s-${status}" aria-label="${esc(STATUS_LABEL[status])}"></span>`;

export const EVIDENCE_LEVELS = {
  'Established': 'Consistent evidence or a formal conclusion by a recognised scientific or regulatory body.',
  'Limited': 'Some evidence exists but it is small, inconsistent, animal-only or observational.',
  'Suspected': 'A concern has been raised (for example a precautionary regulatory decision) but harm in people at normal intake has not been shown.',
  'Unproven claim': 'A popular claim that the available evidence does not support.',
  'No data': 'TRUTHSCAN has no stored, cited evidence for this yet.',
};
export const levelChip = l => `<span class="chip level" title="${esc(EVIDENCE_LEVELS[l] || '')}">Evidence: ${esc(l)}</span>`;

const SRC_CLASS = { 'Product-specific lab test': 'src-lab', 'Unverified': 'src-unverified', 'Not available': 'src-missing' };
export const srcTag = t => t ? `<span class="chip src ${SRC_CLASS[t] || ''}" title="Where this information comes from">${esc(t)}</span>` : '';

export function sourceLink(s) {
  if (!s) return '';
  return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" class="small">${icon('link', 14)} ${esc(s.name)}</a>${s.link_verified ? '' : ' <span class="xs faint">(link not yet verified by an editor)</span>'}`;
}

export const DISCLAIMER = 'TRUTHSCAN is for education and information. It does not diagnose, treat, or replace advice from a doctor or pharmacist.';
export const disclaimerFooter = () => `<div class="footer-disclaimer">${icon('shield', 16)} ${esc(DISCLAIMER)}</div>`;

export const loading = msg => `<div class="loading"><div class="spinner"></div><div>${esc(msg || 'Loading…')}</div></div>`;

export function toast(msg, ms = 2600) {
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

export function modal(html, { onMount } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  onMount?.(wrap.querySelector('.modal'), close);
  wrap.querySelector('input, textarea, select, button')?.focus();
  return close;
}

export const fmtDate = d => {
  if (!d) return '—';
  const dt = new Date(d.length <= 10 ? d + 'T00:00:00' : d.replace(' ', 'T') + (d.includes('Z') || d.includes('+') ? '' : 'Z'));
  return isNaN(dt) ? d : dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};
