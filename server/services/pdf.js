// Downloadable PDF product report (pdfkit, standard fonts).
import PDFDocument from 'pdfkit';

const C = { green: '#1E8E4E', yellow: '#B8860B', red: '#C0392B', grey: '#7F8C8D', ink: '#111', muted: '#555', line: '#DDD', brand: '#0F2A1D' };
const BAND_LABEL = { green: 'No concerns found', yellow: 'Caution / limited evidence', red: 'Serious warning', grey: 'No data' };

// Standard PDF fonts only cover WinAnsi; normalise common Unicode punctuation.
const t = s => String(s ?? '')
  .replace(/[‒-―−]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/…/g, '...').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/ /g, ' ')
  .normalize('NFC').replace(/[^\x00-\xFF]/g, '?');

export function renderReportPdf(report, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `TRUTHSCAN report - ${report.product.name || report.product.code}`, Author: 'TRUTHSCAN' } });
  doc.pipe(res);
  const W = doc.page.width - 96;
  const h = (txt, size = 14) => { doc.moveDown(0.8).font('Helvetica-Bold').fontSize(size).fillColor(C.brand).text(t(txt)); doc.moveDown(0.3); };
  const p = (txt, opts = {}) => doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.size || 10).fillColor(opts.color || C.ink).text(t(txt), { width: W, ...opts });
  const tag = s => `[${s}]`;
  const rule = () => { doc.moveDown(0.4); doc.strokeColor(C.line).lineWidth(0.5).moveTo(48, doc.y).lineTo(48 + W, doc.y).stroke(); doc.moveDown(0.4); };

  // Header
  doc.rect(0, 0, doc.page.width, 70).fill(C.brand);
  doc.fillColor('#fff').font('Helvetica-Bold').fontSize(20).text('TRUTHSCAN', 48, 22);
  doc.font('Helvetica').fontSize(9).text("Know What's In It. Know What the Evidence Says.", 48, 46);
  doc.y = 90; doc.fillColor(C.ink);

  const pr = report.product;
  p(pr.name || 'Unnamed product', { bold: true, size: 16 });
  p(`${pr.brand || 'Brand not available'}${pr.quantity ? ' - ' + pr.quantity : ''}   |   Barcode ${pr.code}`, { color: C.muted });
  p(`Product data: ${report.source_tags.product_data} - ${report.source_tags.product_data_note}`, { size: 8, color: C.muted });
  p(`Report generated ${report.generated_at.slice(0, 16).replace('T', ' ')} UTC`, { size: 8, color: C.muted });

  // Scores
  const T_LABEL = { green: 'Good information', yellow: 'Some information missing', red: 'Much information missing' };
  for (const [title, s, labels] of [['Evidence & Safety Score', report.scores.safety, BAND_LABEL], ['Transparency Score', report.scores.transparency, T_LABEL]]) {
    h(title);
    const val = s.score == null ? 'Cannot be calculated' : `${s.score} / 100`;
    p(`${val}   (${labels[s.band] || ''}${s.partial ? ', partial' : ''})`, { bold: true, color: C[s.band] || C.ink, size: 12 });
    p('How this was calculated:', { bold: true, size: 9 });
    for (const b of s.breakdown) {
      const pts = b.max != null ? `${b.points}/${b.max}` : `${b.points > 0 ? '+' : ''}${b.points}`;
      p(`  ${pts}  ${b.factor}${b.detail ? ' - ' + b.detail : ''}${b.reason ? ' - ' + b.reason : ''} ${b.source_tag ? tag(b.source_tag) : ''}`, { size: 8.5 });
    }
    if (!s.breakdown.length) p('  No deductions could be calculated.', { size: 8.5 });
    for (const n of s.notes || []) p(`  Note: ${n}`, { size: 8.5, color: C.muted });
  }

  // Recalls
  h('Recall check');
  if (report.recalls?.error) p(`Recall database could not be reached: ${report.recalls.error}`, { color: C.muted });
  else if (!report.recalls?.matches?.length) p(`No matching recalls found in U.S. FDA enforcement reports. ${tag('Public database')}`);
  else for (const r of report.recalls.matches) {
    p(`${r.match_label}: ${r.recall_number} - ${r.classification || ''} - ${r.status || ''} - initiated ${r.initiation_date || 'n/a'}`, { bold: true, size: 9, color: r.match_type === 'barcode' ? C.red : C.yellow });
    p(`Reason: ${r.reason || 'n/a'}`, { size: 8.5 });
    p(`Product: ${r.product_description || ''}`, { size: 8.5 });
    p(`Lot/code info: ${r.code_info || 'n/a'}   Firm: ${r.recalling_firm || 'n/a'} ${tag('Public database')}`, { size: 8.5 });
    doc.moveDown(0.3);
  }
  if (report.recalls?.coverage_note) p(report.recalls.coverage_note, { size: 8, color: C.muted });

  // Ingredients
  h('Ingredients');
  if (!report.ingredients.length) p(`No ingredient list available ${tag('Not available')}`);
  for (const i of report.ingredients.filter(i => !i.duplicate)) {
    const label = i.ingredient_id ? `${BAND_LABEL[i.status]} - Evidence: ${i.evidence_level}` : 'No data in TRUTHSCAN database yet';
    p(`${i.depth ? '    - ' : '- '}${i.text}${i.matched_name && i.matched_name.toLowerCase() !== i.text.toLowerCase() ? ` (${i.matched_name})` : ''}: ${label} ${tag(i.source_tag)}`, { size: 9, color: C[i.status] || C.ink });
  }
  p(`Allergens: ${pr.allergens?.length ? pr.allergens.join(', ') : 'none recorded'}${pr.traces?.length ? '   May contain: ' + pr.traces.join(', ') : ''} ${tag(report.source_tags.product_data)}`, { size: 9 });
  p(`NOVA processing group: ${pr.nova_group ?? 'not available'} ${tag(pr.nova_group ? 'Public database' : 'Not available')}`, { size: 9 });

  // Nutrition
  h('Nutrition (per 100 g)');
  const n = pr.nutrition || {};
  const nv = (k, u = 'g') => (n[k] == null ? 'n/a' : `${n[k]} ${u}`);
  p(`Energy ${nv('energy_kcal', 'kcal')}   Fat ${nv('fat')}   Saturates ${nv('saturated_fat')}   Carbs ${nv('carbohydrates')}   Sugars ${nv('sugars')}   Fibre ${nv('fiber')}   Protein ${nv('proteins')}   Salt ${nv('salt')}`, { size: 9 });

  // Contaminants
  if (report.contaminants) {
    h('Contaminants');
    for (const c of report.contaminants) {
      p(c.label, { bold: true, size: 10 });
      if (c.product_specific.status === 'none') p(`No product-specific lab testing found. ${tag('Not available')}`, { size: 9 });
      else for (const l of c.product_specific.results) {
        p(`${l.lab_name} (${l.accreditation || 'accreditation n/a'}) - lot ${l.batch_lot || 'n/a'} - ${l.test_method} - tested ${l.test_date} ${tag('Product-specific lab test')}`, { size: 9 });
        for (const f of l.findings) p(`   ${f.analyte}: ${f.detected === false ? 'not detected' : `${f.value} ${f.unit || ''}`}${f.limit != null ? ` (limit ${f.limit} ${f.unit || ''})` : ''}`, { size: 8.5 });
      }
      for (const r of c.category_level) p(`Category-level, not product-specific: ${r.title} - ${r.statement} (${r.source.name}) ${tag(r.source_tag)}`, { size: 8.5, color: C.muted });
    }
  }

  // Sources
  h('Sources');
  const srcs = new Map();
  srcs.set('off', { name: 'Open Food Facts', url: pr.off_url });
  srcs.set('fda', { name: 'openFDA Food Enforcement Reports', url: 'https://open.fda.gov/apis/food/enforcement/' });
  for (const c of report.contaminants || []) for (const r of c.category_level) srcs.set(r.source.id, r.source);
  for (const s of srcs.values()) p(`- ${s.name}: ${s.url}`, { size: 8.5 });
  p('Ingredient-level evidence and sources are listed in the app under each ingredient.', { size: 8.5, color: C.muted });

  rule();
  p(report.disclaimer, { size: 8.5, color: C.muted });
  p('Hazard is not the same as risk: a classification describes whether something can cause harm under some conditions, not how likely harm is at the amounts eaten.', { size: 8.5, color: C.muted });
  doc.end();
}
