import { icon, esc, loading, disclaimerFooter, toast } from '../ui.js';
import { api } from '../api.js';
import { renderReport, bindReport } from './product.js';

const KEY = 'ts_photo_report';

// Downscale photos before upload (keeps requests small and fast).
function resizeImage(file, max = 1600) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read this image.'));
    img.src = URL.createObjectURL(file);
  });
}

export async function photoView({ el, query }) {
  const code = query.get('code');
  el.innerHTML = `
    <a href="javascript:history.back()" class="small row" style="gap:4px;margin-bottom:10px">${icon('back', 18)} Back</a>
    <h1>Read an ingredient label</h1>
    <p class="muted">Take a clear, close photo of the ingredient list. We'll read the text, then <strong>you</strong> check it before anything is analysed.</p>
    ${code ? `<div class="callout" style="margin-bottom:14px">For barcode <span class="mono">${esc(code)}</span>. Results from a photo are labelled <strong>Unverified</strong>.</div>` : ''}

    <div class="card" id="step1">
      <h3>1. Photo of the label</h3>
      <img id="preview" class="photo-preview" alt="" hidden>
      <label class="btn primary block" for="photoInput" style="cursor:pointer">${icon('camera')} Take or choose photo</label>
      <input type="file" id="photoInput" accept="image/*" capture="environment" class="sr-only">
      <p class="xs faint" style="margin:10px 0 0">Tips: fill the frame with the ingredient list, avoid glare, hold steady. The photo is sent to our server for text reading and is not stored.</p>
      <div id="ocrStatus" style="margin-top:10px"></div>
    </div>

    <div class="card" id="step2">
      <h3>2. Check the ingredient list</h3>
      <p class="small muted">Correct anything that was misread. You can also type or paste the list yourself.</p>
      <div class="field"><label for="pName">Product name (optional)</label><input id="pName" class="input" maxlength="120"></div>
      <div class="field"><label for="ingText">Ingredients</label><textarea id="ingText" class="input" placeholder="Ingredients: water, sugar, citric acid, …"></textarea></div>
      <div class="field"><label for="allergenText">Allergen statement (optional)</label><input id="allergenText" class="input" maxlength="500" placeholder="e.g. Contains: milk. May contain: nuts"></div>
      <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="confirmChk"> I have checked this text against the package.</label>
      <button class="btn primary block" id="analyzeBtn" disabled>${icon('check')} Confirm &amp; analyse</button>
    </div>
    ${disclaimerFooter()}`;

  const input = el.querySelector('#photoInput');
  const status = el.querySelector('#ocrStatus');
  const preview = el.querySelector('#preview');
  const text = el.querySelector('#ingText');
  const chk = el.querySelector('#confirmChk');
  const btn = el.querySelector('#analyzeBtn');
  const sync = () => { btn.disabled = !(chk.checked && text.value.trim().length >= 3); };
  chk.onchange = sync; text.oninput = sync;

  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    status.innerHTML = loading('Reading the label…');
    try {
      const dataUrl = await resizeImage(file);
      preview.src = dataUrl; preview.hidden = false;
      const r = await api('/api/ocr', { method: 'POST', body: { image: dataUrl } });
      if (r.legibility === 'none' || !r.ingredients_text) {
        status.innerHTML = `<div class="callout warn">No ingredient list could be read from this photo. ${esc(r.notes || '')} Try another photo, or type the list below.</div>`;
        return;
      }
      text.value = r.ingredients_text;
      if (r.product_name && !el.querySelector('#pName').value) el.querySelector('#pName').value = r.product_name;
      if (r.allergen_statement) el.querySelector('#allergenText').value = r.allergen_statement;
      chk.checked = false; sync();
      status.innerHTML = `<div class="callout ${r.legibility === 'clear' ? 'info' : 'warn'}"><strong>Text read — legibility: ${esc(r.legibility)}</strong>${esc(r.notes || '')} Please compare it with the package before continuing. <span class="chip src src-unverified">Unverified</span></div>`;
      el.querySelector('#step2').scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      status.innerHTML = `<div class="callout warn">${esc(e.message)} You can type the ingredient list below instead.</div>`;
    }
  };

  btn.onclick = async () => {
    btn.disabled = true;
    try {
      const report = await api('/api/analyze-text', { method: 'POST', body: { ingredients_text: text.value, name: el.querySelector('#pName').value, allergen_statement: el.querySelector('#allergenText').value } });
      sessionStorage.setItem(KEY, JSON.stringify(report));
      location.hash = '#/photo/result';
    } catch (e) { toast(e.message); sync(); }
  };
}

export async function photoResultView({ el }) {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) { location.hash = '#/photo'; return; }
  const report = JSON.parse(raw);
  el.innerHTML = `<a href="#/photo" class="small row" style="gap:4px;margin-bottom:10px">${icon('back', 18)} Edit ingredient list</a>` + renderReport(report, { mode: 'photo' });
  bindReport(el, report);
}
