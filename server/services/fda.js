// openFDA food enforcement (recall) client. Docs: https://open.fda.gov/apis/food/enforcement/
// Coverage: U.S. FDA-regulated food recalls only. Optional OPENFDA_API_KEY raises rate limits.
import { db, nowIso } from '../db.js';

const BASE = 'https://api.fda.gov/food/enforcement.json';
const CACHE_HOURS = 24;
const STOP = new Set(['with', 'and', 'the', 'for', 'from', 'original', 'classic', 'natural', 'organic', 'flavor', 'flavour', 'flavored', 'style', 'pack', 'mini', 'size', 'family', 'value', 'brand', 'premium', 'fresh', 'free', 'light', 'lite']);

const clean = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const term = s => `"${encodeURIComponent(s.replace(/"/g, ''))}"`;

async function query(search, limit = 15) {
  const key = process.env.OPENFDA_API_KEY ? `&api_key=${encodeURIComponent(process.env.OPENFDA_API_KEY)}` : '';
  const url = `${BASE}?search=${search}&limit=${limit}&sort=report_date:desc${key}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (res.status === 404) return []; // openFDA returns 404 NOT_FOUND for zero matches
  if (!res.ok) throw new Error(`openFDA returned HTTP ${res.status}`);
  return (await res.json()).results || [];
}

const fmtDate = d => (d && d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : d || null);

function barcodeVariants(code) {
  const v = new Set([code]);
  if (code.length === 13 && code.startsWith('0')) v.add(code.slice(1)); // EAN-13 -> UPC-A
  if (code.length === 12) v.add('0' + code);
  return [...v];
}

export async function checkRecalls(product, { refresh = false } = {}) {
  const code = product.code;
  const last = db.prepare('SELECT checked_at, query_note FROM recall_checks WHERE product_code = ?').get(code);
  if (!last || refresh || Date.now() - Date.parse(last.checked_at) > CACHE_HOURS * 36e5) {
    await runCheck(product);
  }
  const rank = { barcode: 0, name: 1, 'name-other-barcodes': 2 };
  const rows = db.prepare('SELECT * FROM recalls WHERE product_code = ? ORDER BY report_date DESC').all(code).sort((a, b) => rank[a.match_type] - rank[b.match_type]);
  const check = db.prepare('SELECT checked_at, query_note FROM recall_checks WHERE product_code = ?').get(code);
  return {
    checked_at: check?.checked_at ?? null,
    query_note: check?.query_note ?? null,
    coverage_note: 'Searches U.S. FDA food enforcement reports (openFDA). Recalls in other countries are not covered yet.',
    matches: rows.map(r => ({
      recall_number: r.recall_number,
      match_type: r.match_type,
      match_label: r.match_type === 'barcode' ? 'Barcode found in recall record'
        : r.match_type === 'name-other-barcodes' ? 'Possible match (by name) — record lists different barcodes'
        : 'Possible match (by name only)',
      classification: r.classification,
      status: r.status,
      reason: r.reason,
      product_description: r.product_description,
      code_info: r.code_info,
      recalling_firm: r.recalling_firm,
      initiation_date: r.initiation_date,
      report_date: r.report_date,
      source_tag: 'Public database',
      source_id: r.source_id,
    })),
  };
}

async function runCheck(product) {
  const code = product.code;
  const found = new Map();
  const notes = [];
  let ok = 0;

  // 1) Barcode in recall text (strongest signal openFDA offers; many records list UPCs).
  const variants = barcodeVariants(code);
  try {
    const q = variants.map(v => `product_description:${term(v)}+code_info:${term(v)}`).join('+');
    for (const r of await query(q, 20)) {
      const digits = (r.product_description + ' ' + r.code_info + ' ' + (r.more_code_info || '')).replace(/\D/g, '');
      if (variants.some(v => digits.includes(v))) found.set(r.recall_number, { r, type: 'barcode' });
    }
    notes.push('barcode search done'); ok++;
  } catch (e) { notes.push(`barcode search failed: ${e.message}`); }

  // 2) Brand + product-name words (possible matches only).
  const brand = clean(product.brand);
  const words = clean(product.name).split(' ').filter(w => w.length >= 4 && !STOP.has(w) && !brand.includes(w)).sort((a, b) => b.length - a.length).slice(0, 2);
  if (brand && words.length) {
    try {
      const b = term(brand);
      const nameQ = words.map(w => `+AND+product_description:${term(w)}`).join('');
      const q = `(product_description:${b}+recalling_firm:${b})${nameQ}`;
      for (const r of await query(q, 15)) {
        if (found.has(r.recall_number)) continue;
        const text = clean(`${r.product_description} ${r.recalling_firm}`);
        const brandOk = brand.split(' ').every(t => text.includes(t));
        const desc = clean(r.product_description);
        const nameOk = words.every(w => desc.includes(w));
        // Records that list UPCs, none of which is ours, are probably a different package.
        const upcs = `${r.product_description} ${r.code_info}`.match(/\b\d[\d ]{9,15}\d\b/g) || [];
        const other = upcs.length > 0;
        if (brandOk && nameOk) found.set(r.recall_number, { r, type: other ? 'name-other-barcodes' : 'name' });
      }
      ok++;
      notes.push(`name search: brand "${brand}"${words.length ? ` + "${words.join('" / "')}"` : ''}`);
    } catch (e) { notes.push(`name search failed: ${e.message}`); }
  } else {
    notes.push(brand ? 'product name too generic, name search skipped' : 'no brand on record, name search skipped');
  }
  if (!ok) throw new Error('Recall database could not be reached: ' + notes.join('; '));

  const now = nowIso();
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM recalls WHERE product_code = ?').run(code);
    const ins = db.prepare(`INSERT INTO recalls (product_code, recall_number, match_type, classification, status, reason, product_description, code_info, recalling_firm, initiation_date, report_date, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const { r, type } of found.values()) {
      ins.run(code, r.recall_number, type, r.classification ?? null, r.status ?? null, r.reason_for_recall ?? null, r.product_description ?? null,
        [r.code_info, r.more_code_info].filter(Boolean).join(' ') || null, r.recalling_firm ?? null, fmtDate(r.recall_initiation_date), fmtDate(r.report_date), now);
    }
    db.prepare(`INSERT INTO recall_checks (product_code, checked_at, query_note) VALUES (?, ?, ?)
      ON CONFLICT(product_code) DO UPDATE SET checked_at=excluded.checked_at, query_note=excluded.query_note`).run(code, now, notes.join('; '));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
