import { icon, esc, disclaimerFooter } from '../ui.js';

const INFO = {
  medication: { icon: 'pill', title: 'Scan Medication', text: 'Look up medicines by barcode or name, with active and inactive ingredients, official labelling and safety communications — every fact cited.' },
  research: { icon: 'search', title: 'Research & Discover', text: 'Browse ingredients and topics, see what the evidence says, and follow how scientific conclusions change over time.' },
  'lab-results': { icon: 'flask', title: 'Lab Results', text: 'Independent, product-specific lab tests with lab name, accreditation, test method, detection limits, lot number and the full report.' },
  alerts: { icon: 'bell', title: 'Safety Alerts', text: 'Get notified about recalls and regulatory changes that affect products you have scanned or saved.' },
};

export async function soonView({ el, params }) {
  const i = INFO[params[0]];
  el.innerHTML = `
    <div class="card soon-hero">
      <div class="badge-icon">${icon(i.icon, 38)}</div>
      <h1>${esc(i.title)}</h1>
      <span class="chip" style="margin-bottom:14px">Coming soon</span>
      <p class="muted" style="max-width:46ch;margin:12px auto 20px">${esc(i.text)}</p>
      <a class="btn primary" href="#/scan">${icon('barcode')} Food scanning is available now</a>
    </div>
    ${disclaimerFooter()}`;
}
