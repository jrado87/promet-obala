// Promet na Obali – javna različica: uradni dogodki promet.si, kamere, Waze karta, push obvestila.
const API = (window.PROMET_API || '').replace(/\/$/, '');
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = t => { if (!t) return '–'; const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'pravkar' : m < 60 ? `pred ${m} min` : m < 1440 ? `pred ${Math.round(m / 60)} h` : new Date(t).toLocaleDateString('sl-SI'); };
const when = t => new Date(t).toLocaleString('sl-SI', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const post = (path, body) => fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const LV = ['var(--l0)', 'var(--l1)', 'var(--l2)', 'var(--l3)'];
const CATS = { nesreca: ['Nesreča', 'var(--l3)'], zapora: ['Zapora', 'var(--l3)'], zastoj: ['Zastoj', 'var(--l2)'], dela: ['Dela', 'var(--l1)'], veter: ['Veter', 'var(--l1)'], drugo: ['Drugo', 'var(--na)'] };
let S = null, cat = 'vse';

async function load() {
  $('refresh').classList.add('spin');
  try {
    const r = await fetch(API + '/api/state', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    S = await r.json();
    render();
  } catch (e) {
    $('warn').classList.add('on');
    $('warnTxt').textContent = `Strežnik ne odgovarja (${e.message}). ${S ? 'Prikazani so zadnji znani podatki.' : ''}`;
    if (!S) { $('status').textContent = 'NI PODATKOV'; renderCams(); }
  } finally { $('refresh').classList.remove('spin'); }
}

function render() {
  const w = S.warnings || [];
  $('warn').classList.toggle('on', w.length > 0); $('warnTxt').textContent = w.join(' ');
  $('age').textContent = S.at ? ago(S.at) : 'Osveži';
  const r = S.route;
  $('band').dataset.l = r?.level ?? '';
  $('status').textContent = r?.status || 'NI PODATKOV';
  $('sub').textContent = r?.text || '';
  $('tiles').innerHTML = (S.segments || []).filter(s => s.main).map(s => `<div class="tile" style="border-left-color:${s.n ? LV[s.level] : 'var(--na)'}">
    <b>${esc(s.short)}</b><div class="lv">${esc(s.onlyLong ? 'dolgotrajna dela' : s.levelTxt)}</div>${s.top ? `<small>${esc(s.top.text)}</small>` : '<small>promet.si</small>'}</div>`).join('');
  renderCams(); renderEvents(); renderCounters();
}

// ---------- Meritve števcev NAP (preizkus) ----------
// Zasedenost (stevci_occ) je v promilih: 2 = 0,2 % (potrjeno s povzetkom NAP)
// Kode stanja števcev, kot jih navaja promet.si
const STAT = { 0: ['ni podatka', 'var(--na)'], 1: ['normalen', 'var(--l0)'], 2: ['povečan', 'var(--l0)'], 3: ['zgoščen', 'var(--l1)'], 4: ['gost', 'var(--l2)'], 5: ['gost z zastoji', 'var(--l3)'], 6: ['ni prometa', 'var(--na)'] };
function renderCounters() {
  const c = S?.counters;
  $('meritve').hidden = !c?.sites?.length;
  $('napCredit').hidden = !c;
  if (!c?.sites?.length) return;
  $('merAge').textContent = `Prebrano ${ago(c.at)}.`;
  $('sites').innerHTML = c.sites.filter(s => s.known).map(s => `<div class="card site"><h3>${esc(s.name)} <span class="mut" style="font:500 14px Barlow">${esc(s.road || '')}</span></h3><table>${s.dirs.map(d => {
    const [t, col] = STAT[d.stat] || [d.statText || '–', 'var(--na)'];
    return `<tr><td>${esc(d.dir || 'smer ni navedena')}</td><td class="n">${d.speed != null ? d.speed + ' km/h' : '–'}</td><td class="n">${d.count != null ? d.count + ' voz/h' : '–'}</td><td class="n">${d.occ != null ? (d.occ / 10).toLocaleString('sl-SI', { maximumFractionDigits: 1 }) + ' %' : ''}</td><td><span class="dot" style="background:${col}"></span>${esc(d.statText || t)}</td></tr>`;
  }).join('')}</table></div>`).join('');
}

// ---------- Kamere ----------
const camUrl = c => `${c.img}?t=${Math.floor(Date.now() / 60000)}`;
const camHtml = c => {
  // Ali slika obstaja, pove brskalnik (onerror); strežnik pove samo, koliko je stara.
  const tag = c.stale ? `<span class="tag old">slika ${esc(ago(c.captured))}</span>` : c.captured ? `<span class="tag">${esc(ago(c.captured))}</span>` : '';
  return `<button class="cam" data-cam="${esc(c.id)}" aria-label="Kamera ${esc(c.title)}, povečaj"><img loading="lazy" src="${esc(camUrl(c))}" alt="" onerror="this.parentElement.classList.add('noimg')">${tag}<span class="cap"><b>${esc(c.title)}</b><br>${esc(c.sub)}</span></button>`;
};
function renderCams() {
  const cams = S?.cams || [];
  $('keycams').innerHTML = cams.filter(c => c.key).map(camHtml).join('') || '<p class="mut">Kamere se nalagajo …</p>';
  $('allcams').innerHTML = cams.filter(c => !c.key).map(camHtml).join('');
}
function openCam(id) {
  const c = (S?.cams || []).find(x => x.id === id); if (!c) return;
  $('camBig').src = camUrl(c); $('camBig').alt = `Kamera ${c.title}`; $('camCap').textContent = `${c.title} · ${c.sub}${c.captured ? ' · ' + ago(c.captured) : ''}`; $('camDlg').showModal();
}

// ---------- Dogodki ----------
function evHtml(e) {
  const [name, color] = CATS[e.cat] || CATS.drugo;
  const seg = (S.segments || []).find(s => s.id === e.seg)?.short || '';
  return `<article class="ev" style="border-left-color:${color}"><h3>${esc(name)} · ${esc(seg)}</h3><p>${esc(e.text)}</p><div class="meta">${esc(e.title)}${e.updated ? ' · posodobljeno ' + esc(ago(e.updated)) : ''}${e.until ? ' · do ' + esc(new Date(e.until).toLocaleDateString('sl-SI')) : ''}</div></article>`;
}
function renderEvents() {
  const evs = S?.events || [];
  const present = Object.keys(CATS).filter(k => evs.some(e => e.cat === k));
  $('cats').innerHTML = ['vse', ...present].map(k => `<button data-c="${k}" aria-pressed="${cat === k}">${k === 'vse' ? 'Vse' : CATS[k][0]} (${k === 'vse' ? evs.length : evs.filter(e => e.cat === k).length})</button>`).join('');
  const shown = evs.filter(e => cat === 'vse' || e.cat === cat);
  const now = shown.filter(e => !e.long), long = shown.filter(e => e.long);
  $('events').innerHTML = (now.length ? now.map(evHtml).join('') : `<p class="mut">Ni ${long.length ? 'novih ' : ''}uradnih dogodkov na Obali.${S?.at ? ' Preverjeno ' + ago(S.at) + '.' : ''}</p>`)
    + (long.length ? `<details class="long"><summary>Dolgotrajna dela (${long.length})</summary>${long.map(evHtml).join('')}</details>` : '');
}
async function loadHistory() {
  try {
    const { events } = await fetch(API + '/api/history?days=7').then(r => r.json());
    $('hist').innerHTML = events.length ? events.map(e => `<li><b>${esc(when(e.first_seen))}</b> · ${esc((CATS[e.cat] || CATS.drugo)[0])} · ${esc(e.text)} <span class="mut">(${esc(Math.max(5, Math.round((e.last_seen - e.first_seen) / 60000)))} min)</span></li>`).join('') : '<li class="mut">V zadnjih 7 dneh ni bilo objavljenih nesreč, zapor ali zastojev.</li>';
  } catch { $('hist').innerHTML = '<li class="mut">Zgodovina trenutno ni na voljo.</li>'; }
}

// ---------- Waze in promet.si karta ----------
function toggleWaze() {
  const box = $('waze'), on = box.hidden;
  box.hidden = !on; $('wazeBtn').setAttribute('aria-expanded', on); $('wazeBtn').textContent = on ? 'Skrij Waze karto' : 'Pokaži kolone v živo (Waze)';
  if (on && !box.firstChild) box.innerHTML = '<iframe title="Waze karta prometa med Izolo in Lucijo" src="https://embed.waze.com/iframe?zoom=13&lat=45.5215&lon=13.6450&ct=livemap&pin=0" loading="lazy" allowfullscreen></iframe><p class="mut" style="margin:6px 0 0">Karta Waze. Rdeče in oranžne črte so kolone, ki jih zaznajo vozniki z Waze.</p>';
}
$('navAlt').href = 'https://www.google.com/maps/dir/?api=1&origin=45.5425,13.7400&destination=45.5040,13.6030&waypoints=%C5%A0ared%7CMalija&travelmode=driving';
function loadEmbed() {
  const E = window.PROMET_SI_EMBED;
  if (!E || location.hostname !== E.domain) { $('embedBox').hidden = true; $('embedMsg').innerHTML = `Uradna karta promet.si deluje samo na domeni ${esc(E?.domain || '–')}. <a href="https://www.promet.si/sl" target="_blank" rel="noopener">Odpri promet.si</a>.`; return; }
  $('embedInner').innerHTML = `<div id="__rPrometSiReservedGlobalContainerDivId_${E.id}"></div>`;
  window.__rPrometSiReservedGlobalTaskObj = { v: 1, id: E.id, w: E.w, h: E.h, lng: 'sl_SI', eq: E.eq };
  const s = document.createElement('script'); s.src = 'https://www.promet.si/dc/public.map.code'; document.body.append(s);
  const fit = () => { const k = Math.min(1, $('embedBox').clientWidth / E.w); $('embedInner').style.transform = `scale(${k})`; $('embedBox').style.height = E.h * k + 'px'; };
  fit(); addEventListener('resize', fit);
  $('embedMsg').textContent = 'Uradna karta dogodkov promet.si.';
}

// ---------- Push obvestila ----------
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const TYPES = { tNesreca: 'nesreca', tZapora: 'zapora', tZastoj: 'zastoj', tDela: 'dela', tKonec: 'konec' };
let SEGS = [];
function fillPushForm(set) {
  const chosen = new Set(set?.segs || ['h5', 'obvoznica', 'jagodje', 'portoroz']);
  $('pushSegs').innerHTML = SEGS.map(s => `<label><input type="checkbox" value="${esc(s.id)}"${chosen.has(s.id) ? ' checked' : ''}> ${esc(s.name)}</label>`).join('');
  if (set) {
    for (const [id, k] of Object.entries(TYPES)) $(id).checked = !!set.types[k];
    $('quietOn').checked = !!set.quiet; if (set.quiet) { $('qFrom').value = set.quiet.from; $('qTo').value = set.quiet.to; }
  }
}
const readForm = () => ({
  segs: [...document.querySelectorAll('#pushSegs input:checked')].map(x => x.value),
  types: Object.fromEntries(Object.entries(TYPES).map(([id, k]) => [k, $(id).checked])),
  quiet: $('quietOn').checked ? { from: $('qFrom').value, to: $('qTo').value } : null,
});
function setPushUi(on) {
  $('pushSave').textContent = on ? 'Shrani nastavitve' : 'Vklopi obvestila';
  $('pushTest').hidden = !on; $('pushOff').hidden = !on;
  if (on) $('pushMsg').textContent = 'Obvestila so vklopljena na tej napravi.';
}
async function pushInit() {
  try { SEGS = (await fetch(API + '/api/push/key').then(r => r.json())).segments || []; } catch {}
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    $('pushMsg').textContent = isIOS && !standalone
      ? 'Na iPhonu najprej dodaj aplikacijo na začetni zaslon (Deli → Dodaj na začetni zaslon) in jo odpri z ikone. Potrebuješ iOS 16.4 ali novejši.'
      : 'Ta brskalnik ne podpira push obvestil.';
    $('pushSave').disabled = true; fillPushForm(null); return;
  }
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  const local = loadLocal();
  if (!sub) {
    fillPushForm(local); setPushUi(false);
    if (!local) return; // obvestila na tej napravi še niso bila vklopljena
    // Obvestila so bila vklopljena, telefon pa je naročnino izgubil
    if (Notification.permission === 'granted') {
      const r = await subscribeAndSave(reg, local).catch(e => ({ error: e.message }));
      if (r.ok) { setPushUi(true); $('pushMsg').textContent = 'Telefon je izgubil naročnino; obvestila so znova vklopljena samodejno.'; }
      else $('pushMsg').textContent = 'Telefon je izgubil naročnino in je ni bilo mogoče obnoviti. Tapni Vklopi obvestila.';
    } else if (Notification.permission === 'denied') {
      $('pushMsg').textContent = 'Obvestila so blokirana v nastavitvah telefona. Odpri Nastavitve → Aplikacije → Promet na Obali → Obvestila in jih dovoli, nato tapni Vklopi obvestila. Izklopi tudi »Upravljaj nerabljene aplikacije«.';
    } else {
      $('pushMsg').textContent = 'Telefon je odstranil dovoljenje za obvestila (npr. ker aplikacije nekaj časa ni odprl). Tapni Vklopi obvestila. V nastavitvah aplikacije izklopi »Upravljaj nerabljene aplikacije«.';
    }
    return;
  }
  // Naročnina na telefonu obstaja. Napaka omrežja ob odpiranju ne pomeni, da so obvestila izklopljena.
  const r = await post('/api/push/get', { endpoint: sub.endpoint }).catch(() => ({ offline: true }));
  if (r.settings) { saveLocal(r.settings); try { localStorage.setItem('pushEndpoint', sub.endpoint); } catch {} fillPushForm(r.settings); setPushUi(true); return; }
  fillPushForm(local); setPushUi(true);
  if (r.offline || r.error) { $('pushMsg').textContent = 'Obvestila so vklopljena. Strežnik trenutno ne odgovarja, zato nastavitev ni bilo mogoče preveriti.'; return; }
  // Strežnik naročnine ne pozna (npr. po menjavi naslova): tiho jo prijavi znova z zadnjimi nastavitvami.
  const again = await post('/api/push/subscribe', { sub: sub.toJSON(), settings: local || readForm(), old: lastEndpoint() }).catch(() => ({}));
  if (again.ok) saveLocal(again.settings); else { setPushUi(false); $('pushMsg').textContent = 'Obvestila je treba znova vklopiti.'; }
}
const saveLocal = set => { try { localStorage.setItem('pushSettings', JSON.stringify(set)); } catch {} };
const lastEndpoint = () => { try { return localStorage.getItem('pushEndpoint'); } catch { return null; } };
// Nova naročnina + prijava na strežnik; prejšnji naslov te naprave se pošlje, da ga strežnik pobriše.
async function subscribeAndSave(reg, settings) {
  let sub = await reg.pushManager.getSubscription();
  if (!sub) { const { key } = await fetch(API + '/api/push/key').then(r => r.json()); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }); }
  const r = await post('/api/push/subscribe', { sub: sub.toJSON(), settings, old: lastEndpoint() });
  if (!r.ok) throw new Error(r.error || 'strežnik ni sprejel naročnine');
  saveLocal(r.settings);
  try { localStorage.setItem('pushEndpoint', sub.endpoint); } catch {}
  return r;
}
const loadLocal = () => { try { return JSON.parse(localStorage.getItem('pushSettings')); } catch { return null; } };
async function pushSave(e) {
  e.preventDefault();
  try {
    if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') { $('pushMsg').textContent = 'Obvestila niso dovoljena. Dovoli jih v nastavitvah telefona ali brskalnika.'; return; }
    const reg = await navigator.serviceWorker.ready;
    const r = await subscribeAndSave(reg, readForm());
    fillPushForm(r.settings); setPushUi(true); $('pushMsg').textContent = 'Shranjeno. Obvestila so vklopljena na tej napravi.';
  } catch (err) { $('pushMsg').textContent = 'Vklop ni uspel: ' + err.message; }
}
async function pushCall(path) {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  const r = await post(path, { endpoint: sub.endpoint }).catch(() => ({}));
  if (path.endsWith('unsubscribe')) { await sub.unsubscribe(); try { localStorage.removeItem('pushSettings'); localStorage.removeItem('pushEndpoint'); } catch {} setPushUi(false); $('pushMsg').textContent = 'Obvestila so izklopljena.'; }
  else $('pushMsg').textContent = r.ok ? 'Testno obvestilo je poslano.' : 'Testno obvestilo ni bilo poslano.';
}

// ---------- Dogodki vmesnika ----------
$('refresh').addEventListener('click', () => { load(); loadHistory(); });
$('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; renderEvents(); });
$('wazeBtn').addEventListener('click', toggleWaze);
for (const id of ['keycams', 'allcams']) $(id).addEventListener('click', e => { const b = e.target.closest('[data-cam]'); if (b) openCam(b.dataset.cam); });
$('camClose').addEventListener('click', () => $('camDlg').close());
$('camDlg').addEventListener('click', e => { if (e.target === $('camDlg')) $('camDlg').close(); });
$('pushForm').addEventListener('submit', pushSave);
$('pushTest').addEventListener('click', () => pushCall('/api/push/test'));
$('pushOff').addEventListener('click', () => pushCall('/api/push/unsubscribe'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(); });
setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
loadEmbed();
await load();
loadHistory();
pushInit();
