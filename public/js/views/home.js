import { icon, esc, disclaimerFooter, statusPill, EVIDENCE_LEVELS, fmtDate } from '../ui.js';
import { api, auth, localHistory } from '../api.js';

export async function homeView({ el }) {
  el.innerHTML = `
    <section class="hero">
      <h1>TRUTHSCAN</h1>
      <p class="tagline">Know What's In It. Know What the Evidence Says.</p>
      <div class="quick">
        <a href="#/scan" class="primary">${icon('barcode', 28)}Scan barcode</a>
        <a href="#/scan?focus=search">${icon('search', 28)}Search by name</a>
        <a href="#/photo">${icon('camera', 28)}Photo of label</a>
      </div>
    </section>

    <div class="section-title">Recently scanned</div>
    <div class="card flat" id="recent"><div class="muted small">Loading…</div></div>

    <div class="section-title">How to read results</div>
    <div class="grid-2">
      <div class="card flat legend">
        <h3>Status colours</h3>
        <div class="row">${statusPill('green')}<span class="small muted">in our stored evidence</span></div>
        <div class="row">${statusPill('yellow')}</div>
        <div class="row">${statusPill('red', 'Serious warning or recall')}</div>
        <div class="row">${statusPill('grey')}<span class="small muted">— not "safe"</span></div>
      </div>
      <div class="card flat">
        <h3>Evidence strength</h3>
        <ul class="list small">${Object.entries(EVIDENCE_LEVELS).map(([k, v]) => `<li style="padding:6px 0"><strong>${esc(k)}</strong> — <span class="muted">${esc(v)}</span></li>`).join('')}</ul>
      </div>
    </div>
    <div class="card flat">
      <h3>${icon('info', 18)} Hazard is not the same as risk</h3>
      <p class="muted small" style="margin:0">A hazard classification (for example an IARC group) says whether something <em>can</em> cause harm under some conditions. Risk depends on how much you are actually exposed to. TRUTHSCAN never says a product "causes cancer" because one ingredient was studied or classified.</p>
    </div>
    ${disclaimerFooter()}`;

  const box = el.querySelector('#recent');
  let items = [];
  if (auth.user) items = await api('/api/history').catch(() => []);
  else items = localHistory.all().map(x => ({ code: x.code, name: x.name, scanned_at: x.at }));
  box.innerHTML = items.length
    ? `<ul class="list">${items.slice(0, 5).map(i => `<li><a class="list-item" href="#/product/${esc(i.code)}">${icon('barcode', 20)}<div class="grow"><div class="title">${esc(i.name || 'Unnamed product')}</div><div class="xs faint mono">${esc(i.code)} · ${fmtDate(i.scanned_at)}</div></div><span class="chev">${icon('chevron', 18)}</span></a></li>`).join('')}</ul>
       <a href="#/history" class="small">See all history</a>`
    : `<p class="muted small" style="margin:0">Nothing scanned yet. Start with a barcode — results appear here.</p>`;
}
