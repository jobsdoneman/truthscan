import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import path from 'node:path';
import { db } from './db.js';
import { seed } from './seed/seed.js';
import { fetchProduct, searchProducts, normalizeProduct, isValidBarcode } from './services/off.js';
import { checkRecalls } from './services/fda.js';
import { buildReport, ingredientDetail, loadKb, summarizeIngredient } from './services/analysis.js';
import { ingredientSummary, readLabel, aiConfigured, AiError } from './services/ai.js';
import { renderReportPdf } from './services/pdf.js';
import { hashPassword, verifyPassword, createSession, destroySession, sessionMiddleware, requireUser, rateLimit } from './services/auth.js';

seed();
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '12mb' }));
app.use(sessionMiddleware);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Permissions-Policy': 'camera=(self)' });
  next();
});

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------------- Products ----------------
async function loadReport(code, { refresh = false } = {}) {
  const hit = await fetchProduct(code, { refresh });
  if (!hit) return null;
  const product = normalizeProduct(hit.raw, hit.fetched_at);
  let recalls;
  try { recalls = await checkRecalls(product, { refresh }); }
  catch (e) { recalls = { error: e.message, matches: [], coverage_note: 'U.S. FDA food enforcement reports (openFDA).' }; }
  const report = buildReport(product, { recalls });
  report.cache = { cached: hit.cached, stale: !!hit.stale };
  return report;
}

app.get('/api/products/search', wrap(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.status(400).json({ error: 'Type at least 2 characters.' });
  res.json({ results: await searchProducts(q), source_tag: 'Public database', source: 'Open Food Facts' });
}));

app.get('/api/products/:code', wrap(async (req, res) => {
  const code = req.params.code.trim();
  if (!isValidBarcode(code)) return res.status(400).json({ error: 'A barcode should be 6 to 14 digits.' });
  const report = await loadReport(code, { refresh: req.query.refresh === '1' });
  if (!report) return res.status(404).json({ error: 'not_found', message: 'This barcode is not in Open Food Facts yet.' });
  if (req.user) {
    const method = ['camera', 'manual', 'search', 'history'].includes(req.query.method) ? req.query.method : 'manual';
    if (method !== 'history') db.prepare('INSERT INTO scans (user_id, code, name, method) VALUES (?, ?, ?, ?)').run(req.user.id, code, report.product.name, method);
    report.saved = !!db.prepare('SELECT 1 FROM saved_products WHERE user_id = ? AND code = ?').get(req.user.id, code);
  }
  res.json(report);
}));

