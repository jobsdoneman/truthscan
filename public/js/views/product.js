import { icon, esc, loading, statusPill, dot, levelChip, srcTag, sourceLink, disclaimerFooter, modal, toast, fmtDate, STATUS_LABEL } from '../ui.js';
import { api, auth, localHistory, compareTray } from '../api.js';

export async function productView({ el, params, query }) {
  const code = params[0];
  el.innerHTML = loading('Looking up product, checking recalls…');
  let report;
  try {
    report = await api(`/api/products/${code}?method=${encodeURIComponent(query.get('method') || 'history')}${query.get('refresh') ? '&refresh=1' : ''}`);
  } catch (e) {
    if (e.status === 404) {
      el.innerHTML = `
        <div class="card">
          <h2>${icon('search')} Product not found</h2>
          <p>Barcode <span class="mono">${esc(code)}</span> is not in Open Food Facts yet.</p>
          <p class="muted small">This does not mean anything is wrong with the product — the public database is simply missing it.</p>
          <div class="row wrap">
            <a class="btn primary" href="#/photo?code=${esc(code)}">${icon('camera')} Photograph the ingredient label</a>
            <a class="btn" href="#/scan">Try another barcode</a>
          </div>
          <p class="xs faint" style="margin-top:12px">You can also add the product to Open Food Facts at <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener">openfoodfacts.org</a> so everyone benefits.</p>
        </div>${disclaimerFooter()}`;
      return;
    }
    el.innerHTML = `<div class="card"><h2>Could not load this product</h2><p class="muted">${esc(e.message)}</p><a class="btn" href="#/product/${esc(code)}">Try again</a></div>`;
    return;
  }
  if (!auth.user) localHistory.add(code, report.product.name);
  el.innerHTML = renderReport(report, { mode: 'product' });
  bindReport(el, report);
}

