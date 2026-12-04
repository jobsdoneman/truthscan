import { icon, esc, loading, statusPill, disclaimerFooter } from '../ui.js';
import { api, compareTray } from '../api.js';

export async function compareView({ el, query }) {
  const codes = (query.get('codes') || compareTray.all().map(x => x.code).join(',')).split(',').filter(Boolean);
  if (codes.length < 2) {
    el.innerHTML = `<h1>Compare products</h1><div class="card"><p>Choose 2 or 3 products to compare. Use the “Compare” button on a product report, or tick products in <a href="#/history">My History</a>.</p><a class="btn primary" href="#/history">Go to My History</a></div>`;
    return;
  }
  el.innerHTML = `<h1>Compare products</h1>${loading('Loading products…')}`;
  let reports;
  try { ({ reports } = await api(`/api/compare?codes=${codes.join(',')}`)); }
  catch (e) { el.innerHTML = `<h1>Compare products</h1><div class="callout warn">${esc(e.message)}</div>`; return; }
  const ok = reports.filter(r => !r.missing);

  const score = s => s.score == null ? `${statusPill('grey', 'Not enough data')}` : `<strong style="font-size:1.4rem">${s.score}</strong><span class="faint">/100</span><br>${statusPill(s.band, s.partial ? 'Partial' : undefined)}`;
  const flagged = r => {
    const seen = new Set();
    const bad = r.ingredients.filter(i => (i.status === 'red' || i.status === 'yellow') && !seen.has(i.ingredient_id) && seen.add(i.ingredient_id));
    return bad.length ? bad.map(i => `<div>${statusPill(i.status, i.matched_name)}</div>`).join('') : '<span class="faint">None in stored evidence</span>';
  };
  const n = (r, k, u = 'g') => r.product.nutrition?.[k] == null ? '<span class="faint">n/a</span>' : `${Math.round(r.product.nutrition[k] * 10) / 10} ${u}`;
  const rows = [
    ['Evidence & Safety', r => score(r.scores.safety)],
    ['Transparency', r => score(r.scores.transparency)],
    ['Flagged ingredients', flagged],
    ['Evidence coverage', r => r.scores.safety.coverage ? `${r.scores.safety.coverage.assessed} of ${r.scores.safety.coverage.total} ingredients` : '—'],
    ['Recalls', r => r.recalls?.error ? '<span class="faint">Not checked</span>' : r.recalls?.matches?.some(m => m.match_type === 'barcode') ? statusPill('red', 'Barcode in recall') : r.recalls?.matches?.length ? statusPill('yellow', `${r.recalls.matches.length} possible`) : statusPill('green', 'None found')],
    ['NOVA group', r => r.product.nova_group ?? '<span class="faint">n/a</span>'],
    ['Additives', r => r.additives.length ? esc(r.additives.map(a => a.code).join(', ')) : '<span class="faint">None listed</span>'],
    ['Allergens', r => r.product.allergens?.length ? esc(r.product.allergens.join(', ')) : '<span class="faint">None recorded</span>'],
    ['Energy /100 g', r => n(r, 'energy_kcal', 'kcal')],
    ['Sugars /100 g', r => n(r, 'sugars')],
    ['Sat. fat /100 g', r => n(r, 'saturated_fat')],
    ['Salt /100 g', r => n(r, 'salt')],
    ['Lab testing', r => r.lab_results?.length ? statusPill('green', `${r.lab_results.length} verified`) : '<span class="faint">No independent testing found</span>'],
  ];

  el.innerHTML = `
    <h1>Compare products</h1>
    ${reports.some(r => r.missing) ? `<div class="callout warn" style="margin-bottom:12px">Some products could not be loaded: ${esc(reports.filter(r => r.missing).map(r => r.code).join(', '))}</div>` : ''}
    <div class="card compare-wrap" style="padding:8px">
      <table class="compare-table">
        <tr><th></th>${ok.map(r => `<th><a href="#/product/${esc(r.product.code)}" style="color:var(--text)">${r.product.image ? `<img src="${esc(r.product.image)}" alt="" style="width:56px;height:56px;object-fit:contain;background:#fff;border-radius:10px;margin-bottom:6px">` : ''}${esc(r.product.name || r.product.code)}</a><div class="xs faint">${esc(r.product.brand || '')}</div></th>`).join('')}</tr>
        ${rows.map(([label, fn]) => `<tr><td>${esc(label)}</td>${ok.map(r => `<td>${fn(r)}</td>`).join('')}</tr>`).join('')}
      </table>
    </div>
    <p class="xs faint">Scores are calculated separately for each product from the same rules. Open a product to see “How this was calculated”.</p>
    <button class="btn ghost" id="clearCmp">${icon('close', 18)} Clear comparison</button>
    ${disclaimerFooter()}`;
  el.querySelector('#clearCmp').onclick = () => { compareTray.clear(); location.hash = '#/history'; };
}
