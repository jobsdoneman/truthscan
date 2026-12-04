import { icon, esc, loading, statusPill, levelChip, srcTag, sourceLink, disclaimerFooter, EVIDENCE_LEVELS, fmtDate } from '../ui.js';
import { api } from '../api.js';
import { errorReportModal } from './product.js';

const SECTIONS = [
  ['identity', 'What it is'],
  ['function', 'Why it’s used'],
  ['regulatory', 'Regulatory classifications'],
  ['intake', 'Intake guidance'],
  ['research', 'What research says'],
];

export async function ingredientView({ el, params, query }) {
  const id = params[0];
  const back = `<a href="javascript:history.back()" class="small row" style="gap:4px;margin-bottom:10px">${icon('back', 18)} Back</a>`;

  if (id === 'unknown') {
    const name = query.get('name') || 'This ingredient';
    el.innerHTML = `${back}
      <div class="card">
        <h1>${esc(name)}</h1>
        ${statusPill('grey')} ${levelChip('No data')} ${srcTag('Not available')}
        <p style="margin-top:14px">TRUTHSCAN does not yet have a cited evidence record for this ingredient.</p>
        <p class="muted small">"No data" is not the same as "safe" or "unsafe" — it means we have not yet reviewed and stored sources for it. Many everyday foods (for example nuts, milk or flour) are simply not in our additive-focused database yet.</p>
        <p class="muted small">We do not use AI to fill gaps: summaries are only written from stored, cited sources.</p>
        <button class="btn small" id="errBtn">${icon('flag', 18)} Suggest a source for this ingredient</button>
      </div>${disclaimerFooter()}`;
    el.querySelector('#errBtn').onclick = () => errorReportModal({ ingredient_id: `unknown:${name}`.slice(0, 80) });
    return;
  }

  el.innerHTML = loading('Loading evidence…');
  let d;
  try { d = await api(`/api/ingredients/${encodeURIComponent(id)}`); }
  catch (e) { el.innerHTML = `${back}<div class="card"><h2>Not found</h2><p class="muted">${esc(e.message)}</p></div>`; return; }

  const num = new Map(d.evidence.map((e, i) => [e.id, i + 1]));
  el.innerHTML = `${back}
    <div class="card">
      <div class="row space wrap" style="align-items:flex-start">
        <div><h1 style="margin-bottom:2px">${esc(d.name)}</h1><div class="muted">${esc([d.e_number, d.category].filter(Boolean).join(' · '))}</div></div>
        ${statusPill(d.status)}
      </div>
      <div class="row wrap" style="gap:6px;margin-top:12px">${levelChip(d.evidence_level)}<span class="xs faint">${esc(EVIDENCE_LEVELS[d.evidence_level] || '')}</span></div>
    </div>

    <div class="card" id="aiCard">
      <div class="row space wrap"><h2 style="margin:0">${icon('sparkle')} Plain-language summary</h2><span class="chip">AI-written from the sources below</span></div>
      <div id="aiBody" style="margin-top:10px">
        ${d.ai_available
          ? `<p class="small muted">An AI can summarise the ${d.evidence.length} cited items below in plain language. It may only use these sources and must show which one each statement comes from.</p><button class="btn" id="aiBtn">${icon('sparkle', 18)} Write summary</button>`
          : `<p class="small muted" style="margin:0">AI summaries are not switched on for this server. All stored evidence is shown below.</p>`}
      </div>
    </div>

    <div class="callout info" style="margin-bottom:14px"><strong>${icon('info', 16)} Hazard vs. risk</strong>A classification says whether a substance <em>can</em> cause harm under some conditions (hazard). Whether it <em>does</em> depends on the amount and how often you are exposed (risk). A listing here does not mean a product causes harm.</div>

    ${SECTIONS.map(([kind, title]) => {
      const items = d.evidence.filter(e => e.kind === kind);
      if (!items.length) return '';
      return `<div class="section-title">${esc(title)}</div><div class="card flat">${items.map(e => evidenceItem(e, num.get(e.id))).join('')}</div>`;
    }).join('')}

    <div class="card flat">
      <h3>About this record</h3>
      <p class="small muted">Each statement above was written from the cited source and checked on the date shown. Evidence labels describe how strong the evidence is for that specific statement.</p>
      <button class="btn small" id="errBtn">${icon('flag', 18)} Report an error</button>
    </div>
    ${disclaimerFooter()}`;

  el.querySelector('#errBtn').onclick = () => errorReportModal({ ingredient_id: d.id });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-ev]');
    if (b) document.getElementById(`ev-${b.dataset.ev}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  el.querySelector('#aiBtn')?.addEventListener('click', async () => {
    const body = el.querySelector('#aiBody');
    body.innerHTML = loading('Writing summary from stored sources…');
    try {
      const s = await api(`/api/ingredients/${encodeURIComponent(id)}/summary`, { method: 'POST' });
      const refs = ids => ids.map(i => `<button type="button" class="ref" data-ev="${i}" style="background:none;border:0;cursor:pointer;padding:0" title="Go to source item ${num.get(i)}">[${num.get(i)}]</button>`).join('');
      body.innerHTML = `
        <p>${esc(s.summary)}</p>
        ${s.verified_facts.length ? `<h3 style="margin-top:14px">${icon('check', 18)} What the sources state</h3><ul>${s.verified_facts.map(f => `<li>${esc(f.text)}${refs(f.evidence_ids)}</li>`).join('')}</ul>` : ''}
        ${s.uncertainties.length ? `<h3 style="margin-top:14px">${icon('info', 18)} Uncertainty &amp; limits</h3><ul>${s.uncertainties.map(f => `<li>${esc(f.text)}${refs(f.evidence_ids)}</li>`).join('')}</ul>` : ''}
        ${s.hazard_vs_risk ? `<div class="hvr">${esc(s.hazard_vs_risk)}</div>` : ''}
        <p class="xs faint" style="margin:12px 0 0">AI-generated summary of the numbered sources on this page (${esc(s.model)}, ${fmtDate(s.created_at)}). It may contain mistakes — the cited sources below are the reference. Statements without a valid source are removed automatically.</p>`;
    } catch (e) {
      body.innerHTML = `<div class="callout warn">${esc(e.message)}</div>`;
    }
  });
}

function evidenceItem(e, n) {
  return `
    <div class="evid-item" id="ev-${e.id}">
      <div class="row" style="align-items:flex-start;gap:10px">
        <span class="chip" style="flex-shrink:0">${n}</span>
        <div class="grow">
          ${e.agency || e.classification ? `<div class="small" style="margin-bottom:2px"><strong>${esc([e.agency, e.classification].filter(Boolean).join(' — '))}</strong></div>` : ''}
          <div>${esc(e.statement)}</div>
          ${e.hazard_vs_risk ? `<div class="hvr">${esc(e.hazard_vs_risk)}</div>` : ''}
          <div class="evid-meta">${e.concern !== 'none' ? statusPill(e.status, e.concern === 'serious' ? 'Serious warning' : 'Caution') : ''}${levelChip(e.evidence_level)}${srcTag(e.source_tag)}</div>
          <div style="margin-top:6px">${sourceLink(e.source)} <span class="xs faint">· checked ${fmtDate(e.date_checked)}</span></div>
        </div>
      </div>
    </div>`;
}
