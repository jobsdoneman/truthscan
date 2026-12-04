import { icon, esc, loading, fmtDate, toast, disclaimerFooter } from '../ui.js';
import { api, auth, localHistory, compareTray } from '../api.js';

export async function historyView({ el, query }) {
  const tab = query.get('tab') === 'saved' ? 'saved' : 'recent';
  el.innerHTML = `
    <h1>My History</h1>
    <div class="tabs" role="tablist">
      <button role="tab" class="${tab === 'recent' ? 'active' : ''}" data-tab="recent">Recent scans</button>
      <button role="tab" class="${tab === 'saved' ? 'active' : ''}" data-tab="saved">Saved products</button>
    </div>
    <div id="body">${loading()}</div>
    ${disclaimerFooter()}`;
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = `#/history?tab=${b.dataset.tab}`; });
  const body = el.querySelector('#body');

  let items;
  if (!auth.user) {
    if (tab === 'saved') {
      body.innerHTML = `<div class="card"><p>Sign in to save products and keep your history across devices.</p><a class="btn primary" href="#/account">Sign in or create account</a></div>`;
      return;
    }
    items = localHistory.all().map(x => ({ code: x.code, name: x.name, when: x.at }));
  } else {
    try {
      items = tab === 'saved'
        ? (await api('/api/saved')).map(x => ({ code: x.code, name: x.name, when: x.saved_at }))
        : (await api('/api/history')).map(x => ({ code: x.code, name: x.name, when: x.scanned_at, times: x.times }));
    } catch (e) { body.innerHTML = `<div class="callout warn">${esc(e.message)}</div>`; return; }
  }

  if (!items.length) {
    body.innerHTML = `<div class="card"><p class="muted" style="margin:0">${tab === 'saved' ? 'No saved products yet. Tap “Save” on a product report.' : 'No scans yet.'}</p><a class="btn primary" style="margin-top:12px" href="#/scan">${icon('barcode')} Scan a product</a></div>`;
    return;
  }

  body.innerHTML = `
    <div class="card">
      <p class="small muted" style="margin-top:0">Tick 2–3 products to compare them side by side.</p>
      <ul class="list">${items.map(i => `
        <li class="row" style="gap:6px">
          <input type="checkbox" class="cmp" data-code="${esc(i.code)}" data-name="${esc(i.name || '')}" ${compareTray.has(i.code) ? 'checked' : ''} aria-label="Add to compare" style="width:22px;height:22px;flex-shrink:0">
          <a class="list-item grow" href="#/product/${esc(i.code)}">
            <div class="grow"><div class="title">${esc(i.name || 'Unnamed product')}</div><div class="xs faint"><span class="mono">${esc(i.code)}</span> · ${fmtDate(i.when)}${i.times > 1 ? ` · scanned ${i.times}×` : ''}</div></div>
            <span class="chev">${icon('chevron', 18)}</span></a>
          ${tab === 'saved' ? `<button class="icon-btn" data-unsave="${esc(i.code)}" aria-label="Remove from saved">${icon('close', 18)}</button>` : ''}
        </li>`).join('')}</ul>
    </div>
    <div class="row wrap">
      <a class="btn primary" href="#/compare">${icon('compare')} Compare selected</a>
      ${tab === 'recent' ? `<button class="btn ghost danger" id="clearHist">Clear history</button>` : ''}
    </div>
    ${!auth.user ? `<p class="small muted" style="margin-top:14px">History is stored only on this device. <a href="#/account">Sign in</a> to keep it across devices.</p>` : ''}`;

  body.querySelectorAll('.cmp').forEach(c => c.onchange = () => {
    const res = compareTray.toggle(c.dataset.code, c.dataset.name);
    if (res.full) { c.checked = false; toast('You can compare up to 3 products.'); }
  });
  body.querySelectorAll('[data-unsave]').forEach(b => b.onclick = async () => {
    await api(`/api/saved/${b.dataset.unsave}`, { method: 'DELETE' });
    b.closest('li').remove(); toast('Removed');
  });
  body.querySelector('#clearHist')?.addEventListener('click', async () => {
    if (!confirm('Clear your scan history?')) return;
    if (auth.user) await api('/api/history', { method: 'DELETE' });
    localHistory.clear();
    historyView({ el, query });
  });
}