// ---------- rendering (shared with the photo-label flow) ----------
export function renderReport(r, { mode = 'product' } = {}) {
  const p = r.product;
  const isProduct = mode === 'product';
  const barcodeRecalls = (r.recalls?.matches || []).filter(m => m.match_type === 'barcode');
  const possible = (r.recalls?.matches || []).filter(m => m.match_type !== 'barcode');

  return `
    ${isProduct ? `<a href="javascript:history.back()" class="small row" style="gap:4px;margin-bottom:10px">${icon('back', 18)} Back</a>` : ''}
    ${r.is_demo ? `<div class="callout warn" style="margin-bottom:12px"><span class="chip demo">DEMO DATA</span> This report uses sample data for testing.</div>` : ''}
    ${r.unverified_input ? `<div class="callout warn" style="margin-bottom:12px"><strong>${icon('alert', 18)} Unverified input</strong>This ingredient list was read from your photo and confirmed by you. It has not been checked against the manufacturer or a database.</div>` : ''}

    <div class="card">
      <div class="p-head">
        ${p.image ? `<img class="p-img" src="${esc(p.image)}" alt="Product photo" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'p-img placeholder',textContent:'No image'}))">` : `<div class="p-img placeholder">${icon(isProduct ? 'barcode' : 'camera', 34)}</div>`}
        <div class="grow" style="min-width:0">
          <h1>${esc(p.name || 'Unnamed product')}</h1>
          <div class="muted">${esc([p.brand, p.quantity].filter(Boolean).join(' · ') || (isProduct ? 'Brand not available' : ''))}</div>
          ${p.code ? `<div class="xs faint mono" style="margin-top:4px">Barcode ${esc(p.code)}</div>` : ''}
          <div class="row wrap" style="gap:6px;margin-top:8px">${srcTag(r.source_tags.product_data)}${p.countries?.length ? `<span class="chip">Sold in: ${esc(p.countries.slice(0, 3).join(', '))}${p.countries.length > 3 ? '…' : ''}</span>` : ''}</div>
        </div>
      </div>
      <p class="xs faint" style="margin:10px 0 0">${esc(r.source_tags.product_data_note)}${p.last_modified ? ` Last updated in database: ${fmtDate(p.last_modified)}.` : ''}</p>
      ${isProduct ? `
      <div class="row wrap" style="margin-top:14px;gap:8px">
        <button class="btn small" id="saveBtn">${icon(r.saved ? 'saved' : 'save', 18)} ${r.saved ? 'Saved' : 'Save'}</button>
        <button class="btn small" id="cmpBtn">${icon('compare', 18)} <span>${compareTray.has(p.code) ? 'In compare' : 'Compare'}</span></button>
        <a class="btn small" href="/api/products/${esc(p.code)}/report.pdf" download>${icon('download', 18)} PDF report</a>
        <button class="btn small" id="errBtn">${icon('flag', 18)} Report an error / Manufacturer correction</button>
      </div>` : ''}
    </div>

    ${barcodeRecalls.length ? `<div class="callout bad" style="margin-bottom:14px"><strong>${icon('alert', 18)} Recall record found for this barcode</strong>${barcodeRecalls.length} U.S. FDA recall record(s) list this barcode. Check the lot numbers and dates below against your package.</div>` : ''}
    ${!barcodeRecalls.length && possible.length ? `<div class="callout warn" style="margin-bottom:14px"><strong>${icon('alert', 18)} Possible recall match</strong>${possible.length} recall record(s) mention a similar brand/product name. This is a possible match only — compare the details below with your package.</div>` : ''}

    <div class="grid-2">
      ${scoreCard('Evidence & Safety Score', r.scores.safety, 'Based on ingredient concerns, regulatory classifications, recalls and verified lab results.')}
      ${scoreCard('Transparency Score', r.scores.transparency, 'How complete the product information is. Not a safety rating.')}
    </div>

    <div class="section-title">Ingredients</div>
    <div class="card">
      ${r.ingredients.length ? `
        <p class="small muted" style="margin-top:0">Tap an ingredient to see what it is, why it's used and what the evidence says.</p>
        <ul class="list">${r.ingredients.filter(i => !i.duplicate || i.depth === 0).map(ingredientRow).join('')}</ul>
        ${p.ingredients_text ? `<details class="how"><summary>${icon('chevron', 16)}Ingredient text as printed</summary><p class="small muted" style="margin-top:8px">${esc(p.ingredients_text)}</p></details>` : ''}`
      : `<div class="row">${dot('grey')}<div><strong>Ingredient list not available</strong><div class="small muted">The ingredient list is missing from the public database. ${srcTag('Not available')}</div></div></div>
         ${isProduct ? `<a class="btn small" style="margin-top:12px" href="#/photo?code=${esc(p.code)}">${icon('camera', 18)} Add from a label photo</a>` : ''}`}
    </div>

    ${r.additives?.length ? `
      <div class="card flat"><h3>Additives (E-numbers) ${srcTag('Public database')}</h3>
      <div class="row wrap" style="gap:8px">${r.additives.map(a => a.ingredient_id
        ? `<a class="status-pill s-${a.status}" href="#/ingredient/${esc(a.ingredient_id)}">${esc(a.code)} ${esc(a.name)}</a>`
        : `<a class="status-pill s-grey" href="#/ingredient/unknown?name=${encodeURIComponent(a.code)}">${esc(a.code)} · no data</a>`).join('')}</div></div>` : ''}

    <div class="grid-2">
      <div class="card flat">
        <h3>Allergens ${srcTag(p.allergens?.length || p.traces?.length ? r.source_tags.product_data : 'Not available')}</h3>
        ${p.allergen_statement ? `<p class="small">${esc(p.allergen_statement)}</p>` : ''}
        ${p.allergens?.length ? `<div class="row wrap" style="gap:6px">${p.allergens.map(a => `<span class="status-pill s-yellow">${esc(a)}</span>`).join('')}</div>` : (!p.allergen_statement ? `<p class="small muted">No allergen declaration recorded. This may mean none apply, or the information is missing — check the package.</p>` : '')}
        ${p.traces?.length ? `<p class="small" style="margin-top:8px"><strong>May contain:</strong> ${esc(p.traces.join(', '))}</p>` : ''}
      </div>
      <div class="card flat">
        <h3>Processing level ${srcTag(p.nova_group ? 'Public database' : 'Not available')}</h3>
        ${p.nova_group ? `<div class="row"><span class="status-pill s-${p.nova_group >= 4 ? 'yellow' : 'green'}">NOVA ${esc(p.nova_group)}</span><span class="small muted">${esc(['', 'Unprocessed or minimally processed', 'Processed culinary ingredient', 'Processed food', 'Ultra-processed food'][p.nova_group] || '')}</span></div>
          <p class="xs faint" style="margin:8px 0 0">NOVA groups foods by how processed they are; calculated by Open Food Facts.</p>` : '<p class="small muted">NOVA group not available for this product.</p>'}
        ${p.origins?.length || p.origins_text || p.manufacturing_places ? `<dl class="kv small" style="margin-top:10px">${p.origins_text || p.origins?.length ? `<dt>Origin</dt><dd>${esc(p.origins_text || p.origins.join(', '))}</dd>` : ''}${p.manufacturing_places ? `<dt>Made in</dt><dd>${esc(p.manufacturing_places)}</dd>` : ''}</dl>` : `<p class="small muted" style="margin-top:10px">Origin and manufacturing place not stated. ${srcTag('Not available')}</p>`}
      </div>
    </div>

    ${isProduct || Object.values(p.nutrition || {}).some(v => typeof v === 'number') ? nutritionCard(p, r) : ''}

    ${r.contaminants ? `<div class="section-title">Contaminants</div>${r.contaminants.map(contaminantCard).join('')}` : ''}

    ${isProduct ? recallsCard(r.recalls) : ''}

    ${isProduct ? `
    <div class="card flat">
      <h3>Sources for this page</h3>
      <ul class="list small">
        <li style="padding:8px 0">${srcTag('From packaging')} Product data: <a href="${esc(p.off_url)}" target="_blank" rel="noopener">Open Food Facts</a> (fetched ${fmtDate(p.fetched_at)})</li>
        <li style="padding:8px 0">${srcTag('Public database')} Recalls: <a href="https://open.fda.gov/apis/food/enforcement/" target="_blank" rel="noopener">openFDA Food Enforcement Reports</a>${r.recalls?.checked_at ? ` (checked ${fmtDate(r.recalls.checked_at)})` : ''}</li>
        <li style="padding:8px 0">${srcTag('Scientific research')} Ingredient evidence: see each ingredient page for its cited sources.</li>
      </ul>
    </div>` : ''}
    ${disclaimerFooter()}`;
}

function scoreCard(title, s, subtitle) {
  const na = s.score == null;
  const color = { green: 'var(--ok)', yellow: 'var(--warn)', red: 'var(--bad)', grey: 'var(--none)' }[s.band];
  return `
    <div class="card score-card">
      <div class="score-top">
        <div class="ring ${na ? 'na' : ''}" style="--p:${na ? 0 : s.score};--s:${color}" role="img" aria-label="${esc(title)}: ${na ? 'cannot be calculated' : s.score + ' out of 100'}">
          <span>${na ? 'Not<br>enough<br>data' : `${s.score}<small>/100</small>`}</span>
        </div>
        <div>
          <h3 style="margin-bottom:4px">${esc(title)}</h3>
          ${statusPill(s.band, s.headline || (s.band === 'green' ? 'Good' : s.band === 'yellow' ? 'Fair' : s.band === 'red' ? 'Low' : 'No data'))}
          <p class="xs faint" style="margin:6px 0 0">${esc(subtitle)}</p>
        </div>
      </div>
      ${(s.notes || []).length ? `<div class="stack" style="margin-top:12px">${s.notes.map(n => `<div class="small muted row" style="align-items:flex-start;gap:8px">${icon('info', 16)}<span>${esc(n)}</span></div>`).join('')}</div>` : ''}
      <details class="how">
        <summary><span class="chev">${icon('chevron', 16)}</span> How this was calculated</summary>
        ${s.max === undefined && s.breakdown?.[0]?.max === undefined
          ? `<p class="xs faint" style="margin:8px 0 0">Starts at 100. Points are subtracted for each concern below. Ingredients with no evidence record are not counted as safe.</p>`
          : `<p class="xs faint" style="margin:8px 0 0">Points are earned for each piece of information that is available. Missing information earns 0.</p>`}
        <ul class="breakdown">
          ${(s.breakdown || []).map(b => {
            const pts = b.max != null ? `${b.points}/${b.max}` : `${b.points > 0 ? '+' : ''}${b.points}`;
            const cls = b.max != null ? (b.points === b.max ? 'pos' : b.points === 0 ? 'neg' : 'zero') : (b.points < 0 ? 'neg' : b.points > 0 ? 'pos' : 'zero');
            return `<li><span class="pts ${cls}">${pts}</span><span><strong>${b.link ? `<a href="${esc(b.link)}">${esc(b.factor)}</a>` : esc(b.factor)}</strong>
              ${b.detail ? `<div class="small muted">${esc(b.detail)}</div>` : ''}${b.reason ? `<div class="small muted">${esc(b.reason)}</div>` : ''}
              <div class="row wrap" style="gap:6px;margin-top:4px">${b.evidence_level ? levelChip(b.evidence_level) : ''}${srcTag(b.source_tag)}</div></span></li>`;
          }).join('') || '<li><span></span><span class="small muted">No deductions or data points could be calculated.</span></li>'}
        </ul>
        ${s.coverage ? `<p class="xs faint">Evidence coverage: ${s.coverage.assessed} of ${s.coverage.total} distinct ingredients have records in the TRUTHSCAN evidence database.</p>` : ''}
      </details>
    </div>`;
}

function ingredientRow(i) {
  const href = i.ingredient_id ? `#/ingredient/${esc(i.ingredient_id)}` : `#/ingredient/unknown?name=${encodeURIComponent(i.text)}`;
  const label = i.ingredient_id ? STATUS_LABEL[i.status] : 'No data yet';
  return `<li><a class="list-item ${i.depth ? 'sub' : ''}" href="${href}">
    ${dot(i.status)}
    <div class="grow"><div class="title">${esc(i.text)}${i.percent_estimate != null && i.depth === 0 && i.percent_estimate >= 1 ? ` <span class="xs faint">~${Math.round(i.percent_estimate)}%</span>` : ''}</div>
      <div class="xs faint">${i.matched_name && i.matched_name.toLowerCase() !== i.text.toLowerCase() ? esc(i.matched_name) + (i.e_number ? ` (${esc(i.e_number)})` : '') + ' · ' : ''}${esc(label)}${i.ingredient_id ? ' · ' + esc(i.evidence_level) : ''}</div></div>
    <span class="chev">${icon('chevron', 18)}</span></a></li>`;
}

