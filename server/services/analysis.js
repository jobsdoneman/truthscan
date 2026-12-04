// Product analysis: ingredient matching, two separate scores, contaminant section.
// Principle: missing data is never treated as safe. Missing data lowers Transparency,
// and makes the Safety score partial or impossible to calculate — it never raises it.
import { db } from '../db.js';
import { factorEvidence } from '../seed/evidence-data.js';

export const SOURCE_TAGS = {
  packaging: 'From packaging',
  database: 'Public database',
  research: 'Scientific research',
  lab: 'Product-specific lab test',
  unverified: 'Unverified',
  missing: 'Not available',
};

const CONCERN_RANK = { none: 0, caution: 1, serious: 2 };
const STATUS = { none: 'green', caution: 'yellow', serious: 'red' };
const LEVEL_ORDER = ['Established', 'Limited', 'Suspected', 'Unproven claim', 'No data'];

export function sourceTagFor(sourceType) {
  return ['regulatory_opinion', 'research'].includes(sourceType) ? SOURCE_TAGS.research : SOURCE_TAGS.database;
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/^[a-z]{2}:/, '').replace(/[_*]/g, '').replace(/\s+/g, ' ').trim();

// ---------- Ingredient knowledge base ----------
let kbCache = null;
export function loadKb() {
  if (kbCache) return kbCache;
  const ings = db.prepare('SELECT * FROM ingredients').all();
  const evid = db.prepare(`SELECT e.*, s.type AS source_type, s.link_verified, s.publisher, s.doi FROM ingredient_evidence e JOIN sources s ON s.id = e.source_id ORDER BY e.id`).all();
  const byIng = new Map(ings.map(i => [i.id, { ...i, aliases: JSON.parse(i.aliases), evidence: [] }]));
  for (const e of evid) byIng.get(e.ingredient_id)?.evidence.push(e);
  const aliasMap = new Map();
  for (const ing of byIng.values()) {
    for (const a of ing.aliases) aliasMap.set(norm(a), ing.id);
    if (ing.e_number) aliasMap.set(norm(ing.e_number), ing.id);
  }
  kbCache = { byIng, aliasMap };
  return kbCache;
}
export const resetKbCache = () => { kbCache = null; };

export function summarizeIngredient(ing) {
  if (!ing) return { status: 'grey', concern: null, evidence_level: 'No data' };
  let concern = 'none';
  for (const e of ing.evidence) if (CONCERN_RANK[e.concern] > CONCERN_RANK[concern]) concern = e.concern;
  // Headline evidence level = the level attached to the most serious concern; else Established if any regulatory/intake facts.
  const driving = ing.evidence.filter(e => e.concern === concern);
  const level = driving.map(e => e.evidence_level).sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b))[0] || 'No data';
  return { status: STATUS[concern], concern, evidence_level: concern === 'none' ? 'Established' : level };
}

export function matchIngredient(text, offId) {
  const { aliasMap } = loadKb();
  const candidates = [text, offId, offId && offId.replace(/-/g, ' ')].filter(Boolean).map(norm);
  for (const c of candidates) {
    if (aliasMap.has(c)) return aliasMap.get(c);
    // "emulsifier: soy lecithin" / "colour (e150d)" style
    const stripped = c.replace(/^[a-z ]+:\s*/, '').replace(/\s*\(.*\)$/, '').trim();
    if (aliasMap.has(stripped)) return aliasMap.get(stripped);
  }
  // E-number anywhere in text, e.g. "colour (E150d)" or "e 322"
  for (const c of candidates) {
    const m = c.match(/\be\s?-?(\d{3,4})([a-z]|i{1,3})?\b/);
    if (m) {
      const exact = norm(`e${m[1]}${m[2] || ''}`);
      if (aliasMap.has(exact)) return aliasMap.get(exact);
      if (aliasMap.has(`e${m[1]}`)) return aliasMap.get(`e${m[1]}`);
    }
  }
  return null;
}

