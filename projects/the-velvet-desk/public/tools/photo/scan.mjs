// Shared code for The Velvet Desk photo tools.
// Flow: pick a photo -> free preview (figures blurred) -> $2 unlock via Stripe, or monthly plan members see it all.
import {WORKER_URL, SCAN_LINK, PLAN_LINK, SCAN_PRICE, PLAN_PRICE, PLAN_SCANS, LIVE} from './config.mjs';

const $ = id => document.getElementById(id);
const esc = x => String(x ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
export const KEYS = {pending: id => 'vd-photo-pending:' + id, result: id => 'vd-photo-result:' + id, lastPending: 'vd-photo-last-pending', member: 'vd-photo-member', lastTool: 'vd-photo-last-tool'};

export async function post(path, body) {
  let r;
  try {
    r = await fetch(WORKER_URL + path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
  } catch { throw Error('Could not reach the scanner. Check your connection and try again.'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.ok) throw Object.assign(Error(data.error || 'Something went wrong. Please try again.'), {status: r.status});
  return data;
}

export function memberPass() {
  const m = store.get(KEYS.member);
  if (m && m.token && m.expires > Date.now()) return m;
  return null;
}
// Before launch, a browser can be switched to test mode by opening any photo tool with #test-on (and back with #test-off).
export function testMode() {
  try {
    if (location.hash === '#test-on') { localStorage.setItem('vd-photo-test', '1'); history.replaceState(null, '', location.pathname); }
    if (location.hash === '#test-off') { localStorage.removeItem('vd-photo-test'); history.replaceState(null, '', location.pathname); }
    return localStorage.getItem('vd-photo-test') === '1';
  } catch { return false; }
}
export function saveMember(data) { store.set(KEYS.member, {token: data.token, expires: data.expires, left: data.left}); }

// Shrink the photo in the browser (long side 1568px, JPEG) so uploads are fast and small.
async function prepare(file) {
  if (!file || !/^image\//.test(file.type || 'image/')) throw Error('Choose a photo (JPG, PNG, WebP or HEIC).');
  if (file.size > 30 * 1024 * 1024) throw Error('That file is over 30 MB. Choose a smaller photo.');
  let source, w, h;
  try {
    source = await createImageBitmap(file, {imageOrientation: 'from-image'});
    w = source.width; h = source.height;
  } catch {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try { await img.decode(); } catch { throw Error("This photo format can't be opened here. Try a JPG or a screenshot of it."); }
    source = img; w = img.naturalWidth; h = img.naturalHeight;
  }
  const scale = Math.min(1, 1568 / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', 0.85));
  const url = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
  return {data: String(url).split(',')[1], preview: URL.createObjectURL(blob)};
}

const ebay = q => 'https://www.ebay.com/sch/i.html?_nkw=' + encodeURIComponent(q) + '&LH_Sold=1&LH_Complete=1';
const google = q => 'https://www.google.com/search?q=' + encodeURIComponent(q);
const shop = q => 'https://www.google.com/search?tbm=shop&q=' + encodeURIComponent(q);
const badge = c => '<span class="badge ' + esc(c) + '">' + esc(c) + ' confidence</span>';

export function renderFull(r, cfg) {
  if (r.ok === false) return '<p class="result-item">' + esc(r.item || 'Try another photo') + '</p><p class="tip">' + esc(r.summary) + '</p>';
  let html = '<p class="result-item">' + esc(r.item) + '</p>' + badge(r.confidence)
    + '<div class="value">' + esc(r.headline_value) + '</div><p>' + esc(r.headline_label) + '</p>'
    + (r.summary ? '<p>' + esc(r.summary) + '</p>' : '');
  for (const row of r.rows || []) {
    const link = cfg.rowLinks && row.search ? ' <a href="' + esc(shop(row.search)) + '" target="_blank" rel="noopener">Find similar ↗</a>' : '';
    html += '<div class="stat"><span>' + esc(row.label) + (row.note ? '<span class="row-note">' + esc(row.note) + '</span>' : '') + link + '</span><b>' + esc(row.value) + '</b></div>';
  }
  for (const s of r.sections || []) {
    if (!s.items?.length) continue;
    html += '<h3 class="result-h">' + esc(s.heading) + '</h3><ul class="result-list">' + s.items.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>';
  }
  if (cfg.searchLinks && r.search_query) html += '<div class="links"><a href="' + esc(ebay(r.search_query)) + '" target="_blank" rel="noopener">Check sold listings on eBay ↗</a><a href="' + esc(google(r.search_query)) + '" target="_blank" rel="noopener">Search the web ↗</a></div>';
  html += '<p class="fine">' + esc(r.caveat ? r.caveat + ' ' : '') + esc(cfg.disclaimer) + '</p>';
  return html;
}

function renderPreview(p, cfg) {
  if (p.ok === false) return renderFull(p, cfg);
  const fake = cfg.fakeValue || '$00 to $00';
  let html = '<p class="result-item">' + esc(p.item) + '</p>' + badge(p.confidence)
    + '<div class="value blur" aria-hidden="true">' + esc(fake) + '</div><p>' + esc(p.headline_label) + ' <span class="locked">(locked)</span></p>';
  (p.rows || []).forEach((row, i) => {
    html += '<div class="stat"><span' + (row.label ? '' : ' class="blur" aria-hidden="true"') + '>' + esc(row.label || (cfg.rowName || 'Item') + ' ' + (i + 1)) + '</span><b class="blur" aria-hidden="true">' + esc(cfg.fakeRow || '$00') + '</b></div>';
  });
  for (const s of p.sections || []) if (s.count) html += '<p class="locked">' + esc(s.heading) + ': ' + s.count + (s.count === 1 ? ' tip' : ' tips') + ' locked</p>';
  return html;
}

export function init(cfg) {
  const tool = document.body.dataset.photoTool, slug = document.body.dataset.slug;
  let photo = null, busy = false;
  const testing = !LIVE && testMode();
  const live = Boolean(WORKER_URL) && (LIVE || testing);
  const setError = msg => { $('error').textContent = msg || ''; if (msg) $('error').scrollIntoView({block: 'nearest'}); };
  const setStage = (text, sample) => { $('stage').textContent = text; $('stage').className = sample ? 'sample' : ''; };
  const actions = html => { $('actions').innerHTML = html || ''; };
  const example = JSON.parse($('example-data').textContent);

  function showExample() {
    setStage('Example result', true);
    $('result').innerHTML = '<p class="fine">' + esc(cfg.exampleNote) + '</p>' + renderFull(example, cfg);
    actions('');
    $('panel').scrollIntoView({block: 'start', behavior: 'smooth'});
  }

  function planBox() {
    if (!PLAN_LINK) return '';
    return '<div class="plan"><p><b>Scan often?</b> ' + esc(PLAN_SCANS) + ' scans a month on every photo tool for ' + esc(PLAN_PRICE) + '.</p>'
      + '<a class="cta" id="plan-buy" href="' + esc(PLAN_LINK) + '">Get the monthly plan</a>'
      + '<p class="fine">Already a member? Open your member link on this device. Lost it? Email support with your Stripe receipt.</p></div>';
  }

  function showPreview(data) {
    setStage('Free preview');
    $('result').innerHTML = renderPreview(data.preview, cfg);
    const unlock = SCAN_LINK
      ? '<button class="primary" id="unlock">Unlock full result · ' + esc(SCAN_PRICE) + '</button><p class="fine">One-time payment through Stripe. You come straight back to your result.</p>'
      : '<p class="soon"><b>Unlocking opens soon.</b>Payments for photo scans are being switched on.</p>';
    actions(unlock + planBox());
    if ($('unlock')) $('unlock').onclick = () => {
      const saved = store.set(KEYS.pending(data.id), {id: data.id, tool, slug, sealed: data.sealed, at: Date.now()});
      if (!saved) return setError('Your browser blocked saving this scan, so it could not be unlocked after payment. Turn off private browsing and try again.');
      store.set(KEYS.lastPending, data.id);
      store.set(KEYS.lastTool, slug);
      location.href = SCAN_LINK + (SCAN_LINK.includes('?') ? '&' : '?') + 'client_reference_id=' + encodeURIComponent(data.id);
    };
    wireMember();
  }

  function wireMember() {
    if ($('plan-buy')) $('plan-buy').onclick = () => store.set(KEYS.lastTool, slug);
  }

  function showFull(result, left) {
    setStage('Your result');
    $('result').innerHTML = renderFull(result, cfg);
    actions(left != null ? '<p class="quota">' + esc(left) + ' member scans left this month.</p>' : '');
  }

  async function scan() {
    if (!photo || busy) return;
    busy = true; setError('');
    $('go').disabled = true; $('go').textContent = 'Scanning…';
    setStage('Working');
    $('result').innerHTML = '<p class="tip">' + esc(cfg.working) + '</p>';
    actions('');
    let pass = memberPass();
    try {
      let data;
      try {
        data = await post('/scan', {tool, image: photo.data, media_type: 'image/jpeg', ...(pass ? {token: pass.token} : {})});
      } catch (err) {
        if (pass && (err.status === 401 || err.status === 402)) { // pass expired or plan used up: fall back to a paid preview
          if (err.status === 401) store.del(KEYS.member);
          setError(err.message);
          data = await post('/scan', {tool, image: photo.data, media_type: 'image/jpeg'});
        } else throw err;
      }
      if (data.full) {
        if (data.left != null) store.set(KEYS.member, {...pass, left: data.left});
        showFull(data.result, data.left);
      } else showPreview(data);
    } catch (err) {
      setStage('Result');
      $('result').innerHTML = '<p class="tip">' + esc(cfg.empty) + '</p>';
      setError(err.message);
    } finally {
      busy = false; $('go').disabled = !photo; $('go').textContent = 'Scan again';
    }
  }

  $('example').onclick = showExample;
  $('reset').onclick = () => {
    photo = null; $('pick').value = ''; $('shot').hidden = true; $('drop-text').hidden = false; $('reset').hidden = true;
    $('go').disabled = true; $('go').textContent = 'Scan photo'; setStage('Result'); $('result').innerHTML = '<p class="tip">' + esc(cfg.empty) + '</p>'; actions(''); setError('');
  };

  if (testing && live) {
    $('soon').hidden = false;
    $('soon').innerHTML = '<b>Test mode.</b>Only this browser can scan until launch. Open the page with #test-off to leave test mode.';
  }
  if (!live) {
    $('soon').hidden = false;
    $('pick').disabled = true;
    $('drop').classList.add('off');
    $('go').textContent = 'Launching soon';
    $('go').disabled = true;
  } else {
    const drop = $('drop');
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
    drop.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) choose(e.dataTransfer.files[0]); });
    $('pick').onchange = () => choose($('pick').files[0]);
    $('go').onclick = scan;
  }
  async function choose(file) {
    setError('');
    try {
      photo = await prepare(file);
      $('shot').src = photo.preview; $('shot').hidden = false; $('drop-text').hidden = true; $('reset').hidden = false;
      $('go').disabled = false; $('go').textContent = 'Scan photo';
      if (matchMedia('(max-width:820px)').matches) $('go').scrollIntoView({block: 'center'});
    } catch (err) { photo = null; setError(err.message); }
  }

  // Coming back from a paid unlock: /tools/<slug>/#result=<id>
  const m = location.hash.match(/^#result=([A-Za-z0-9]{8,40})$/);
  const saved = m && store.get(KEYS.result(m[1]));
  if (saved && saved.tool === tool) {
    showFull(saved.result);
    setStage('Your result · paid');
    $('panel').scrollIntoView({block: 'start'});
  } else {
    $('result').innerHTML = '<p class="tip">' + esc(cfg.empty) + '</p>';
    const pass = memberPass();
    if (live && pass && pass.left != null) actions('<p class="quota">Monthly plan: ' + esc(pass.left) + ' scans left.</p>');
  }
}