function nutritionCard(p, r) {
  const n = p.nutrition || {};
  const flags = Object.fromEntries((r.nutrition_flags || []).map(f => [f.nutrient, f]));
  const row = (label, key, unit, flagKey) => {
    const v = n[key];
    const f = flagKey && flags[flagKey];
    return `<tr><td>${esc(label)}</td><td>${f?.level === 'high' ? statusPill('yellow', 'High') : ''}</td><td>${v == null ? '<span class="faint">n/a</span>' : `${esc(Math.round(v * 10) / 10)} ${unit}`}</td></tr>`;
  };
  const any = Object.entries(n).some(([k, v]) => k !== 'per' && v != null);
  return `
    <div class="card flat">
      <h3>Nutrition per 100 g ${srcTag(any ? r.source_tags.product_data : 'Not available')}</h3>
      ${any ? `<table class="nut"><tr><th>Nutrient</th><th></th><th style="text-align:right">Amount</th></tr>
        ${row('Energy', 'energy_kcal', 'kcal')}${row('Fat', 'fat', 'g', 'Fat')}${row('Saturated fat', 'saturated_fat', 'g', 'Saturated fat')}
        ${row('Carbohydrates', 'carbohydrates', 'g')}${row('Sugars', 'sugars', 'g', 'Sugars')}${row('Fibre', 'fiber', 'g')}${row('Protein', 'proteins', 'g')}${row('Salt', 'salt', 'g', 'Salt')}</table>
        <p class="xs faint" style="margin:8px 0 0">"High" uses UK front-of-pack per-100 g thresholds (fat > 17.5 g, saturates > 5 g, sugars > 22.5 g, salt > 1.5 g). How much you eat matters.</p>`
      : '<p class="small muted">Nutrition information is not available for this product.</p>'}
    </div>`;
}