// Split a free-text ingredient list (used for OCR'd labels) respecting parentheses.
export function splitIngredientText(text) {
  const out = []; let depth = 0; let cur = '';
  for (const ch of String(text).replace(/^\s*ingredients?\s*[:\-]\s*/i, '')) {
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';') && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim().replace(/\.$/, ''));
  const flat = [];
  for (const item of out) {
    flat.push({ text: item, depth: 0 });
    const inner = item.match(/\((.+)\)/);
    if (inner) for (const sub of inner[1].split(/,|;/).map(s => s.trim()).filter(Boolean)) flat.push({ text: sub, depth: 1 });
  }
  return flat;
}

function analyzeIngredientList(list, sourceTag) {
  const { byIng } = loadKb();
  const seen = new Set();
  return list.filter(i => i.text).map(i => {
    const id = matchIngredient(i.text, i.id);
    const ing = id ? byIng.get(id) : null;
    const sum = summarizeIngredient(ing);
    const dup = id && seen.has(id); if (id) seen.add(id);
    return {
      text: i.text.replace(/_/g, ''),
      depth: i.depth || 0,
      percent_estimate: i.percent_estimate ?? null,
      ingredient_id: id,
      matched_name: ing?.name ?? null,
      e_number: ing?.e_number ?? null,
      status: sum.status,
      evidence_level: sum.evidence_level,
      duplicate: !!dup,
      source_tag: sourceTag,
    };
  });
}

function additivesFromTags(tags) {
  const { byIng } = loadKb();
  return tags.map(t => {
    const code = t.replace(/^en:/, '').toUpperCase();
    const id = matchIngredient(code);
    const ing = id ? byIng.get(id) : null;
    const s = summarizeIngredient(ing);
    return { code, ingredient_id: id, name: ing?.name ?? null, status: s.status, evidence_level: s.evidence_level, source_tag: SOURCE_TAGS.database };
  });
}

// ---------- Nutrition flags (UK FSA/DHSC per-100 g "high" thresholds) ----------
const HIGH = { fat: 17.5, saturated_fat: 5, sugars: 22.5, salt: 1.5 };
const LABEL = { fat: 'Fat', saturated_fat: 'Saturated fat', sugars: 'Sugars', salt: 'Salt' };
function nutritionFlags(n) {
  return Object.entries(HIGH).map(([k, limit]) => ({
    nutrient: LABEL[k], value: n?.[k] ?? null, high_threshold: limit,
    level: n?.[k] == null ? 'unknown' : n[k] > limit ? 'high' : 'not high',
  }));
}

// ---------- Lab results ----------
export function labResultsFor(code) {
  return db.prepare('SELECT * FROM lab_results WHERE product_code = ? AND verified = 1 ORDER BY test_date DESC').all(code)
    .map(r => ({ ...r, findings: safeJson(r.findings, []), detection_limits: safeJson(r.detection_limits, r.detection_limits) }));
}
const safeJson = (s, d) => { try { return JSON.parse(s); } catch { return d; } };

// ---------- Contaminants ----------
const CONTAMINANTS = [
  { key: 'heavy_metals', label: 'Heavy metals (lead, cadmium, arsenic, mercury)' },
  { key: 'pesticides', label: 'Pesticides (incl. glyphosate)' },
  { key: 'microplastics', label: 'Microplastics' },
  { key: 'microbial', label: 'Microbial (e.g. Salmonella, Listeria)' },
];
function categoryMatches(tags, fragments) {
  const toks = tags.map(t => '-' + t.replace(/^[a-z]{2}:/, '') + '-');
  return fragments.some(f => toks.some(t => t.includes('-' + f + '-') || t.includes('-' + f + 's-')));
}
function contaminantSection(code, categoriesTags) {
  const labs = labResultsFor(code);
  const research = db.prepare('SELECT c.*, s.name AS source_name, s.url AS source_url, s.type AS source_type, s.link_verified FROM category_research c JOIN sources s ON s.id = c.source_id').all();
  return CONTAMINANTS.map(c => {
    const mine = labs.filter(l => l.contaminant === c.key);
    return {
      key: c.key, label: c.label,
      product_specific: mine.length
        ? { status: 'tested', source_tag: SOURCE_TAGS.lab, results: mine }
        : { status: 'none', source_tag: SOURCE_TAGS.missing, message: 'No product-specific lab testing found.' },
      category_level: research.filter(r => r.contaminant === c.key && categoryMatches(categoriesTags || [], JSON.parse(r.category_match)))
        .map(r => ({ title: r.title, statement: r.statement, evidence_level: r.evidence_level, source: { id: r.source_id, name: r.source_name, url: r.source_url, link_verified: !!r.link_verified }, source_tag: sourceTagFor(r.source_type), scope: 'Category-level research — not a test of this product' })),
    };
  });
}

