# TRUTHSCAN

**Know What's In It. Know What the Evidence Says.**

A mobile-first food transparency web app. You scan a food barcode and it shows what's in the product, what the cited evidence says about each ingredient, and any U.S. FDA recalls. Every fact is labelled with its source and how strong the evidence is.

> TRUTHSCAN is for education and information. It does not diagnose, treat, or replace advice from a doctor or pharmacist.

## Run it

Requires **Node.js 22.5 or newer** (uses the built-in `node:sqlite`).

```bash
npm install
cp .env.example .env      # then fill in the keys you have
npm start                 # http://localhost:3000
```

Node does not read `.env` by itself. Either export the variables, or run `node --env-file=.env --disable-warning=ExperimentalWarning server/index.js`.

The phone camera only works on **HTTPS** (or `localhost`). Deploy behind HTTPS to scan on a real phone.

## What works now (Food)

| Feature | Where |
|---|---|
| Camera barcode scanning (html5-qrcode / ZXing), manual barcode entry, search by name | `public/js/views/scan.js` |
| Product lookup via Open Food Facts (name, brand, image, ingredients, E-numbers, allergens, nutrition, NOVA, countries, origin) | `server/services/off.js` |
| Ingredient detail: what it is, why it's used, IARC/EFSA/FDA/EU classifications, research, evidence-strength label, hazard vs. risk notes | `server/seed/evidence-data.js`, `public/js/views/ingredient.js` |
| AI plain-language summaries written **only** from stored, cited evidence; any claim without a valid citation is removed | `server/services/ai.js` |
| Recall check via openFDA (barcode match vs. "possible match" by name) | `server/services/fda.js` |
| Evidence & Safety Score and Transparency Score, each with "How this was calculated" | `server/services/analysis.js` |
| Source tag on every fact (From packaging / Public database / Scientific research / Product-specific lab test / Unverified / Not available) | throughout |
| Contaminant section (heavy metals, pesticides, microplastics, microbial): "No product-specific lab testing found" unless a verified lab result exists; category-level research shown separately | `analysis.js` |
| Label photo fallback: AI reads the text, the user checks it, then it is analysed as **Unverified** | `public/js/views/photo.js` |
| Email accounts, scan history (stored on the device for guests), saved products, 2–3 product comparison, account deletion | `server/services/auth.js`, views |
| PDF report download | `server/services/pdf.js` |
| "Report an error / Manufacturer correction" on every product and ingredient page | `error_reports` table |

These sections show a "Coming soon" screen: Scan Medication, Research & Discover, Lab Results, Safety Alerts.

## Scoring rules

**Evidence & Safety Score** starts at 100:
- −25 for each ingredient with a serious warning (red), −8 for each one flagged caution or limited evidence (yellow). Ingredient deductions are capped at −60.
- −5 if the product is NOVA 4 (observational evidence, labelled Limited).
- −4 for each nutrient above the UK "high" per-100 g threshold.
- Recalls count **only when the barcode itself appears in the recall record**. Active Class I/II/III recalls cost 40/20/5 points, terminated ones 5. Name-only "possible matches" are shown but not scored.
- −15 for each verified lab finding above its limit.
- With no ingredient list, the score is **"Cannot be calculated"**. Ingredients with no evidence record are shown grey ("No data"). They never raise the score, and if under half the ingredients are covered the score is marked **Partial**.

**Transparency Score** (out of 100): ingredient list 25, allergens 15, nutrition 15, ingredient origin 10, manufacturing place 5, name/brand/photo 10, independent lab testing 20. Missing information earns 0.

## Evidence database

`server/seed/evidence-data.js` is the single source of truth for ingredient evidence. It currently holds 27 ingredients/additive groups with 92 cited statements, 46 sources and 7 category-level research entries. It is loaded into SQLite on startup (idempotent).

- Every EFSA opinion and journal article is cited by DOI, and each DOI and title was confirmed against Crossref on 2026-12-04.
- Links to official web pages (IARC list, EUR-Lex, FDA, WHO, eCFR, gov.uk) could not be checked automatically from the build environment. They are stored with `link_verified = 0` and show "(link not yet verified by an editor)" in the app. **An editor should click through these and set `verified: true`.**
- Before publishing, have a qualified person review every statement.

To add an ingredient, add an entry with cited `evidence` rows and restart the server (or run `npm run seed`).

## Lab results

Product-specific contaminant findings can only enter through the database, never through AI:

```bash
npm run add-lab-result -- result.json                         # stored as unverified (hidden)
npm run add-lab-result -- result.json --verify "Reviewer Name" # shown in the app
```

See the header of `server/scripts/add-lab-result.js` for the JSON format: product, lot, lab, accreditation, method, detection limits, findings, test date and report file.

## Database tables

`users`, `sessions`, `products` (raw Open Food Facts JSON kept for audit), `ingredients`, `ingredient_evidence` (source_name, source_url, evidence_level, date_checked), `sources`, `category_research`, `scans`, `saved_products`, `recalls`, `recall_checks`, `lab_results`, `ai_summaries` (cached, keyed by a hash of the evidence), `error_reports`.

SQLite is used to keep setup simple. The schema is plain SQL and ports directly to PostgreSQL when you outgrow one server.

## Running behind a proxy

Node's built-in `fetch` ignores `HTTPS_PROXY` unless you start it with `NODE_USE_ENV_PROXY=1` (Node ≥ 22.21).