function contaminantCard(c) {
  const ps = c.product_specific;
  return `
    <div class="card flat">
      <h3>${esc(c.label)}</h3>
      <div class="callout ${ps.status === 'tested' ? 'info' : ''}">
        <div class="row space wrap"><strong style="margin:0">This product</strong>${srcTag(ps.source_tag)}</div>
        ${ps.status === 'none' ? `<div class="small muted" style="margin-top:4px">${esc(ps.message)} No independent testing found — this is not evidence either way.</div>`
          : ps.results.map(l => `<div class="small" style="margin-top:8px">
              <div><strong>${esc(l.lab_name)}</strong>${l.accreditation ? ` · ${esc(l.accreditation)}` : ''} · Lot ${esc(l.batch_lot || 'n/a')} · Tested ${fmtDate(l.test_date)}</div>
              <div class="xs faint">Method: ${esc(l.test_method)}${l.detection_limits ? ` · Detection limits: ${esc(typeof l.detection_limits === 'string' ? l.detection_limits : JSON.stringify(l.detection_limits))}` : ''}</div>
              <ul style="margin:6px 0 0;padding-left:18px">${l.findings.map(f => `<li>${esc(f.analyte)}: ${f.detected === false ? 'not detected' : `${esc(f.value)} ${esc(f.unit || '')}`}${f.limit != null ? ` <span class="faint">(limit ${esc(f.limit)} ${esc(f.unit || '')}${f.limit_source ? `, ${esc(f.limit_source)}` : ''})</span>` : ''}</li>`).join('')}</ul>
              ${l.report_file ? `<a class="xs" href="${esc(l.report_file)}" target="_blank" rel="noopener">View lab report</a>` : ''}</div>`).join('')}
      </div>
      ${c.category_level.length ? `<div style="margin-top:10px">${c.category_level.map(x => `
        <div class="evid-item">
          <div class="row wrap" style="gap:6px;margin-bottom:4px"><span class="chip">Category-level, not product-specific</span>${levelChip(x.evidence_level)}${srcTag(x.source_tag)}</div>
          <strong class="small">${esc(x.title)}</strong>
          <p class="small muted" style="margin:4px 0">${esc(x.statement)}</p>
          ${sourceLink(x.source)}
        </div>`).join('')}</div>` : ''}
      ${c.key === 'microbial' ? '<p class="xs faint" style="margin:10px 0 0">Microbial contamination is usually batch-specific. See the recall check below for any reported problems.</p>' : ''}
    </div>`;
}