// ---------- Scores ----------
function safetyScore({ ingredients, hasIngredientList, nova, nutrition, recalls, labs }) {
  const breakdown = [];
  const notes = [];
  if (!hasIngredientList) {
    return {
      score: null, band: 'grey', partial: true,
      headline: 'Cannot be calculated',
      notes: ['No ingredient list is available for this product, so ingredient concerns cannot be assessed. Missing data is not treated as safe.'],
      breakdown: [], coverage: { assessed: 0, total: 0 },
    };
  }
  const unique = [];
  const seen = new Set();
  for (const i of ingredients) {
    const key = i.ingredient_id || norm(i.text);
    if (!seen.has(key)) { seen.add(key); unique.push(i); }
  }
  const assessed = unique.filter(i => i.ingredient_id);
  let score = 100;
  let ingDeduct = 0;
  for (const i of assessed) {
    if (i.status === 'red') { ingDeduct += 25; breakdown.push({ factor: `${i.matched_name}${i.e_number ? ` (${i.e_number})` : ''}`, points: -25, reason: 'Serious regulatory warning in stored evidence', evidence_level: i.evidence_level, source_tag: SOURCE_TAGS.research, link: `#/ingredient/${i.ingredient_id}` }); }
    else if (i.status === 'yellow') { ingDeduct += 8; breakdown.push({ factor: `${i.matched_name}${i.e_number ? ` (${i.e_number})` : ''}`, points: -8, reason: 'Caution or limited evidence of concern', evidence_level: i.evidence_level, source_tag: SOURCE_TAGS.research, link: `#/ingredient/${i.ingredient_id}` }); }
  }
  if (ingDeduct > 60) { breakdown.push({ factor: 'Cap on ingredient deductions', points: ingDeduct - 60, reason: 'Ingredient deductions are capped at −60' }); ingDeduct = 60; }
  score -= ingDeduct;

  if (nova === 4) {
    score -= 5;
    breakdown.push({ factor: 'Ultra-processed (NOVA 4)', points: -5, reason: factorEvidence.nova4.statement, evidence_level: factorEvidence.nova4.level, source_tag: SOURCE_TAGS.research, source_id: factorEvidence.nova4.source });
  }
  for (const f of nutrition.filter(f => f.level === 'high')) {
    score -= 4;
    breakdown.push({ factor: `High ${f.nutrient.toLowerCase()} (${f.value} g/100 g)`, points: -4, reason: `Above the UK "high" threshold of ${f.high_threshold} g per 100 g. Amount eaten matters.`, evidence_level: 'Established', source_tag: SOURCE_TAGS.packaging, source_id: factorEvidence.nutrition.source });
  }

  const classPts = { 'Class I': 40, 'Class II': 20, 'Class III': 5 };
  for (const r of recalls?.matches || []) {
    if (r.match_type !== 'barcode') continue;
    const active = r.status && r.status !== 'Terminated' && r.status !== 'Completed';
    const pts = active ? (classPts[r.classification] ?? 10) : 5;
    score -= pts;
    breakdown.push({ factor: `Recall ${r.recall_number} (${r.classification || 'unclassified'}, ${r.status || 'status unknown'})`, points: -pts, reason: `Barcode appears in an FDA recall record: ${r.reason || ''}`.trim(), source_tag: SOURCE_TAGS.database });
  }
  const nameMatches = (recalls?.matches || []).filter(r => r.match_type !== 'barcode').length;
  if (nameMatches) notes.push(`${nameMatches} possible recall match(es) by name only — not counted in the score. Check the lot/date details below.`);
  if (recalls?.error) notes.push('Recall database could not be checked right now; recalls are not reflected in this score.');

  for (const l of labs) {
    for (const f of l.findings) {
      if (f.limit != null && f.value != null && Number(f.value) > Number(f.limit)) {
        score -= 15;
        breakdown.push({ factor: `Lab: ${f.analyte} above limit`, points: -15, reason: `${f.value} ${f.unit || ''} vs limit ${f.limit} ${f.unit || ''} (${l.lab_name}, lot ${l.batch_lot || 'n/a'}, ${l.test_date})`, source_tag: SOURCE_TAGS.lab });
      }
    }
  }

  score = Math.max(0, Math.round(score));
  const coverage = { assessed: assessed.length, total: unique.length };
  const partial = coverage.total > 0 && coverage.assessed / coverage.total < 0.5;
  if (coverage.total - coverage.assessed > 0) {
    notes.push(`${coverage.total - coverage.assessed} of ${coverage.total} ingredients have no record in the TRUTHSCAN evidence database yet. They are shown as "No data" (grey) and do not raise the score.`);
  }
  if (!labs.length) notes.push('No product-specific lab testing found, so contaminants are not reflected in this score.');
  const hasRed = assessed.some(i => i.status === 'red') || breakdown.some(b => b.factor.startsWith('Recall') && b.points <= -20);
  const band = hasRed ? 'red' : score >= 75 ? 'green' : score >= 50 ? 'yellow' : 'red';
  return { score, band, partial, headline: partial ? 'Partial — limited evidence coverage' : 'Based on available evidence', breakdown, notes, coverage };
}

