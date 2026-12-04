// AI helpers (Anthropic Claude). AI may only explain/summarise stored, cited evidence,
// and transcribe label photos for the user to confirm. It never produces safety facts.
import Anthropic from '@anthropic-ai/sdk';
import crypto from 'node:crypto';
import { db } from '../db.js';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-opus-5-5';
let client = null;
export const aiConfigured = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const getClient = () => (client ??= new Anthropic());

async function callJson({ system, content, schema, maxTokens = 4000 }) {
  const response = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
    system,
    messages: [{ role: 'user', content }],
  });
  if (response.stop_reason === 'refusal') throw new AiError('The AI declined this request.');
  if (response.stop_reason === 'max_tokens') throw new AiError('The AI response was cut off.');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  try { return { data: JSON.parse(text), model: response.model }; }
  catch { throw new AiError('The AI returned an unreadable response.'); }
}

export class AiError extends Error {}

// ---------------- Ingredient summaries ----------------
const SUMMARY_SYSTEM = `You write plain-language summaries for TRUTHSCAN, a food transparency app.

Strict rules:
- Use ONLY the numbered evidence items provided. Do not add any fact, number, study, classification, regulation or test result that is not in them, even if you believe it is true.
- Every sentence in verified_facts and uncertainties must cite the evidence ids it relies on.
- Separate verified facts (what the sources state) from uncertainty (limits of evidence, data gaps, disagreements between agencies, animal-only or observational evidence).
- Explain hazard vs. risk: a classification such as an IARC group describes whether something CAN cause harm under some conditions, not how likely harm is at normal intake. Amount and exposure matter.
- Never say a product or ingredient "causes cancer" or is "toxic" because it was studied or classified. Never say anything was detected in a product.
- Neutral wording. Never say "hidden" or imply a company is hiding something.
- Write for a general audience at about a 9th-grade reading level. Short sentences.`;

const SUMMARY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'verified_facts', 'uncertainties', 'hazard_vs_risk'],
  properties: {
    summary: { type: 'string', description: '2-4 sentence overview using only the evidence' },
    verified_facts: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['text', 'evidence_ids'], properties: { text: { type: 'string' }, evidence_ids: { type: 'array', items: { type: 'integer' } } } } },
    uncertainties: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['text', 'evidence_ids'], properties: { text: { type: 'string' }, evidence_ids: { type: 'array', items: { type: 'integer' } } } } },
    hazard_vs_risk: { type: 'string', description: 'One or two sentences on hazard vs actual risk, grounded in the evidence' },
  },
};

export async function ingredientSummary(detail, { language = 'English' } = {}) {
  const items = detail.evidence.map(e => ({
    id: e.id, kind: e.kind, agency: e.agency, classification: e.classification, statement: e.statement,
    context: e.hazard_vs_risk, evidence_level: e.evidence_level, source: e.source.name,
  }));
  const hash = crypto.createHash('sha256').update(JSON.stringify({ items, language, v: 1 })).digest('hex').slice(0, 32);
  const cached = db.prepare('SELECT content_json, model, created_at FROM ai_summaries WHERE ingredient_id = ? AND evidence_hash = ?').get(detail.id, hash);
  if (cached) return { ...JSON.parse(cached.content_json), model: cached.model, created_at: cached.created_at, cached: true };
  if (!aiConfigured()) throw new AiError('AI summaries are not configured on this server (missing ANTHROPIC_API_KEY).');

  const { data, model } = await callJson({
    system: SUMMARY_SYSTEM,
    content: `Ingredient: ${detail.name}${detail.e_number ? ` (${detail.e_number})` : ''}\nWrite the summary in ${language}.\n\nEvidence items (JSON):\n${JSON.stringify(items, null, 2)}`,
    schema: SUMMARY_SCHEMA,
  });
  // Enforce the audit trail: drop any claim that cites no valid evidence id.
  const valid = new Set(items.map(i => i.id));
  const keep = arr => (arr || []).map(x => ({ ...x, evidence_ids: (x.evidence_ids || []).filter(id => valid.has(id)) })).filter(x => x.evidence_ids.length);
  const result = { summary: data.summary, verified_facts: keep(data.verified_facts), uncertainties: keep(data.uncertainties), hazard_vs_risk: data.hazard_vs_risk };
  db.prepare('INSERT OR REPLACE INTO ai_summaries (ingredient_id, evidence_hash, model, content_json) VALUES (?, ?, ?, ?)').run(detail.id, hash, model, JSON.stringify(result));
  return { ...result, model, created_at: new Date().toISOString(), cached: false };
}

// ---------------- Label photo transcription ----------------
const OCR_SYSTEM = `You transcribe food packaging photos for TRUTHSCAN. You are a transcriber, not an analyst.
- Copy the ingredient list exactly as printed, in its original language. Keep percentages, brackets and E-numbers.
- Do not guess words you cannot read: write [unreadable] in their place.
- Do not add, correct, translate or explain ingredients. Do not comment on safety.
- If there is no ingredient list visible, return an empty ingredients_text and legibility "none".`;

const OCR_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['ingredients_text', 'allergen_statement', 'product_name', 'legibility', 'notes'],
  properties: {
    ingredients_text: { type: 'string' },
    allergen_statement: { type: 'string', description: 'Exact allergen / "may contain" text if printed, else empty' },
    product_name: { type: 'string', description: 'Product name if clearly visible, else empty' },
    legibility: { type: 'string', enum: ['clear', 'partial', 'poor', 'none'] },
    notes: { type: 'string', description: 'Short note about anything unreadable or cut off' },
  },
};

export async function readLabel(base64, mediaType) {
  if (!aiConfigured()) throw new AiError('Label reading is not configured on this server (missing ANTHROPIC_API_KEY). You can type the ingredient list instead.');
  const { data, model } = await callJson({
    system: OCR_SYSTEM,
    content: [
      { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
      { type: 'text', text: 'Transcribe the ingredient list and allergen statement from this photo.' },
    ],
    schema: OCR_SCHEMA,
    maxTokens: 4000,
  });
  return { ...data, model };
}
