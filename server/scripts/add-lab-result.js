// Add a product-specific lab result from a JSON file.
//   npm run add-lab-result -- path/to/result.json [--verify "Reviewer name"]
//
// Results are stored as UNVERIFIED unless --verify is given. Only verified results are shown
// in the app. Verify only after checking the original lab report (lab name, accreditation,
// lot number, method, detection limits) — the app will present it as a product-specific finding.
//
// Example JSON:
// {
//   "product_code": "0000000000000",
//   "batch_lot": "L2345",
//   "lab_name": "Example Analytical Lab",
//   "accreditation": "ISO/IEC 17025 (certificate no. ...)",
//   "test_method": "ICP-MS (EPA 6020B)",
//   "contaminant": "heavy_metals",
//   "detection_limits": {"lead": "0.005 mg/kg", "cadmium": "0.002 mg/kg"},
//   "findings": [
//     {"analyte": "Lead", "value": 0.012, "unit": "mg/kg", "limit": 0.1, "limit_source": "EU 2023/915", "detected": true},
//     {"analyte": "Cadmium", "value": null, "unit": "mg/kg", "detected": false}
//   ],
//   "test_date": "2026-10-01",
//   "report_file": "https://…/report.pdf"
// }
import fs from 'node:fs';
import { db } from '../db.js';

const [file, flag, reviewer] = process.argv.slice(2);
if (!file) { console.error('Usage: npm run add-lab-result -- result.json [--verify "Reviewer"]'); process.exit(1); }
const r = JSON.parse(fs.readFileSync(file, 'utf8'));

const required = ['product_code', 'lab_name', 'test_method', 'contaminant', 'findings', 'test_date'];
const missing = required.filter(k => r[k] == null || r[k] === '');
if (missing.length) { console.error('Missing fields:', missing.join(', ')); process.exit(1); }
if (!['heavy_metals', 'pesticides', 'microplastics', 'microbial'].includes(r.contaminant)) { console.error('contaminant must be heavy_metals | pesticides | microplastics | microbial'); process.exit(1); }
if (!Array.isArray(r.findings) || !r.findings.every(f => f.analyte)) { console.error('findings must be an array of {analyte, value, unit, limit?, detected}'); process.exit(1); }

const verify = flag === '--verify';
if (verify && !reviewer) { console.error('Give the reviewer name after --verify'); process.exit(1); }

const res = db.prepare(`INSERT INTO lab_results (product_code, batch_lot, lab_name, accreditation, test_method, contaminant, detection_limits, findings, test_date, report_file, verified, verified_by, verified_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
  String(r.product_code), r.batch_lot ?? null, r.lab_name, r.accreditation ?? null, r.test_method, r.contaminant,
  r.detection_limits == null ? null : JSON.stringify(r.detection_limits), JSON.stringify(r.findings), r.test_date, r.report_file ?? null,
  verify ? 1 : 0, verify ? reviewer : null, verify ? new Date().toISOString() : null);
console.log(`Stored lab result #${res.lastInsertRowid} (${verify ? 'VERIFIED' : 'unverified — not shown in app'}).`);