function transparencyScore(p, labs, { ocr = false } = {}) {
  const items = [];
  const add = (label, max, got, detail) => items.push({ factor: label, max, points: got, detail, source_tag: got > 0 ? (ocr ? SOURCE_TAGS.unverified : SOURCE_TAGS.packaging) : SOURCE_TAGS.missing });
  const hasIngr = !!(p.ingredients_text || p.ingredients?.length);
  add('Ingredient list available', 25, hasIngr ? 25 : 0, hasIngr ? 'Full ingredient list on record' : 'No ingredient list on record');
  const hasAllergens = (p.allergens?.length || 0) + (p.traces?.length || 0) > 0;
  add('Allergens declared', 15, hasAllergens ? 15 : hasIngr ? 5 : 0, hasAllergens ? 'Allergen / trace information recorded' : hasIngr ? 'No allergen declaration recorded (product may genuinely contain none)' : 'No allergen information');
  const n = p.nutrition || {};
  const nutCount = ['energy_kcal', 'fat', 'saturated_fat', 'sugars', 'salt', 'proteins'].filter(k => n[k] != null).length;
  add('Nutrition facts', 15, Math.round((nutCount / 6) * 15), `${nutCount} of 6 core nutrition values recorded`);
  const hasOrigin = (p.origins?.length || 0) > 0 || !!p.origins_text;
  add('Ingredient origin stated', 10, hasOrigin ? 10 : 0, hasOrigin ? `Origin: ${p.origins_text || p.origins.join(', ')}` : 'Origin of ingredients not stated');
  add('Manufacturing place stated', 5, p.manufacturing_places ? 5 : 0, p.manufacturing_places ? `Made in: ${p.manufacturing_places}` : 'Manufacturing place not stated');
  add('Product identity (name, brand, photo)', 10, (p.name ? 4 : 0) + (p.brand ? 3 : 0) + (p.image ? 3 : 0), [p.name ? 'name' : null, p.brand ? 'brand' : null, p.image ? 'photo' : null].filter(Boolean).join(', ') || 'missing');
  const labPts = labs.length ? 20 : 0;
  items.push({ factor: 'Independent lab testing available', max: 20, points: labPts, detail: labs.length ? `${labs.length} verified lab result(s)` : 'No independent testing found', source_tag: labs.length ? SOURCE_TAGS.lab : SOURCE_TAGS.missing });
  const score = items.reduce((s, i) => s + i.points, 0);
  return { score, band: score >= 75 ? 'green' : score >= 45 ? 'yellow' : 'red', breakdown: items, notes: ['Transparency measures how complete the available product information is — not whether the product is safe.'] };
}

