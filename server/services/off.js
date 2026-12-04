// Open Food Facts client (free, no key). Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
import { db, nowIso } from '../db.js';

const BASE = 'https://world.openfoodfacts.org';
// OFF asks API clients to identify themselves. Set OFF_USER_AGENT to "AppName/version (contact)" in production.
const UA = process.env.OFF_USER_AGENT || 'TRUTHSCAN/0.1 (food transparency app)';
const CACHE_DAYS = 7;

const FIELDS = [
  'code', 'product_name', 'product_name_en', 'generic_name', 'brands', 'quantity', 'image_front_url', 'image_ingredients_url',
  'ingredients', 'ingredients_text', 'ingredients_text_en', 'additives_tags', 'allergens_tags', 'allergens', 'traces_tags',
  'nutriments', 'nutrition_data_per', 'nova_group', 'countries_tags', 'origins', 'origins_tags', 'manufacturing_places',
  'categories_tags', 'labels_tags', 'last_modified_t', 'ingredients_analysis_tags', 'lang',
].join(',');

export const isValidBarcode = code => /^\d{6,14}$/.test(code);

async function getJson(url, attempt = 0) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (res.status === 404) return null;
  // OFF rate-limits (search: ~10 req/min). Retry once after a short pause.
  if ((res.status === 503 || res.status === 429) && attempt === 0) {
    await new Promise(r => setTimeout(r, 1500));
    return getJson(url, 1);
  }
  if (!res.ok) throw new Error(`Open Food Facts returned HTTP ${res.status}`);
  return res.json();
}

export async function fetchProduct(code, { refresh = false } = {}) {
  const cached = db.prepare('SELECT raw_json, fetched_at FROM products WHERE code = ?').get(code);
  if (cached && !refresh && Date.now() - Date.parse(cached.fetched_at) < CACHE_DAYS * 864e5) {
    return { raw: JSON.parse(cached.raw_json), fetched_at: cached.fetched_at, cached: true };
  }
  let json;
  try {
    json = await getJson(`${BASE}/api/v2/product/${code}.json?fields=${FIELDS}`);
  } catch (e) {
    if (cached) return { raw: JSON.parse(cached.raw_json), fetched_at: cached.fetched_at, cached: true, stale: true };
    throw e;
  }
  if (!json || json.status === 0 || !json.product) return null;
  const raw = json.product;
  const fetched_at = nowIso();
  db.prepare(`INSERT INTO products (code, name, brand, data_source, raw_json, fetched_at) VALUES (?, ?, ?, 'openfoodfacts', ?, ?)
    ON CONFLICT(code) DO UPDATE SET name=excluded.name, brand=excluded.brand, raw_json=excluded.raw_json, fetched_at=excluded.fetched_at`)
    .run(code, productName(raw), firstBrand(raw), JSON.stringify(raw), fetched_at);
  return { raw, fetched_at, cached: false };
}

export async function searchProducts(q) {
  const url = `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_en,brands,image_front_small_url,quantity`;
  const json = await getJson(url);
  return (json?.products || [])
    .filter(p => p.code && (p.product_name || p.product_name_en))
    .map(p => ({ code: p.code, name: p.product_name_en || p.product_name, brand: (p.brands || '').split(',')[0].trim(), image: p.image_front_small_url || null, quantity: p.quantity || null }));
}

export const productName = p => (p.product_name_en || p.product_name || p.generic_name || '').trim() || null;
export const firstBrand = p => (p.brands || '').split(',')[0].trim() || null;
const stripLang = t => String(t).replace(/^[a-z]{2}:/, '').replace(/-/g, ' ');

// Flatten nested OFF ingredients (sub-ingredients) while keeping parent context.
function flattenIngredients(list, depth = 0, out = []) {
  for (const i of list || []) {
    out.push({ text: i.text, id: i.id, percent_estimate: i.percent_estimate ?? null, depth, vegan: i.vegan ?? null });
    if (i.ingredients) flattenIngredients(i.ingredients, depth + 1, out);
  }
  return out;
}

export function normalizeProduct(raw, fetched_at) {
  const n = raw.nutriments || {};
  const num = k => (typeof n[k] === 'number' ? n[k] : (n[k] != null && !isNaN(+n[k]) ? +n[k] : null));
  const nutrition = {
    per: '100 g',
    energy_kcal: num('energy-kcal_100g'),
    fat: num('fat_100g'),
    saturated_fat: num('saturated-fat_100g'),
    carbohydrates: num('carbohydrates_100g'),
    sugars: num('sugars_100g'),
    fiber: num('fiber_100g'),
    proteins: num('proteins_100g'),
    salt: num('salt_100g'),
  };
  const ingredientsText = (raw.ingredients_text_en || raw.ingredients_text || '').trim();
  return {
    code: raw.code,
    name: productName(raw),
    brand: firstBrand(raw),
    brands: raw.brands || null,
    quantity: raw.quantity || null,
    image: raw.image_front_url || null,
    image_ingredients: raw.image_ingredients_url || null,
    ingredients_text: ingredientsText || null,
    ingredients: flattenIngredients(raw.ingredients),
    additives_tags: raw.additives_tags || [],
    allergens: (raw.allergens_tags || []).map(stripLang),
    traces: (raw.traces_tags || []).map(stripLang),
    nutrition,
    nova_group: raw.nova_group ?? null,
    countries: (raw.countries_tags || []).map(stripLang),
    origins: (raw.origins_tags || []).map(stripLang),
    origins_text: raw.origins || null,
    manufacturing_places: raw.manufacturing_places || null,
    categories_tags: raw.categories_tags || [],
    categories: (raw.categories_tags || []).filter(t => t.startsWith('en:')).map(stripLang),
    labels: (raw.labels_tags || []).filter(t => t.startsWith('en:')).map(stripLang),
    last_modified: raw.last_modified_t ? new Date(raw.last_modified_t * 1000).toISOString().slice(0, 10) : null,
    off_url: `${BASE}/product/${raw.code}`,
    fetched_at,
  };
}