app.get('/api/products/:code/report.pdf', wrap(async (req, res) => {
  const code = req.params.code.trim();
  if (!isValidBarcode(code)) return res.status(400).send('Invalid barcode');
  const report = await loadReport(code);
  if (!report) return res.status(404).send('Product not found');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="truthscan-${code}.pdf"`);
  renderReportPdf(report, res);
}));

app.get('/api/compare', wrap(async (req, res) => {
  const codes = String(req.query.codes || '').split(',').map(s => s.trim()).filter(isValidBarcode).slice(0, 3);
  if (codes.length < 2) return res.status(400).json({ error: 'Choose 2 or 3 products to compare.' });
  const reports = await Promise.all(codes.map(c => loadReport(c).catch(() => null)));
  res.json({ reports: reports.map((r, i) => r || { missing: true, code: codes[i] }) });
}));

// Analyse a user-confirmed ingredient list (photo/OCR fallback). Labelled Unverified.
app.post('/api/analyze-text', (req, res) => {
  const text = String(req.body?.ingredients_text || '').trim();
  if (text.length < 3) return res.status(400).json({ error: 'Please enter the ingredient list.' });
  if (text.length > 5000) return res.status(400).json({ error: 'Ingredient list is too long.' });
  const product = {
    code: null, name: String(req.body?.name || '').slice(0, 120) || 'Product from your photo', brand: null,
    ingredients_text: text, ingredients: [], additives_tags: [],
    allergens: [], traces: [], allergen_statement: String(req.body?.allergen_statement || '').slice(0, 500) || null,
    nutrition: {}, nova_group: null, origins: [], categories_tags: [],
  };
  res.json(buildReport(product, { ocr: true }));
});

app.post('/api/ocr', rateLimit(10, 10 * 60e3), wrap(async (req, res) => {
  const { image } = req.body || {};
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(image || ''));
  if (!m) return res.status(400).json({ error: 'Please upload a JPEG, PNG or WebP photo.' });
  res.json(await readLabel(m[2], m[1]));
}));

// ---------------- Ingredients ----------------
app.get('/api/ingredients', (_req, res) => {
  const { byIng } = loadKb();
  res.json([...byIng.values()].map(i => ({ id: i.id, name: i.name, e_number: i.e_number, category: i.category, ...summarizeIngredient(i) })).sort((a, b) => a.name.localeCompare(b.name)));
});
app.get('/api/ingredients/:id', (req, res) => {
  const d = ingredientDetail(req.params.id);
  if (!d) return res.status(404).json({ error: 'No record for this ingredient in the TRUTHSCAN evidence database yet.' });
  res.json({ ...d, ai_available: aiConfigured() });
});
app.post('/api/ingredients/:id/summary', rateLimit(30, 10 * 60e3), wrap(async (req, res) => {
  const d = ingredientDetail(req.params.id);
  if (!d) return res.status(404).json({ error: 'Unknown ingredient' });
  res.json(await ingredientSummary(d));
}));

// ---------------- Error reports / manufacturer corrections ----------------
app.post('/api/error-reports', rateLimit(10, 60 * 60e3), (req, res) => {
  const { product_code, ingredient_id, kind, message, contact } = req.body || {};
  if (!['error', 'manufacturer_correction'].includes(kind)) return res.status(400).json({ error: 'Invalid report type.' });
  const msg = String(message || '').trim();
  if (msg.length < 5 || msg.length > 4000) return res.status(400).json({ error: 'Please describe the issue (5–4000 characters).' });
  db.prepare('INSERT INTO error_reports (product_code, ingredient_id, kind, message, contact, user_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(product_code ? String(product_code).slice(0, 20) : null, ingredient_id ? String(ingredient_id).slice(0, 80) : null, kind, msg, contact ? String(contact).slice(0, 200) : null, req.user?.id ?? null);
  res.json({ ok: true });
});

// ---------------- Auth ----------------
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;
app.post('/api/auth/register', rateLimit(10, 15 * 60e3), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!emailOk(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'An account with this email already exists.' });
  const r = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, hashPassword(password));
  createSession(res, Number(r.lastInsertRowid));
  res.json({ user: { email } });
});
app.post('/api/auth/login', rateLimit(10, 15 * 60e3), (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!u || !verifyPassword(String(req.body?.password || ''), u.password_hash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
  createSession(res, u.id);
  res.json({ user: { email: u.email } });
});
app.post('/api/auth/logout', (req, res) => { destroySession(req, res); res.json({ ok: true }); });
app.get('/api/auth/me', (req, res) => res.json({ user: req.user ? { email: req.user.email, created_at: req.user.created_at } : null }));
app.delete('/api/account', requireUser, (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  destroySession(req, res);
  res.json({ ok: true });
});

// ---------------- History & saved ----------------
app.get('/api/history', requireUser, (req, res) => {
  res.json(db.prepare(`SELECT code, name, method, MAX(scanned_at) AS scanned_at, COUNT(*) AS times FROM scans WHERE user_id = ? GROUP BY code ORDER BY MAX(scanned_at) DESC LIMIT 100`).all(req.user.id));
});
app.delete('/api/history', requireUser, (req, res) => { db.prepare('DELETE FROM scans WHERE user_id = ?').run(req.user.id); res.json({ ok: true }); });
app.post('/api/history/import', requireUser, (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 100) : [];
  const ins = db.prepare('INSERT INTO scans (user_id, code, name, method, scanned_at) VALUES (?, ?, ?, ?, ?)');
  for (const it of items) if (isValidBarcode(String(it.code))) ins.run(req.user.id, String(it.code), String(it.name || '').slice(0, 200) || null, 'manual', String(it.at || new Date().toISOString()).slice(0, 30));
  res.json({ ok: true });
});
app.get('/api/saved', requireUser, (req, res) => res.json(db.prepare('SELECT code, name, saved_at FROM saved_products WHERE user_id = ? ORDER BY saved_at DESC').all(req.user.id)));
app.post('/api/saved/:code', requireUser, (req, res) => {
  if (!isValidBarcode(req.params.code)) return res.status(400).json({ error: 'Invalid barcode' });
  db.prepare('INSERT OR IGNORE INTO saved_products (user_id, code, name) VALUES (?, ?, ?)').run(req.user.id, req.params.code, String(req.body?.name || '').slice(0, 200) || null);
  res.json({ ok: true });
});
app.delete('/api/saved/:code', requireUser, (req, res) => { db.prepare('DELETE FROM saved_products WHERE user_id = ? AND code = ?').run(req.user.id, req.params.code); res.json({ ok: true }); });

app.get('/api/status', (_req, res) => res.json({ ai: aiConfigured(), openfda_key: !!process.env.OPENFDA_API_KEY }));

// ---------------- Static ----------------
app.use('/vendor/html5-qrcode.min.js', (_req, res) => res.sendFile(path.resolve('node_modules/html5-qrcode/html5-qrcode.min.js')));
app.use(express.static(path.resolve('public'), { extensions: ['html'] }));
app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.resolve('public/index.html')));

app.use((err, _req, res, _next) => {
  if (err instanceof AiError) return res.status(503).json({ error: err.message });
  if (err instanceof Anthropic.APIError) { console.error('AI error', err.status, err.message); return res.status(503).json({ error: 'The AI service is unavailable right now. Stored evidence is shown below.' }); }
  console.error(err);
  const upstream = /Open Food Facts|openFDA|fetch failed|timeout|aborted/i.test(err.message || '');
  res.status(upstream ? 502 : 500).json({ error: upstream ? 'A public data source could not be reached. Please try again.' : 'Something went wrong.' });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`TRUTHSCAN running on http://localhost:${PORT}`));
