// TRUTHSCAN database layer (SQLite via Node's built-in node:sqlite, Node >= 22.5).
// The schema is designed to grow: every fact links to a row in `sources` (audit trail).
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DATABASE_PATH || path.resolve('data/truthscan.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

-- Where every fact comes from. type: regulatory_opinion | research | regulation | classification_list | database
CREATE TABLE IF NOT EXISTS sources (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  publisher     TEXT,
  url           TEXT NOT NULL,
  doi           TEXT,
  type          TEXT NOT NULL,
  published     TEXT,
  link_verified INTEGER NOT NULL DEFAULT 0,  -- 1 = DOI/title confirmed against Crossref
  verified_note TEXT,
  date_checked  TEXT
);

-- Cached product records from public databases (raw JSON kept for audit).
CREATE TABLE IF NOT EXISTS products (
  code        TEXT PRIMARY KEY,
  name        TEXT,
  brand       TEXT,
  data_source TEXT NOT NULL,      -- e.g. 'openfoodfacts'
  raw_json    TEXT NOT NULL,
  fetched_at  TEXT NOT NULL
);

-- Our own ingredient knowledge base.
CREATE TABLE IF NOT EXISTS ingredients (
  id         TEXT PRIMARY KEY,     -- slug, e.g. 'e171-titanium-dioxide'
  name       TEXT NOT NULL,
  e_number   TEXT,                 -- 'E171'
  aliases    TEXT NOT NULL DEFAULT '[]',  -- JSON array of lowercase names / OFF ids
  category   TEXT,                 -- colour, preservative, sweetener...
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per cited statement. kind: identity | function | regulatory | research | intake
-- concern: none | caution | serious (drives green/yellow/red)
-- evidence_level: Established | Limited | Suspected | Unproven claim | No data
CREATE TABLE IF NOT EXISTS ingredient_evidence (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  ingredient_id  TEXT NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  kind           TEXT NOT NULL,
  agency         TEXT,              -- IARC, EFSA, FDA, WHO, EU...
  classification TEXT,              -- e.g. 'Group 2B'
  statement      TEXT NOT NULL,
  hazard_vs_risk TEXT,              -- context so hazards are not read as product risk
  concern        TEXT NOT NULL DEFAULT 'none',
  evidence_level TEXT NOT NULL,
  source_id      TEXT NOT NULL REFERENCES sources(id),
  source_name    TEXT NOT NULL,
  source_url     TEXT NOT NULL,
  date_checked   TEXT NOT NULL
);

-- Category-level research (NOT product-specific) for the contaminant section.
CREATE TABLE IF NOT EXISTS category_research (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  contaminant    TEXT NOT NULL,     -- heavy_metals | pesticides | microplastics | microbial
  category_match TEXT NOT NULL,     -- JSON array of Open Food Facts category tag fragments
  title          TEXT NOT NULL,
  statement      TEXT NOT NULL,
  evidence_level TEXT NOT NULL,
  source_id      TEXT NOT NULL REFERENCES sources(id),
  date_checked   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scans (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code       TEXT NOT NULL,
  name       TEXT,
  method     TEXT NOT NULL,          -- camera | manual | search
  scanned_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS saved_products (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code     TEXT NOT NULL,
  name     TEXT,
  saved_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, code)
);

-- Cached openFDA enforcement records matched to a product.
CREATE TABLE IF NOT EXISTS recalls (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  product_code   TEXT NOT NULL,
  recall_number  TEXT NOT NULL,
  match_type     TEXT NOT NULL,      -- barcode | name
  classification TEXT,
  status         TEXT,
  reason         TEXT,
  product_description TEXT,
  code_info      TEXT,
  recalling_firm TEXT,
  initiation_date TEXT,
  report_date    TEXT,
  source_id      TEXT NOT NULL DEFAULT 'openfda-enforcement',
  fetched_at     TEXT NOT NULL,
  UNIQUE(product_code, recall_number)
);
CREATE TABLE IF NOT EXISTS recall_checks (
  product_code TEXT PRIMARY KEY,
  checked_at   TEXT NOT NULL,
  query_note   TEXT
);

-- Verified, product-specific laboratory results. Only rows with verified = 1 are shown as findings.
CREATE TABLE IF NOT EXISTS lab_results (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  product_code     TEXT NOT NULL,
  batch_lot        TEXT,
  lab_name         TEXT NOT NULL,
  accreditation    TEXT,              -- e.g. ISO/IEC 17025 certificate no.
  test_method      TEXT NOT NULL,
  contaminant      TEXT NOT NULL,     -- heavy_metals | pesticides | microplastics | microbial
  detection_limits TEXT,              -- JSON or text
  findings         TEXT NOT NULL,     -- JSON array: [{analyte, value, unit, limit, limit_source, detected}]
  test_date        TEXT NOT NULL,
  report_file      TEXT,              -- URL or path to the lab report
  verified         INTEGER NOT NULL DEFAULT 0,
  verified_by      TEXT,
  verified_at      TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_summaries (
  ingredient_id TEXT NOT NULL,
  evidence_hash TEXT NOT NULL,
  model         TEXT NOT NULL,
  content_json  TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (ingredient_id, evidence_hash)
);

CREATE TABLE IF NOT EXISTS error_reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  product_code  TEXT,
  ingredient_id TEXT,
  kind          TEXT NOT NULL,        -- error | manufacturer_correction
  message       TEXT NOT NULL,
  contact       TEXT,
  user_id       INTEGER,
  status        TEXT NOT NULL DEFAULT 'new',
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_evidence_ing ON ingredient_evidence(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_scans_user ON scans(user_id, scanned_at);
CREATE INDEX IF NOT EXISTS idx_lab_code ON lab_results(product_code);
`);

export const nowIso = () => new Date().toISOString();