function recallsCard(rc) {
  if (!rc) return '';
  return `
    <div class="section-title">Recall check</div>
    <div class="card">
      <div class="row space wrap"><h3 style="margin:0">${icon('bell', 20)} U.S. FDA recalls</h3>${srcTag('Public database')}</div>
      ${rc.error ? `<div class="callout warn" style="margin-top:10px">The recall database could not be reached right now. Recalls are not reflected in this report. Please try again later.</div>`
        : !rc.matches.length ? `<div class="row" style="margin-top:10px">${dot('green')}<span>No matching recalls found in FDA enforcement reports.</span></div>`
        : `<ul class="list" style="margin-top:6px">${rc.matches.map(m => `
            <li style="padding:12px 0">
              <div class="row wrap" style="gap:6px">${statusPill(m.match_type === 'barcode' ? 'red' : 'yellow', m.match_label)}<span class="chip">${esc(m.classification || 'Unclassified')}</span><span class="chip">${esc(m.status || 'Status unknown')}</span></div>
              <p style="margin:8px 0 4px"><strong>Reason:</strong> ${esc(m.reason || 'Not stated')}</p>
              <dl class="kv small">
                <dt>Product</dt><dd>${esc(m.product_description || '—')}</dd>
                <dt>Lot / codes</dt><dd>${esc(m.code_info || 'Not stated')}</dd>
                <dt>Firm</dt><dd>${esc(m.recalling_firm || '—')}</dd>
                <dt>Initiated</dt><dd>${fmtDate(m.initiation_date)}</dd>
                <dt>Recall no.</dt><dd class="mono">${esc(m.recall_number)}</dd>
              </dl>
            </li>`).join('')}</ul>`}
      <p class="xs faint" style="margin:10px 0 0">${esc(rc.coverage_note || '')} "Possible match" means the brand/name is similar; it may be a different product or package.</p>
    </div>`;
}