// ---------- Public entry points ----------
export function buildReport(product, { recalls = null, ocr = false } = {}) {
  const labs = ocr ? [] : labResultsFor(product.code);
  const packTag = ocr ? SOURCE_TAGS.unverified : SOURCE_TAGS.packaging;
  const list = product.ingredients?.length ? product.ingredients : (product.ingredients_text ? splitIngredientText(product.ingredients_text) : []);
  const ingredients = analyzeIngredientList(list, packTag);
  const additives = additivesFromTags(product.additives_tags || []);
  // Additives present in tags but not detected in the ingredient list are added for analysis.
  const listed = new Set(ingredients.map(i => i.ingredient_id).filter(Boolean));
  const extra = additives.filter(a => a.ingredient_id && !listed.has(a.ingredient_id))
    .map(a => ({ text: a.code, depth: 0, ingredient_id: a.ingredient_id, matched_name: a.name, e_number: a.code, status: a.status, evidence_level: a.evidence_level, source_tag: SOURCE_TAGS.database }));
  const allForScore = [...ingredients, ...extra];
  const nutrition = nutritionFlags(product.nutrition);
  return {
    product: { ...product, ingredients: undefined },
    source_tags: {
      product_data: ocr ? SOURCE_TAGS.unverified : SOURCE_TAGS.packaging,
      product_data_note: ocr ? 'Read from your photo by AI and confirmed by you. Not verified.' : 'Transcribed from packaging by Open Food Facts contributors (public database). May be incomplete or out of date.',
      nova: SOURCE_TAGS.database,
    },
    ingredients,
    additives,
    nutrition_flags: nutrition,
    scores: {
      safety: safetyScore({ ingredients: allForScore, hasIngredientList: list.length > 0, nova: product.nova_group, nutrition, recalls, labs }),
      transparency: transparencyScore(product, labs, { ocr }),
    },
    contaminants: ocr ? null : contaminantSection(product.code, product.categories_tags),
    recalls,
    lab_results: labs,
    is_demo: false,
    unverified_input: ocr,
    generated_at: new Date().toISOString(),
    disclaimer: 'TRUTHSCAN is for education and information. It does not diagnose, treat, or replace advice from a doctor or pharmacist.',
  };
}

export function ingredientDetail(id) {
  const { byIng } = loadKb();
  const ing = byIng.get(id);
  if (!ing) return null;
  const sum = summarizeIngredient(ing);
  const evidence = ing.evidence.map(e => ({
    id: e.id, kind: e.kind, agency: e.agency, classification: e.classification, statement: e.statement,
    hazard_vs_risk: e.hazard_vs_risk, concern: e.concern, status: STATUS[e.concern], evidence_level: e.evidence_level,
    source: { id: e.source_id, name: e.source_name, url: e.source_url, publisher: e.publisher, link_verified: !!e.link_verified, doi: e.doi },
    source_tag: sourceTagFor(e.source_type), date_checked: e.date_checked,
  }));
  return { id: ing.id, name: ing.name, e_number: ing.e_number, category: ing.category, ...sum, evidence };
}
