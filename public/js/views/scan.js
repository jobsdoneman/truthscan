import { icon, esc, loading, disclaimerFooter } from '../ui.js';
import { api } from '../api.js';

export async function scanView({ el, query }) {
  el.innerHTML = `
    <h1>Scan Food</h1>
    <p class="muted">Point your camera at a barcode, type the number, or search by product name.</p>

    <div class="card">
      <div id="reader" aria-label="Camera barcode scanner"></div>
      <p class="scan-frame-hint" id="scanHint">Tap “Start camera” and hold the barcode inside the frame.</p>
      <div class="row wrap" style="justify-content:center">
        <button class="btn primary" id="startCam">${icon('camera')} Start camera</button>
        <button class="btn ghost" id="stopCam" hidden>Stop camera</button>
      </div>
    </div>

    <div class="card">
      <h3>${icon('barcode', 20)} Type a barcode</h3>
      <form id="codeForm" class="input-group">
        <input class="input mono" id="codeInput" inputmode="numeric" pattern="[0-9]{6,14}" placeholder="e.g. 3017624010701" aria-label="Barcode number" autocomplete="off">
        <button class="btn primary">Look up</button>
      </form>
    </div>

    <div class="card">
      <h3>${icon('search', 20)} Search by product name</h3>
      <form id="searchForm" class="input-group">
        <input class="input" id="searchInput" placeholder="e.g. peanut butter" aria-label="Product name" autocomplete="off">
        <button class="btn">Search</button>
      </form>
      <div id="searchResults" style="margin-top:10px"></div>
      <p class="xs faint" style="margin:8px 0 0">Results come from Open Food Facts, a free public database. <span class="chip src">Public database</span></p>
    </div>

    <a class="card flat row" href="#/photo" style="color:inherit;text-decoration:none">
      ${icon('camera', 28)}<div class="grow"><strong>Barcode not found?</strong><div class="small muted">Take a photo of the ingredient label instead.</div></div><span class="chev">${icon('chevron')}</span>
    </a>
    ${disclaimerFooter()}`;

  const codeInput = el.querySelector('#codeInput');
  el.querySelector('#codeForm').onsubmit = e => {
    e.preventDefault();
    const code = codeInput.value.replace(/\D/g, '');
    if (code.length < 6 || code.length > 14) { codeInput.setCustomValidity('Enter 6–14 digits'); codeInput.reportValidity(); return; }
    location.hash = `#/product/${code}?method=manual`;
  };
  codeInput.oninput = () => codeInput.setCustomValidity('');

  const results = el.querySelector('#searchResults');
  el.querySelector('#searchForm').onsubmit = async e => {
    e.preventDefault();
    const q = el.querySelector('#searchInput').value.trim();
    if (q.length < 2) return;
    results.innerHTML = loading('Searching Open Food Facts…');
    try {
      const { results: list } = await api(`/api/products/search?q=${encodeURIComponent(q)}`);
      results.innerHTML = list.length
        ? `<ul class="list">${list.map(p => `<li><a class="list-item" href="#/product/${esc(p.code)}?method=search">
            ${p.image ? `<img src="${esc(p.image)}" alt="" style="width:44px;height:44px;object-fit:contain;background:#fff;border-radius:8px">` : `<span class="p-img placeholder" style="width:44px;height:44px">${icon('barcode', 18)}</span>`}
            <div class="grow"><div class="title">${esc(p.name)}</div><div class="xs faint">${esc([p.brand, p.quantity].filter(Boolean).join(' · '))} · <span class="mono">${esc(p.code)}</span></div></div><span class="chev">${icon('chevron', 18)}</span></a></li>`).join('')}</ul>`
        : `<p class="muted small">No products found. Try different words, or <a href="#/photo">photograph the label</a>.</p>`;
    } catch (err) {
      results.innerHTML = `<div class="callout warn">${esc(err.message)}</div>`;
    }
  };
  if (query.get('focus') === 'search') el.querySelector('#searchInput').focus();

  // ---- camera scanner (html5-qrcode / ZXing)
  let scanner = null;
  const hint = el.querySelector('#scanHint');
  const startBtn = el.querySelector('#startCam');
  const stopBtn = el.querySelector('#stopCam');

  async function stop() {
    if (scanner) { try { if (scanner.isScanning) await scanner.stop(); scanner.clear(); } catch { /* ignore */ } scanner = null; }
    startBtn.hidden = false; stopBtn.hidden = true;
  }

  startBtn.onclick = async () => {
    if (!window.Html5Qrcode) { hint.textContent = 'Scanner is still loading — please try again in a moment.'; return; }
    if (!window.isSecureContext) { hint.textContent = 'The camera only works on a secure (https) connection. You can type the barcode below.'; return; }
    const F = window.Html5QrcodeSupportedFormats;
    scanner = new window.Html5Qrcode('reader', {
      formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128],
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false,
    });
    startBtn.hidden = true; stopBtn.hidden = false;
    hint.textContent = 'Looking for a barcode…';
    try {
      await scanner.start({ facingMode: 'environment' }, { fps: 12, qrbox: (w, h) => ({ width: Math.min(320, w * 0.85), height: Math.min(160, h * 0.5) }) },
        async decoded => {
          const code = decoded.replace(/\D/g, '');
          if (code.length < 6) return;
          navigator.vibrate?.(60);
          await stop();
          location.hash = `#/product/${code}?method=camera`;
        }, () => {});
    } catch (err) {
      await stop();
      hint.textContent = /Permission|NotAllowed/i.test(String(err)) ? 'Camera permission was denied. You can allow it in your browser settings, or type the barcode below.' : 'Could not start the camera on this device. You can type the barcode below.';
    }
  };
  stopBtn.onclick = stop;
  return stop; // cleanup when leaving the page
}