// ---------- interactions ----------
export function bindReport(el, r) {
  const p = r.product;
  el.querySelector('#saveBtn')?.addEventListener('click', async e => {
    const btn = e.currentTarget;
    if (!auth.user) { toast('Sign in to save products.'); location.hash = '#/account'; return; }
    try {
      if (r.saved) { await api(`/api/saved/${p.code}`, { method: 'DELETE' }); r.saved = false; }
      else { await api(`/api/saved/${p.code}`, { method: 'POST', body: { name: p.name } }); r.saved = true; }
      btn.innerHTML = `${icon(r.saved ? 'saved' : 'save', 18)} ${r.saved ? 'Saved' : 'Save'}`;
      toast(r.saved ? 'Saved to your products' : 'Removed from saved');
    } catch (err) { toast(err.message); }
  });
  el.querySelector('#cmpBtn')?.addEventListener('click', e => {
    const res = compareTray.toggle(p.code, p.name);
    if (res.full) { toast('You can compare up to 3 products.'); return; }
    e.currentTarget.querySelector('span').textContent = res.added ? 'In compare' : 'Compare';
  });
  el.querySelector('#errBtn')?.addEventListener('click', () => errorReportModal({ product_code: p.code }));
}

export function errorReportModal({ product_code = null, ingredient_id = null } = {}) {
  modal(`
    <div class="row space"><h2 style="margin:0">Report an error</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
    <p class="small muted">Help us keep TRUTHSCAN accurate. Manufacturers can submit corrections with supporting documents.</p>
    <form id="errForm">
      <div class="field"><label for="errKind">Type</label>
        <select id="errKind" class="input"><option value="error">Something on this page is wrong</option><option value="manufacturer_correction">Manufacturer correction</option></select></div>
      <div class="field"><label for="errMsg">What should be corrected?</label>
        <textarea id="errMsg" class="input" required minlength="5" maxlength="4000" placeholder="Describe the issue and, if possible, link to a source."></textarea></div>
      <div class="field"><label for="errContact">Contact (optional)</label>
        <input id="errContact" class="input" maxlength="200" placeholder="Email, if you'd like a reply"></div>
      <button class="btn primary block">Send report</button>
    </form>`, {
    onMount: (m, close) => m.querySelector('#errForm').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await api('/api/error-reports', { method: 'POST', body: { product_code, ingredient_id, kind: m.querySelector('#errKind').value, message: m.querySelector('#errMsg').value, contact: m.querySelector('#errContact').value } });
        close(); toast('Thank you — your report was received.');
      } catch (err) { toast(err.message); }
    }),
  });
}
