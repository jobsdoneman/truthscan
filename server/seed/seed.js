// Idempotent seeding of sources, ingredients, evidence and category research.
// Re-running replaces seeded ingredient evidence with the current file contents.
import { db } from '../db.js';
import { sources, ingredients, categoryResearch, CHECKED } from './evidence-data.js';

export function seed() {
  const upSource = db.prepare(`INSERT INTO sources (id, name, publisher, url, doi, type, published, link_verified, verified_note, date_checked)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, publisher=excluded.publisher, url=excluded.url, doi=excluded.doi,
      type=excluded.type, published=excluded.published, link_verified=excluded.link_verified, verified_note=excluded.verified_note, date_checked=excluded.date_checked`);
  const upIng = db.prepare(`INSERT INTO ingredients (id, name, e_number, aliases, category, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, e_number=excluded.e_number, aliases=excluded.aliases, category=excluded.category, updated_at=excluded.updated_at`);
  const delEv = db.prepare('DELETE FROM ingredient_evidence WHERE ingredient_id = ?');
  const insEv = db.prepare(`INSERT INTO ingredient_evidence (ingredient_id, kind, agency, classification, statement, hazard_vs_risk, concern, evidence_level, source_id, source_name, source_url, date_checked)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  const byId = new Map();
  db.exec('BEGIN');
  try {
    for (const s of sources) {
      const url = s.doi ? `https://doi.org/${s.doi}` : s.url;
      const note = s.verified
        ? (s.doi ? 'DOI and title confirmed against Crossref' : 'Link checked')
        : 'Official page; link not yet verified by an editor';
      upSource.run(s.id, s.name, s.publisher ?? null, url, s.doi ?? null, s.type, s.published ?? null, s.verified ? 1 : 0, note, CHECKED);
      byId.set(s.id, { ...s, url });
    }
    for (const ing of ingredients) {
      const aliases = [...new Set([ing.name.toLowerCase(), ...(ing.e ? [ing.e.toLowerCase()] : []), ...ing.aliases.map(a => a.toLowerCase())])];
      upIng.run(ing.id, ing.name, ing.e, JSON.stringify(aliases), ing.category);
      delEv.run(ing.id);
      for (const e of ing.evidence) {
        const src = byId.get(e.source);
        if (!src) throw new Error(`Unknown source ${e.source} for ${ing.id}`);
        insEv.run(ing.id, e.kind, e.agency ?? null, e.classification ?? null, e.statement, e.hazard ?? null, e.concern, e.level, src.id, src.name, src.url, CHECKED);
      }
    }
    db.exec('DELETE FROM category_research');
    const insCat = db.prepare('INSERT INTO category_research (contaminant, category_match, title, statement, evidence_level, source_id, date_checked) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const c of categoryResearch) {
      if (!byId.get(c.source)) throw new Error(`Unknown source ${c.source}`);
      insCat.run(c.contaminant, JSON.stringify(c.match), c.title, c.statement, c.level, c.source, CHECKED);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seed();
  console.log('Seeded', sources.length, 'sources and', ingredients.length, 'ingredients.');
}
