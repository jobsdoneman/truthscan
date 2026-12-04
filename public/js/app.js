import { icon, esc, modal, DISCLAIMER } from './ui.js';
import { auth, compareTray } from './api.js';
import { homeView } from './views/home.js';
import { scanView } from './views/scan.js';
import { productView } from './views/product.js';
import { ingredientView } from './views/ingredient.js';
import { photoView, photoResultView } from './views/photo.js';
import { historyView } from './views/history.js';
import { compareView } from './views/compare.js';
import { accountView } from './views/account.js';
import { soonView } from './views/soon.js';

export const NAV = [
  { path: '/', label: 'Home', icon: 'home' },
  { path: '/scan', label: 'Scan Food', short: 'Scan', icon: 'barcode' },
  { path: '/medication', label: 'Scan Medication', short: 'Meds', icon: 'pill', soon: true },
  { path: '/research', label: 'Research & Discover', icon: 'search', soon: true },
  { path: '/lab-results', label: 'Lab Results', icon: 'flask', soon: true },
  { path: '/history', label: 'My History', short: 'History', icon: 'history' },
  { path: '/alerts', label: 'Safety Alerts', icon: 'bell', soon: true },
  { path: '/account', label: 'My Account', icon: 'user' },
];
const TABS = ['/', '/scan', '/medication', '/history'];

const routes = [
  [/^\/$/, homeView],
  [/^\/scan$/, scanView],
  [/^\/product\/(\d{6,14})$/, productView],
  [/^\/ingredient\/([\w-]+)$/, ingredientView],
  [/^\/photo$/, photoView],
  [/^\/photo\/result$/, photoResultView],
  [/^\/history$/, historyView],
  [/^\/compare$/, compareView],
  [/^\/account$/, accountView],
  [/^\/(medication|research|lab-results|alerts)$/, soonView],
];

const app = document.getElementById('app');
let cleanup = null;

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path, query: new URLSearchParams(qs || '') };
}

async function render() {
  const { path, query } = parseHash();
  if (typeof cleanup === 'function') { try { await cleanup(); } catch { /* ignore */ } }
  cleanup = null;
  document.body.classList.remove('drawer-open');
  renderNav(path);
  const match = routes.find(([re]) => re.test(path));
  if (!match) { app.innerHTML = `<div class="card"><h2>Page not found</h2><a class="btn" href="#/">Go home</a></div>`; return; }
  const params = path.match(match[0]).slice(1);
  window.scrollTo(0, 0);
  try {
    cleanup = await match[1]({ el: app, params, query, path });
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card"><h2>Something went wrong</h2><p class="muted">${esc(e.message)}</p><a class="btn" href="#/">Go home</a></div>`;
  }
  app.focus({ preventScroll: true });
}

function isActive(itemPath, path) {
  if (itemPath === '/') return path === '/';
  if (itemPath === '/scan') return path === '/scan' || path.startsWith('/product') || path.startsWith('/photo') || path.startsWith('/ingredient');
  if (itemPath === '/history') return path === '/history' || path === '/compare';
  return path === itemPath;
}

function navList(path) {
  return `<ul class="nav-list">${NAV.map(n => `<li><a href="#${n.path}" class="${isActive(n.path, path) ? 'active' : ''}">${icon(n.icon)}<span>${esc(n.label)}</span>${n.soon ? '<span class="soon">Soon</span>' : ''}</a></li>`).join('')}</ul>`;
}

function renderNav(path) {
  document.getElementById('sidebar').innerHTML = `
    <a class="brand" href="#/"><span class="logo">${icon('barcode', 18)}</span>TRUTHSCAN</a>
    ${navList(path)}
    <div style="margin-top:auto" class="xs faint">${esc(DISCLAIMER)}</div>`;
  document.getElementById('drawer').innerHTML = `
    <div class="row space" style="margin-bottom:12px"><strong>Menu</strong><button class="icon-btn" id="drawerClose" aria-label="Close menu">${icon('close')}</button></div>
    ${navList(path)}
    <p class="xs faint" style="margin-top:20px">${esc(DISCLAIMER)}</p>`;
  document.getElementById('drawerClose').onclick = () => document.body.classList.remove('drawer-open');
  document.getElementById('tabbar').innerHTML = TABS.map(p => {
    const n = NAV.find(x => x.path === p);
    if (p === '/scan') return `<a href="#/scan" class="scan-tab ${isActive(p, path) ? 'active' : ''}"><span class="bubble">${icon('barcode', 22)}</span>${esc(n.short)}</a>`;
    return `<a href="#${p}" class="${isActive(p, path) ? 'active' : ''}">${icon(n.icon)}${esc(n.short || n.label)}</a>`;
  }).join('') + `<button id="tabMenu" aria-label="Open menu">${icon('menu')}More</button>`;
  document.getElementById('tabMenu').onclick = () => document.body.classList.add('drawer-open');
  renderCompareBar(path);
}

function renderCompareBar(path) {
  const items = compareTray.all();
  const bar = document.getElementById('compareBar');
  if (!items.length || path === '/compare') { bar.innerHTML = ''; return; }
  bar.innerHTML = `<div class="compare-bar">${icon('compare', 18)}
    ${items.length < 2 ? `<span>${items.length} in compare — add 1–2 more</span>` : `<a href="#/compare">Compare ${items.length} products</a>`}
    <button class="icon-btn" style="color:inherit;padding:2px" id="cmpClear" aria-label="Clear compare">${icon('close', 16)}</button></div>`;
  document.getElementById('cmpClear').onclick = () => compareTray.clear();
}

function onboarding() {
  if (localStorage.getItem('ts_onboarded')) return;
  modal(`
    <div style="text-align:center"><div style="color:var(--accent);margin-bottom:6px">${icon('shield', 40)}</div>
    <h2>Welcome to TRUTHSCAN</h2>
    <p class="muted">Know What's In It. Know What the Evidence Says.</p></div>
    <div class="stack" style="margin:14px 0">
      <div class="row">${icon('barcode')}<span>Scan a food barcode to see its ingredients, recalls and what the science says.</span></div>
      <div class="row">${icon('link')}<span>Every fact shows where it came from and how strong the evidence is.</span></div>
      <div class="row">${icon('eye')}<span>Missing information is shown as missing — never as "safe".</span></div>
    </div>
    <div class="callout warn" style="margin-bottom:16px"><strong>Important</strong>${esc(DISCLAIMER)}</div>
    <p class="xs faint">No account or health information is needed to use the food scanner.</p>
    <button class="btn primary block" data-close id="obOk">I understand — get started</button>`,
    { onMount: m => m.querySelector('#obOk').addEventListener('click', () => localStorage.setItem('ts_onboarded', '1')) });
}

document.getElementById('menuBtn').innerHTML = icon('menu');
document.querySelector('.topbar .logo').innerHTML = icon('barcode', 18);
document.getElementById('menuBtn').onclick = () => document.body.classList.add('drawer-open');
document.getElementById('drawerBackdrop').onclick = () => document.body.classList.remove('drawer-open');
window.addEventListener('hashchange', render);
window.addEventListener('compare-changed', () => renderCompareBar(parseHash().path));

await auth.refresh();
render();
onboarding();
