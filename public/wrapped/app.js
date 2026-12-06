/* Senderismo Wrapped 2026 · v2 · RickNómada
   Todo se calcula en el navegador. Los archivos del usuario (GPX, FIT, ZIP, Cronología) NO se suben.
   Al servidor solo van números sueltos (cuántas cumbres, metros) para el ranking. */
(function () {
'use strict';

// ===== Configuración =====
const ANIO = 2026;
const URL_PUBLICA = 'ricknomada.com/wrapped';
const EVEREST = 8849;
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const COMPANIA = [['solo', '🚶 Solo'], ['amigos', '👯 Amigos'], ['pareja', '❤️ Pareja'], ['familia', '👨‍👩‍👧 Familia'], ['perro', '🐕 Mi perro'], ['club', '🥾 Club']];
const RADIO_GPS = 90, RADIO_TIMELINE = 220; // metros a la cima para contarla

// ===== Utilidades =====
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmt = n => Math.round(n || 0).toLocaleString('es-MX');
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const guardarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } };
const leerLS = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
const espera = ms => new Promise(r => setTimeout(r, ms));
const ev = (l, d) => { try { window.rnEvento && window.rnEvento(l, d); } catch (_) { /* sin medición */ } };
const DISP = leerLS('rnw_disp') || (() => { const d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); guardarLS('rnw_disp', d); return d; })();
const params = new URLSearchParams(location.search);
const rad = d => d * Math.PI / 180;
function distM(a, b, c, d) { // metros entre (a,b) y (c,d)
  const x = rad(d - b) * Math.cos(rad((a + c) / 2)), y = rad(c - a);
  return Math.sqrt(x * x + y * y) * 6371000;
}

function ir(id) {
  $$('.pantalla').forEach(p => p.classList.toggle('activa', p.id === id));
  document.body.style.overflow = id === 'historias' ? 'hidden' : '';
  if (id !== 'historias') scrollTo(0, 0);
  if (id === 'elegir') pintarResultados();
}
$$('[data-ir]').forEach(d => d.addEventListener('click', () => ir(d.dataset.ir)));

// ===== Catálogo =====
const CAT = new Map();           // id -> cumbre
let CERROS = [], ESTADOS = [], ALTURAS = [], NL_TOTAL = 0, LISTA = [];
const GRID = new Map();          // celda 0.01° -> [cumbres]
const celda = (lat, lon) => Math.floor(lat * 100) + ':' + Math.floor(lon * 100);

function agregarAlIndice(c) {
  c._t = norm(c.nombre + ' ' + (c.cerro || '') + ' ' + (c.estado || ''));
  const k = celda(c.lat, c.lon);
  if (!GRID.has(k)) GRID.set(k, []);
  GRID.get(k).push(c);
}
function indexar() {
  GRID.clear();
  LISTA = [...CAT.values()];
  LISTA.forEach(agregarAlIndice);
}
function cercanas(lat, lon, radio) {
  const out = [], la = Math.floor(lat * 100), lo = Math.floor(lon * 100);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const g = GRID.get((la + i) + ':' + (lo + j)); if (!g) continue;
    for (const c of g) if (distM(lat, lon, c.lat, c.lon) <= radio) out.push(c);
  }
  return out;
}

let catalogoListo;
async function cargarCatalogo() {
  const [cur, mx, ap] = await Promise.all([
    fetch('/wrapped/cerros.json').then(r => r.json()),
    fetch('/wrapped/cumbres-mx.json').then(r => r.json()),
    fetch('/api/sugerencia').then(r => (r.ok ? r.json() : { cumbres: [] })).catch(() => ({ cumbres: [] })),
  ]);
  ESTADOS = mx.estados;
  for (const [id, n, e, lat, lon, alt, des] of mx.c)
    CAT.set(String(id), { id: String(id), nombre: n, estado: ESTADOS[e], lat, lon, altura: alt, des: des || 0, cerro: '', rutas: null, aprox: true });
  ALTURAS = mx.c.map(x => x[5]).sort((a, b) => a - b);
  NL_TOTAL = mx.c.filter(x => ESTADOS[x[2]] === 'Nuevo León').length;
  CERROS = cur.cerros;
  for (const c of CERROS) for (const k of c.cumbres) {
    const prev = CAT.get(k.id) || {};
    CAT.set(k.id, { ...prev, id: k.id, nombre: k.nombre, altura: k.altura, lat: k.lat, lon: k.lon, estado: c.estado || prev.estado || '',
      cerro: c.nombre, cerroId: c.id, rutas: k.rutas && k.rutas.length ? k.rutas : null, aprox: !!k.verificar, foto: c.foto, credito: c.credito,
      creditoUrl: c.creditoUrl, articulo: c.articulo, icono: !!c.icono, curada: true });
  }
  for (const s of ap.cumbres || []) {
    const id = 'sug-' + s.id;
    CAT.set(id, { id, nombre: s.nombre, altura: s.altura || 0, lat: s.lat, lon: s.lon, estado: s.estado_mx || '', cerro: s.cerro || '',
      rutas: s.base ? [{ nombre: 'Ruta más común', base: s.base }] : null, des: s.altura && s.base ? s.altura - s.base : 0, aprox: true });
  }
  for (const c of leerLS('rnw_propias') || []) CAT.set(c.id, c);
  const cache = leerLS('rnw_des') || {};
  for (const id in cache) if (CAT.has(id) && !CAT.get(id).des) CAT.get(id).des = cache[id];
  indexar();
}

// Desnivel de una subida = altura de la cumbre − altura donde empieza la ruta
function desnivelBase(c, ruta = 0) {
  if (!c) return 0;
  if (c.rutas && c.rutas[ruta]) return Math.max(0, c.altura - c.rutas[ruta].base);
  return c.des || 0;
}
async function elevaciones(pts) {
  const u = 'https://api.open-meteo.com/v1/elevation?latitude=' + pts.map(p => p[0].toFixed(5)).join(',') + '&longitude=' + pts.map(p => p[1].toFixed(5)).join(',');
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(u); if (r.ok) return (await r.json()).elevation; } catch (_) { /* reintenta */ }
    await espera(900 * (i + 1));
  }
  throw new Error('elevación');
}
function anillo(lat, lon, km = 3) {
  const pts = [[lat, lon]];
  for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4; pts.push([lat + km / 111 * Math.cos(ang), lon + km / (111 * Math.cos(rad(lat))) * Math.sin(ang)]); }
  return pts;
}
async function asegurarDesnivel(c) {
  if (!c || c.rutas || c.des) return;
  try {
    const e = await elevaciones(anillo(c.lat, c.lon));
    if (!c.altura) c.altura = Math.round(e[0]);
    c.des = Math.max(0, Math.round(c.altura - Math.min(...e.slice(1))));
  } catch (_) { c.des = Math.round((c.altura || 0) * 0.3); }
  const cache = leerLS('rnw_des') || {}; cache[c.id] = c.des; guardarLS('rnw_des', cache);
}

// ===== Fotos =====
const fotosUsuario = {}; // id -> objectURL (se queda en el cel)
const rutaFoto = f => (!f ? null : /^https?:/.test(f) ? f : '/wrapped/fotos/' + f);
const cacheCommons = leerLS('rnw_commons') || {};
// Busca una foto libre en Wikimedia Commons cuyo título traiga el nombre exacto de la cumbre
async function fotoCommons(c) {
  if (!c) return null;
  if (c.foto) return { src: rutaFoto(c.foto), credito: c.credito, url: c.creditoUrl };
  if (c.id in cacheCommons) return cacheCommons[c.id];
  let res = null;
  try {
    const n = norm(c.nombre), palabras = n.split(' ').length;
    const montana = /\b(cerro|pico|sierra|monte|pena|volcan|nevado|cumbre|picacho|copete|loma)\b/.test(n);
    if (palabras >= 2 && (montana || palabras >= 3)) {
      const api = 'https://commons.wikimedia.org/w/api.php?format=json&origin=*&';
      const s = await fetch(api + 'action=query&list=search&srnamespace=6&srlimit=8&srsearch=' + encodeURIComponent(`intitle:"${c.nombre}" filetype:bitmap`)).then(r => r.json());
      const t = (s.query?.search || []).map(x => x.title).find(x => /\.jpe?g$/i.test(x) && norm(x).includes(n));
      if (t) {
        const i = await fetch(api + 'action=query&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&titles=' + encodeURIComponent(t)).then(r => r.json());
        const ii = Object.values(i.query.pages)[0].imageinfo[0], m = ii.extmetadata || {};
        const autor = (m.Artist?.value || '').replace(/<[^>]+>/g, '').trim().slice(0, 50);
        res = { src: ii.thumburl || ii.url, credito: `${autor || 'Autor en Commons'} · ${m.LicenseShortName?.value || ''} · Wikimedia Commons`, url: ii.descriptionurl };
      }
    }
  } catch (_) { res = null; }
  cacheCommons[c.id] = res; guardarLS('rnw_commons', cacheCommons);
  return res;
}
function cargarImg(src) {
  return new Promise(ok => {
    if (!src) return ok(null);
    const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous';
    i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src;
  });
}

// ===== Tu año (estado) =====
let anio = leerLS('rnw_anio') || { items: {}, extra: null, alias: '' };
const guardarAnio = () => guardarLS('rnw_anio', anio);
function nuevoItem(id) { return { id, ruta: 0, veces: 1, meses: [], nubes: false, noche: false, con: [], desGps: null, km: 0, horas: 0, dias: 0, fuente: 'manual' }; }
function desnivelItem(it) {
  const c = CAT.get(it.id), base = desnivelBase(c, it.ruta);
  if (it.desGps != null) return it.desGps + Math.max(0, it.veces - (it.dias || 0)) * base;
  return it.veces * base;
}

// ===== Pantalla: elegir cumbres =====
let filtro = 'mty', cerca = null;
const chipCumbre = c => {
  const on = !!anio.items[c.id];
  const d = desnivelBase(c);
  return `<button class="cb ${on ? 'on' : ''}" data-id="${esc(c.id)}"><b>${esc(c.nombre)}</b><small>${c.altura ? fmt(c.altura) + ' m' : ''}${d ? ' · ' + (c.aprox ? '≈' : '') + fmt(d) + ' m desnivel' : ''}</small></button>`;
};
function pintarResultados() {
  if (!CERROS.length) return;
  const q = norm($('#buscar').value);
  const box = $('#resultados');
  let html = '';
  if (q.length >= 2) {
    const toks = q.split(' ');
    const hits = LISTA.filter(c => toks.every(t => c._t.includes(t)))
      .sort((a, b) => (!!b.curada - !!a.curada) || (b.altura - a.altura)).slice(0, 40);
    html = hits.length
      ? `<div class="cerro"><div class="cumbres" style="padding-top:.8rem">${hits.map(c => chipCumbre(c).replace('</small>', `${c.cerro ? ' · ' + esc(c.cerro) : ''}${c.estado ? ' · ' + esc(c.estado) : ''}</small>`)).join('')}</div></div>`
      : `<p class="ayuda">No la encontramos. Agrégala con el botón de abajo: la usas al momento.</p>`;
  } else if (filtro === 'mty') {
    html = CERROS.map(k => {
      const f = rutaFoto(k.foto);
      const cs = k.cumbres.map(x => CAT.get(x.id)).filter(Boolean);
      return `<div class="cerro"><div class="cerro-h">${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : '<span class="sinfoto"></span>'}
        <div><b>${esc(k.nombre)}</b><small>${esc(k.municipio || '')}${k.estado && k.estado !== 'Nuevo León' ? ', ' + esc(k.estado) : ''} · ${cs.length} cumbre${cs.length === 1 ? '' : 's'}</small></div></div>
        <div class="cumbres">${cs.map(chipCumbre).join('')}</div></div>`;
    }).join('');
  } else if (filtro === 'cerca') {
    if (!cerca) html = '<p class="ayuda">Buscando dónde estás… (tu ubicación no se guarda)</p>';
    else {
      const hits = LISTA.map(c => [c, distM(cerca[0], cerca[1], c.lat, c.lon)]).sort((a, b) => a[1] - b[1]).slice(0, 30);
      html = `<div class="cerro"><div class="cumbres" style="padding-top:.8rem">${hits.map(([c, d]) => chipCumbre(c).replace('</small>', ` · a ${fmt(d / 1000)} km</small>`)).join('')}</div></div>`;
    }
  } else if (filtro === 'altas') {
    const hits = [...LISTA].sort((a, b) => b.altura - a.altura).slice(0, 30);
    html = `<div class="cerro"><div class="cumbres" style="padding-top:.8rem">${hits.map(c => chipCumbre(c).replace('</small>', ` · ${esc(c.estado)}</small>`)).join('')}</div></div>`;
  }
  box.innerHTML = html;
  pintarAnio();
}
$('#resultados').addEventListener('click', e => {
  const b = e.target.closest('.cb'); if (!b) return;
  const id = b.dataset.id;
  if (anio.items[id]) delete anio.items[id];
  else { anio.items[id] = nuevoItem(id); asegurarDesnivel(CAT.get(id)).then(pintarAnio); }
  guardarAnio(); pintarResultados();
});
let tBuscar;
$('#buscar').addEventListener('input', () => { clearTimeout(tBuscar); tBuscar = setTimeout(pintarResultados, 150); });
$('#filtros').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  filtro = b.dataset.f; $('#buscar').value = '';
  $$('#filtros .chip').forEach(x => x.classList.toggle('on', x === b));
  if (filtro === 'cerca' && !cerca && navigator.geolocation)
    navigator.geolocation.getCurrentPosition(p => { cerca = [p.coords.latitude, p.coords.longitude]; pintarResultados(); },
      () => { $('#resultados').innerHTML = '<p class="ayuda">No pudimos ver tu ubicación. Usa el buscador.</p>'; }, { timeout: 10000 });
  pintarResultados();
});

function lineaItem(it) {
  const c = CAT.get(it.id); const p = [];
  p.push(it.veces === 1 ? '1 vez' : it.veces + ' veces');
  if (it.meses.length) p.push(it.meses.map(m => MESES[m].toLowerCase()).join(', '));
  if (it.nubes) p.push('☁️'); if (it.noche) p.push('🌙');
  const d = desnivelItem(it);
  if (d) p.push((it.desGps == null && c.aprox ? '≈' : '') + fmt(d) + ' m');
  if (it.km) p.push(fmt(it.km) + ' km');
  return p.join(' · ');
}
function pintarAnio() {
  const its = Object.values(anio.items).filter(it => CAT.has(it.id));
  const ul = $('#anio');
  ul.innerHTML = its.map(it => {
    const c = CAT.get(it.id), f = fotosUsuario[it.id] || rutaFoto(c.foto);
    const tag = it.fuente === 'gps' ? '<span class="tag">GPS</span> ' : it.fuente === 'timeline' ? '<span class="tag">CRONOLOGÍA</span> ' : '';
    return `<li data-id="${esc(it.id)}">${f ? `<img src="${esc(f)}" alt="">` : '<span class="sinfoto"></span>'}
      <div><b>${tag}${esc(c.nombre)}</b><small>${esc(lineaItem(it))}</small></div><span aria-hidden="true">✏️</span></li>`;
  }).join('');
  if (anio.extra && anio.extra.desnivel) ul.insertAdjacentHTML('beforeend', `<li class="extra"><span class="sinfoto"></span><div><b><span class="tag">GPS</span> Otras salidas sin cumbre</b><small>${anio.extra.salidas} salidas · ${fmt(anio.extra.desnivel)} m · ${fmt(anio.extra.km)} km</small></div></li>`);
  $('#anioVacio').hidden = its.length > 0;
  const st = its.length ? calcular() : null;
  $('#cuenta').textContent = its.length ? `· ${its.length}` : '';
  $('#resumen').textContent = st ? `${st.n} cumbre${st.n === 1 ? '' : 's'} · ${fmt(st.desnivel)} m` : '0 cumbres';
  $('#verWrapped').disabled = !its.length;
}
$('#anio').addEventListener('click', e => { const li = e.target.closest('li[data-id]'); if (li) abrirHoja(li.dataset.id); });

// ===== Hoja para detallar una cumbre =====
function abrirHoja(id) {
  const it = anio.items[id], c = CAT.get(id); if (!it || !c) return;
  const h = $('#hoja');
  const rutas = c.rutas || [];
  h.innerHTML = `<h3>${esc(c.nombre)}</h3>
    <p class="ayuda">${fmt(c.altura)} m${c.cerro ? ' · ' + esc(c.cerro) : ''}${c.estado ? ' · ' + esc(c.estado) : ''}${c.articulo ? ` · <a href="${esc(c.articulo)}" target="_blank">ver ruta</a>` : ''}</p>
    ${rutas.length > 1 ? `<label class="lbl">¿Por dónde subiste?</label><select id="hRuta">${rutas.map((r, i) => `<option value="${i}" ${i === it.ruta ? 'selected' : ''}>${esc(r.nombre)} (${fmt(c.altura - r.base)} m)</option>`).join('')}</select>` : ''}
    <span class="lbl">¿Cuántas veces en ${ANIO}?</span>
    <div class="step"><button type="button" data-v="-1" aria-label="Menos">−</button><b id="hVeces">${it.veces}</b><button type="button" data-v="1" aria-label="Más">+</button></div>
    <span class="lbl">¿En qué meses?</span>
    <div class="meses">${MESES.map((m, i) => `<button type="button" data-m="${i}" class="${it.meses.includes(i) ? 'on' : ''}">${m}</button>`).join('')}</div>
    <span class="lbl">¿Cómo te fue?</span>
    <div class="tgs"><button type="button" class="tg ${it.nubes ? 'on' : ''}" data-t="nubes">☁️ Cama de nubes</button><button type="button" class="tg ${it.noche ? 'on' : ''}" data-t="noche">🌙 De noche o madrugada</button></div>
    <span class="lbl">¿Con quién?</span>
    <div class="tgs">${COMPANIA.map(([k, t]) => `<button type="button" class="tg ${it.con.includes(k) ? 'on' : ''}" data-c="${k}">${t}</button>`).join('')}</div>
    <span class="lbl">Tu foto (se queda en tu cel)</span>
    <button type="button" class="btn sec" id="hFoto">${fotosUsuario[id] ? '✓ Cambiar foto' : '📷 Poner mi foto'}</button>
    <div class="fila2"><button type="button" class="btn sec" id="hQuitar">Quitar</button><button type="button" class="btn" id="hListo">Listo</button></div>
    <p class="ayuda" style="margin-top:.8rem">Desnivel: ${c.aprox ? 'aproximado' : 'verificado'} · ${fmt(desnivelBase(c, it.ruta))} m por subida.</p>`;
  h.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v) { it.veces = Math.max(1, Math.min(200, it.veces + Number(b.dataset.v))); $('#hVeces').textContent = it.veces; }
    else if (b.dataset.m) { const m = Number(b.dataset.m); it.meses = it.meses.includes(m) ? it.meses.filter(x => x !== m) : [...it.meses, m].sort((a, b) => a - b); b.classList.toggle('on'); }
    else if (b.dataset.t) { it[b.dataset.t] = !it[b.dataset.t]; b.classList.toggle('on'); }
    else if (b.dataset.c) { const k = b.dataset.c; it.con = it.con.includes(k) ? it.con.filter(x => x !== k) : [...it.con, k]; b.classList.toggle('on'); }
    else if (b.id === 'hFoto') elegirFoto(id, () => { b.textContent = '✓ Cambiar foto'; });
    else if (b.id === 'hQuitar') { delete anio.items[id]; h.close(); }
    else if (b.id === 'hListo') h.close();
    guardarAnio();
  };
  const sel = $('#hRuta'); if (sel) sel.onchange = () => { it.ruta = Number(sel.value); guardarAnio(); };
  h.onclose = () => { guardarAnio(); pintarResultados(); };
  h.showModal();
}
// Fotos del usuario: se reducen y se guardan en su navegador (IndexedDB) para que sigan ahí si recarga
const idb = () => new Promise((ok, mal) => { const r = indexedDB.open('rnw', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
async function idbGuardar(id, blob) { try { const db = await idb(); db.transaction('fotos', 'readwrite').objectStore('fotos').put(blob, id); } catch (_) { /* sin almacenamiento */ } }
async function idbCargar() {
  try {
    const db = await idb(); const st = db.transaction('fotos').objectStore('fotos');
    await new Promise(ok => { const c = st.openCursor(); c.onsuccess = () => { const cur = c.result; if (!cur) return ok(); fotosUsuario[cur.key] = URL.createObjectURL(cur.value); cur.continue(); }; c.onerror = ok; });
  } catch (_) { /* nada */ }
}
async function reducir(file, max = 1600) {
  try {
    const bm = await createImageBitmap(file); const r = Math.min(1, max / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * r); c.height = Math.round(bm.height * r);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(b => ok(b || file), 'image/jpeg', 0.86));
  } catch (_) { return file; }
}
function elegirFoto(id, listo) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const b = await reducir(f);
    if (fotosUsuario[id]) URL.revokeObjectURL(fotosUsuario[id]);
    fotosUsuario[id] = URL.createObjectURL(b); idbGuardar(id, b);
    listo && listo(); pintarAnio();
  };
  inp.click();
}

// ===== Agregar cumbre nueva (instantánea + va a validación) =====
let mapaN = null, puntoN = null, marcaN = null, datosN = null;
function cargarLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((ok, mal) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; s.onload = ok; s.onerror = mal; document.head.appendChild(s);
  });
}
$('#agregarCumbre').onclick = async () => {
  const d = $('#nueva'); $('#formNueva').reset(); $('#nuevaAlt').textContent = 'Toca el mapa en la cima.'; puntoN = null; datosN = null;
  d.showModal();
  try { await cargarLeaflet(); } catch (_) { $('#nuevaAlt').textContent = 'No cargó el mapa. Revisa tu internet.'; return; }
  if (!mapaN) {
    mapaN = L.map('mapaNueva').setView(cerca || [25.65, -100.33], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap' }).addTo(mapaN);
    mapaN.on('click', async e => {
      puntoN = [e.latlng.lat, e.latlng.lng];
      if (marcaN) marcaN.setLatLng(e.latlng); else marcaN = L.marker(e.latlng).addTo(mapaN);
      $('#nuevaAlt').textContent = 'Calculando altura…';
      try {
        const el = await elevaciones(anillo(puntoN[0], puntoN[1]));
        datosN = { altura: Math.round(el[0]), base: Math.round(Math.min(...el.slice(1))) };
        $('#nuevaAlt').textContent = `Altura ≈ ${fmt(datosN.altura)} m · desnivel ≈ ${fmt(datosN.altura - datosN.base)} m`;
      } catch (_) { datosN = null; $('#nuevaAlt').textContent = 'Punto marcado (no pudimos calcular la altura).'; }
    });
  }
  setTimeout(() => mapaN.invalidateSize(), 200);
};
$('#formNueva').addEventListener('submit', e => {
  if (e.submitter && e.submitter.value === 'ok' && !puntoN) { e.preventDefault(); $('#nuevaAlt').textContent = 'Primero toca el mapa justo en la cima.'; }
});
$('#nueva').addEventListener('close', () => {
  if ($('#nueva').returnValue !== 'ok') return;
  const f = new FormData($('#formNueva')); const nombre = String(f.get('nombre') || '').trim();
  if (!nombre || !puntoN) { alert('Marca la cima en el mapa y ponle nombre.'); return; }
  const c = { id: 'propia-' + Date.now().toString(36), nombre, cerro: String(f.get('cerro') || '').trim(), lat: puntoN[0], lon: puntoN[1],
    altura: datosN?.altura || 0, des: datosN ? Math.max(0, datosN.altura - datosN.base) : 0, estado: '', aprox: true, propia: true };
  CAT.set(c.id, c); agregarAlIndice(c); LISTA.push(c); ev('wrapped-cumbre-propuesta', nombre);
  guardarLS('rnw_propias', [...(leerLS('rnw_propias') || []), c]);
  anio.items[c.id] = nuevoItem(c.id); guardarAnio(); pintarResultados();
  fetch('/api/sugerencia', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre, cerro: c.cerro, lat: c.lat, lon: c.lon, altura: datosN?.altura, base: datosN?.base, disp: DISP }) }).catch(() => {});
});

// ===== Lectores de archivos (todo local) =====
async function* leerZip(file) {
  const cola = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer());
  let eocd = -1;
  for (let i = cola.byteLength - 22; i >= 0; i--) if (cola.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('El ZIP no se pudo abrir');
  let n = cola.getUint16(eocd + 10, true), cdTam = cola.getUint32(eocd + 12, true), cdOff = cola.getUint32(eocd + 16, true);
  const loc = eocd - 20;
  if ((cdOff === 0xffffffff || n === 0xffff) && loc >= 0 && cola.getUint32(loc, true) === 0x07064b50) {
    const z64 = Number(cola.getBigUint64(loc + 8, true));
    const z = new DataView(await file.slice(z64, z64 + 56).arrayBuffer());
    n = Number(z.getBigUint64(32, true)); cdTam = Number(z.getBigUint64(40, true)); cdOff = Number(z.getBigUint64(48, true));
  }
  const cd = new DataView(await file.slice(cdOff, cdOff + cdTam).arrayBuffer()), dec = new TextDecoder();
  let p = 0;
  for (let i = 0; i < n && p + 46 <= cd.byteLength; i++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const metodo = cd.getUint16(p + 10, true); let comp = cd.getUint32(p + 20, true), tam = cd.getUint32(p + 24, true);
    const ln = cd.getUint16(p + 28, true), le = cd.getUint16(p + 30, true), lc = cd.getUint16(p + 32, true); let off = cd.getUint32(p + 42, true);
    const nombre = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, ln));
    if (comp === 0xffffffff || tam === 0xffffffff || off === 0xffffffff) {
      let q = p + 46 + ln; const fin = q + le;
      while (q + 4 <= fin) {
        const idx = cd.getUint16(q, true), sz = cd.getUint16(q + 2, true);
        if (idx === 1) { let r = q + 4;
          if (tam === 0xffffffff) { tam = Number(cd.getBigUint64(r, true)); r += 8; }
          if (comp === 0xffffffff) { comp = Number(cd.getBigUint64(r, true)); r += 8; }
          if (off === 0xffffffff) off = Number(cd.getBigUint64(r, true)); }
        q += 4 + sz;
      }
    }
    p += 46 + ln + le + lc;
    const o = off, cmp = comp, met = metodo;
    yield { nombre, leer: async () => {
      const h = new DataView(await file.slice(o, o + 30).arrayBuffer());
      const ini = o + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      const blob = file.slice(ini, ini + cmp);
      if (met === 0) return new Uint8Array(await blob.arrayBuffer());
      if (met === 8) return new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      throw new Error('ZIP con compresión no soportada');
    } };
  }
}
const gunzip = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const texto = u8 => new TextDecoder().decode(u8);

function parseGPX(t) {
  const pts = [], re = /<(?:trkpt|rtept)\b([^>]*)>([\s\S]*?)<\/(?:trkpt|rtept)>/g; let m;
  while ((m = re.exec(t))) {
    const la = /lat=["']([-\d.]+)/.exec(m[1]), lo = /lon=["']([-\d.]+)/.exec(m[1]); if (!la || !lo) continue;
    const e = /<ele>\s*([-\d.]+)/.exec(m[2]), ti = /<time>([^<]+)</.exec(m[2]);
    pts.push({ lat: +la[1], lon: +lo[1], ele: e ? +e[1] : null, t: ti ? Date.parse(ti[1]) : null });
  }
  return pts;
}
function parseTCX(t) {
  const pts = [], re = /<Trackpoint>([\s\S]*?)<\/Trackpoint>/g; let m;
  while ((m = re.exec(t))) {
    const la = /<LatitudeDegrees>([-\d.]+)/.exec(m[1]), lo = /<LongitudeDegrees>([-\d.]+)/.exec(m[1]); if (!la || !lo) continue;
    const e = /<AltitudeMeters>([-\d.]+)/.exec(m[1]), ti = /<Time>([^<]+)</.exec(m[1]);
    pts.push({ lat: +la[1], lon: +lo[1], ele: e ? +e[1] : null, t: ti ? Date.parse(ti[1]) : null });
  }
  return pts;
}
function parseKML(t) {
  const pts = [];
  const whens = [...t.matchAll(/<when>([^<]+)<\/when>/g)].map(m => Date.parse(m[1]));
  const gx = [...t.matchAll(/<gx:coord>([^<]+)<\/gx:coord>/g)];
  if (gx.length) gx.forEach((m, i) => { const [lo, la, e] = m[1].trim().split(/\s+/).map(Number); pts.push({ lat: la, lon: lo, ele: isNaN(e) ? null : e, t: whens[i] || null }); });
  else for (const m of t.matchAll(/<coordinates>([\s\S]*?)<\/coordinates>/g))
    for (const tr of m[1].trim().split(/\s+/)) { const [lo, la, e] = tr.split(',').map(Number); if (!isNaN(la)) pts.push({ lat: la, lon: lo, ele: isNaN(e) ? null : e, t: null }); }
  return pts;
}
function parseFIT(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), pts = [];
  const hl = dv.getUint8(0), fin = Math.min(hl + dv.getUint32(4, true), dv.byteLength);
  const defs = {}; let p = hl, ultimoTs = 0;
  const leer = d => {
    const r = {};
    for (const [num, size, bt] of d.campos) {
      const base = bt & 0x1f; let v = null;
      if (p + size > dv.byteLength) { p = dv.byteLength; return r; }
      if (size === 4) v = base === 5 ? dv.getInt32(p, d.le) : dv.getUint32(p, d.le);
      else if (size === 2) v = base === 3 ? dv.getInt16(p, d.le) : dv.getUint16(p, d.le);
      else if (size === 1) v = dv.getUint8(p);
      r[num] = v; p += size;
    }
    p += d.dev; return r;
  };
  const meter = (r, ts) => {
    const la = r[0], lo = r[1];
    if (la == null || lo == null || la === 0x7fffffff || lo === 0x7fffffff) return;
    let ele = null;
    if (r[78] != null && r[78] !== 0xffffffff) ele = r[78] / 5 - 500; else if (r[2] != null && r[2] !== 0xffff) ele = r[2] / 5 - 500;
    pts.push({ lat: la * 180 / 2147483648, lon: lo * 180 / 2147483648, ele, t: ts ? (ts + 631065600) * 1000 : null });
  };
  while (p < fin) {
    const h = dv.getUint8(p++);
    if (h & 0x80) { // timestamp comprimido
      const d = defs[(h >> 5) & 3]; if (!d) break;
      const off = h & 0x1f; let ts = (ultimoTs & ~0x1f) + off; if (off < (ultimoTs & 0x1f)) ts += 0x20; ultimoTs = ts;
      const r = leer(d); if (d.g === 20) meter(r, ts); continue;
    }
    const local = h & 0x0f;
    if (h & 0x40) {
      p++; const le = dv.getUint8(p++) === 0; const g = dv.getUint16(p, le); p += 2;
      const nf = dv.getUint8(p++), campos = [];
      for (let i = 0; i < nf; i++) { campos.push([dv.getUint8(p), dv.getUint8(p + 1), dv.getUint8(p + 2)]); p += 3; }
      let dev = 0; if (h & 0x20) { const nd = dv.getUint8(p++); for (let i = 0; i < nd; i++) { dev += dv.getUint8(p + 1); p += 3; } }
      defs[local] = { g, le, campos, dev };
    } else {
      const d = defs[local]; if (!d) break;
      const r = leer(d); if (r[253] != null) ultimoTs = r[253];
      if (d.g === 20) meter(r, r[253] ?? ultimoTs);
    }
  }
  return pts;
}
function puntosTimeline(obj) {
  const pts = [];
  const coord = s => { const m = /^geo:\s*([-\d.]+),\s*([-\d.]+)/.exec(s) || /^\s*([-\d.]+)°?,\s*([-\d.]+)°?\s*$/.exec(s); return m ? [+m[1], +m[2]] : null; };
  const VEH = /VEHICLE|DRIVING|BUS|TRAIN|SUBWAY|TRAM|FLYING|CAR|MOTOR|FERRY|TAXI|CYCLING/i;
  (function walk(o, t, veh) {
    if (Array.isArray(o)) { for (const x of o) walk(x, t, veh); return; }
    if (!o || typeof o !== 'object') return;
    const tt = o.startTime || o.time || o.timestamp || o.startTimestamp || o.duration?.startTimestamp || (o.timestampMs ? +o.timestampMs : null);
    if (tt) { const v = typeof tt === 'number' ? tt : Date.parse(tt); if (!isNaN(v)) t = v; }
    const tipo = o.activity?.topCandidate?.type || o.activityType || o.activitySegment?.activityType || '';
    if (typeof tipo === 'string' && VEH.test(tipo)) veh = true;
    if (o.latitudeE7 != null && o.longitudeE7 != null && !veh) pts.push({ lat: o.latitudeE7 / 1e7, lon: o.longitudeE7 / 1e7, t });
    for (const k in o) {
      const v = o[k];
      if (typeof v === 'string') { if (/^(point|latLng|LatLng|placeLocation|start|end)$/.test(k) && !veh) { const c = coord(v); if (c) pts.push({ lat: c[0], lon: c[1], t }); } }
      else if (v && typeof v === 'object') walk(v, t, veh);
    }
  })(obj, null, false);
  return pts;
}
function ganancia(pts) { let g = 0, ref = null; for (const p of pts) { if (p.ele == null) continue; if (ref == null) { ref = p.ele; continue; } const d = p.ele - ref; if (d > 4) { g += d; ref = p.ele; } else if (d < -4) ref = p.ele; } return g; }
function distancia(pts) { let d = 0; for (let i = 1; i < pts.length; i++) d += distM(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon); return d / 1000; }

// Junta lo detectado: id -> {dias, meses, noche, desGps, km, horas}

function nuevaDeteccion(fuente) { return { fuente, cumbres: new Map(), extra: { desnivel: 0, km: 0, horas: 0, salidas: 0 }, fueraAnio: 0, rapidos: 0, archivos: 0 }; }
function analizarTrack(pts, D) {
  if (pts.length < 5) return;
  const t0 = pts.find(p => p.t)?.t ?? null;
  if (t0 && new Date(t0).getFullYear() !== ANIO) { D.fueraAnio++; return; }
  const tFin = [...pts].reverse().find(p => p.t)?.t ?? null;
  const km = distancia(pts), horas = t0 && tFin ? (tFin - t0) / 3600000 : 0;
  if (horas > 0.2 && km / horas > 11) { D.rapidos++; return; } // bici o carro
  const gan = ganancia(pts);
  const tocadas = new Map();
  let ult = null;
  for (const p of pts) {
    if (ult && distM(ult.lat, ult.lon, p.lat, p.lon) < 25) continue; ult = p;
    for (const c of cercanas(p.lat, p.lon, RADIO_GPS)) if (!tocadas.has(c.id)) tocadas.set(c.id, p.t || t0);
  }
  if (!tocadas.size) { if (gan > 150) { D.extra.desnivel += gan; D.extra.km += km; D.extra.horas += horas; D.extra.salidas++; } return; }
  const alta = [...tocadas.keys()].map(id => CAT.get(id)).sort((a, b) => b.altura - a.altura)[0];
  for (const [id, t] of tocadas) {
    if (!D.cumbres.has(id)) D.cumbres.set(id, { dias: new Set(), meses: new Set(), noche: 0, desGps: 0, km: 0, horas: 0, sinEle: false });
    const x = D.cumbres.get(id);
    const f = t ? new Date(t) : null;
    if (f) { x.dias.add(f.toDateString()); x.meses.add(f.getMonth()); const hr = f.getHours(); if (hr < 7 || hr >= 19) x.noche++; }
    else x.dias.add('sin-fecha-' + Math.random());
    if (id === alta.id) { if (gan > 0) x.desGps += gan; else x.sinEle = true; x.km += km; x.horas += horas; }
  }
}
function analizarTimeline(pts, D) {
  for (const p of pts) {
    if (p.t && new Date(p.t).getFullYear() !== ANIO) { D.fueraAnio++; continue; }
    for (const c of cercanas(p.lat, p.lon, RADIO_TIMELINE)) {
      if (!D.cumbres.has(c.id)) D.cumbres.set(c.id, { dias: new Set(), meses: new Set(), noche: 0, desGps: null, km: 0, horas: 0 });
      const x = D.cumbres.get(c.id);
      if (p.t) { const f = new Date(p.t); if (!x.dias.has(f.toDateString())) { x.dias.add(f.toDateString()); const hr = f.getHours(); if (hr < 7 || hr >= 19) x.noche++; } x.meses.add(f.getMonth()); }
      else if (!x.dias.size) x.dias.add('sin-fecha');
    }
  }
}

const proc = (txt, pct) => { $('#procesando').hidden = false; $('#procesando p').textContent = txt; if (pct != null) $('#procesando i').style.width = pct + '%'; };
async function procesarArchivo(nombre, leerBytes, D) {
  let n = nombre.toLowerCase(); let u8 = await leerBytes();
  if (n.endsWith('.gz')) { u8 = await gunzip(u8); n = n.slice(0, -3); }
  let pts = [];
  if (n.endsWith('.gpx')) pts = parseGPX(texto(u8));
  else if (n.endsWith('.tcx')) pts = parseTCX(texto(u8).trimStart());
  else if (n.endsWith('.kml')) pts = parseKML(texto(u8));
  else if (n.endsWith('.fit')) pts = parseFIT(u8);
  else return;
  D.archivos++;
  analizarTrack(pts, D);
}
$('#archivos').addEventListener('change', async e => {
  const files = [...e.target.files]; if (!files.length) return;
  await catalogoListo;
  const D = nuevaDeteccion('gps');
  try {
    for (const [i, f] of files.entries()) {
      if (/\.zip$/i.test(f.name)) {
        proc('Abriendo ' + f.name + '…', 0);
        const ents = []; for await (const z of leerZip(f)) if (/\.(gpx|fit|tcx|kml)(\.gz)?$/i.test(z.nombre)) ents.push(z);
        for (const [j, z] of ents.entries()) {
          if (j % 10 === 0) { proc(`Leyendo actividad ${j + 1} de ${ents.length}…`, (j / ents.length) * 100); await espera(0); }
          try { await procesarArchivo(z.nombre, z.leer, D); } catch (_) { /* archivo dañado: se salta */ }
        }
      } else {
        proc(`Leyendo ${f.name}…`, (i / files.length) * 100);
        try { await procesarArchivo(f.name, async () => new Uint8Array(await f.arrayBuffer()), D); } catch (_) { /* se salta */ }
      }
    }
    proc('Listo', 100);
    mostrarDetectadas(D);
  } catch (err) { proc('No pudimos leer el archivo: ' + err.message); ev('wrapped-archivos-error', err.message); }
  e.target.value = '';
});
$('#timeline').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  await catalogoListo;
  const D = nuevaDeteccion('timeline');
  try {
    proc('Leyendo tu Cronología… (puede tardar si es grande)', 20); await espera(30);
    const pts = puntosTimeline(JSON.parse(await f.text()));
    proc(`Revisando ${fmt(pts.length)} puntos…`, 60); await espera(30);
    analizarTimeline(pts, D); D.archivos = 1;
    proc('Listo', 100);
    mostrarDetectadas(D);
  } catch (err) { proc('No pudimos leer ese archivo. ¿Es el JSON de la Cronología? ' + (err.message || '')); ev('wrapped-timeline-error', err.message); }
  e.target.value = '';
});
function mostrarDetectadas(D) {
  ev(D.fuente === 'gps' ? 'wrapped-archivos-leidos' : 'wrapped-timeline-leida', `${D.cumbres.size} cumbres · ${D.archivos} archivos`);

  const box = $('#detectadas'); box.hidden = false;
  const lista = [...D.cumbres.entries()].map(([id, x]) => [CAT.get(id), x]).filter(([c]) => c).sort((a, b) => b[0].altura - a[0].altura);
  const nota = [];
  if (D.fueraAnio) nota.push(`${fmt(D.fueraAnio)} ${D.fuente === 'gps' ? 'actividades' : 'puntos'} de otros años no cuentan`);
  if (D.rapidos) nota.push(`${D.rapidos} en bici o carro no cuentan`);
  if (!lista.length && !D.extra.salidas) {
    box.innerHTML = `<h3>No encontramos cumbres de ${ANIO}</h3><p class="ayuda">${nota.join(' · ') || 'El archivo no traía recorridos cerca de una cima.'} Puedes agregarlas a mano.</p><button class="btn" data-ir2="elegir">Agregar a mano</button>`;
  } else {
    box.innerHTML = `<h3>Encontramos ${lista.length} cumbre${lista.length === 1 ? '' : 's'} 🎉</h3>
      <p class="ayuda">${D.fuente === 'timeline' ? 'La Cronología es aproximada: quita las que no subiste (por ejemplo, si pasaste en carro).' : 'Desmarca las que no quieras.'}${nota.length ? ' ' + nota.join(' · ') + '.' : ''}</p>
      ${lista.map(([c, x]) => `<label><input type="checkbox" value="${esc(c.id)}" checked><span><b>${esc(c.nombre)}</b> · ${fmt(c.altura)} m<small>${x.dias.size} día${x.dias.size === 1 ? '' : 's'}${x.meses.size ? ' · ' + [...x.meses].sort((a, b) => a - b).map(m => MESES[m].toLowerCase()).join(', ') : ''}${x.desGps ? ' · ' + fmt(x.desGps) + ' m subidos' : ''}${c.cerro ? ' · ' + esc(c.cerro) : ''}</small></span></label>`).join('')}
      ${D.extra.salidas ? `<label><input type="checkbox" value="__extra" checked><span><b>Otras ${D.extra.salidas} salidas sin cumbre registrada</b><small>${fmt(D.extra.desnivel)} m subidos · ${fmt(D.extra.km)} km (también cuentan para tu desnivel)</small></span></label>` : ''}
      <div class="fila2"><button class="btn" id="usarDetectadas">Agregar a mi año</button></div>`;
  }
  box.onclick = ev => {
    if (ev.target.closest('[data-ir2]')) ir('elegir');
    if (ev.target.id !== 'usarDetectadas') return;
    const marcados = new Set($$('#detectadas input:checked').map(i => i.value));
    for (const [c, x] of lista) {
      if (!marcados.has(c.id)) continue;
      const it = anio.items[c.id] || nuevoItem(c.id);
      const dias = x.dias.size;
      it.fuente = D.fuente;
      it.meses = [...new Set([...it.meses, ...x.meses])].sort((a, b) => a - b);
      it.noche = it.noche || x.noche > 0;
      if (D.fuente === 'gps') {
        it.desGps = (it.desGps || 0) + (x.sinEle ? 0 : x.desGps) + (x.sinEle ? desnivelBase(c, it.ruta) : 0);
        it.km = (it.km || 0) + x.km; it.horas = (it.horas || 0) + x.horas;
      }
      it.dias = (it.dias || 0) + (D.fuente === 'gps' ? dias : 0);
      it.veces = Math.max(it.veces, D.fuente === 'gps' ? it.dias : dias);
      anio.items[c.id] = it;
      asegurarDesnivel(c);
    }
    if (marcados.has('__extra')) anio.extra = { ...D.extra };
    guardarAnio(); box.hidden = true; $('#procesando').hidden = true;
    ir('elegir');
  };
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== Cálculos del Wrapped =====
function apodo(st) {
  if (st.desnivel >= EVEREST) return ['Leyenda de la Sierra', 'Más de ocho mil metros para arriba en un año. Respeto.'];
  if (st.masAlta && st.masAlta.altura >= 3500) return ['Conquistador de los 3 mil', `Llegaste a ${fmt(st.masAlta.altura)} m. Allá arriba el aire ya no alcanza.`];
  if (st.noche >= 3 && st.noche >= st.n / 2) return ['Búho de la Sierra', 'Tú subes cuando la ciudad duerme. Lámpara, frío y amanecer.'];
  if (st.nubes >= 3) return ['Cazador de Camas de Nubes', 'Sabes leer el pronóstico mejor que el del clima.'];
  if (st.repetida && st.repetida.it.veces >= 5) return [`Fiel a ${st.repetida.c.cerro || st.repetida.c.nombre}`, `${st.repetida.it.veces} veces al mismo lugar. Eso es amor.`];
  if (st.estados >= 3) return ['Nómada de la Sierra', `Cumbres en ${st.estados} estados. No te quedas quieto.`];
  if (st.n >= 15) return ['Coleccionista de Cumbres', 'Vas por todas. Una por una.'];
  if (st.n >= 8) return ['Cabra de la Sierra Madre', 'Donde hay pendiente, ahí estás.'];
  if (st.n >= 4) return ['Explorador de Fin de Semana', 'Sábado de cerro, domingo de presumir fotos.'];
  if (st.n >= 2) return ['Senderista en Ascenso', 'Ya agarraste el gusto. 2027 es tuyo.'];
  return ['Dominguero con Potencial', 'Una cumbre ya es más que nada. La segunda pega más.'];
}
function calcular() {
  const its = Object.values(anio.items).map(it => ({ it, c: CAT.get(it.id) })).filter(x => x.c);
  const st = { its, n: its.length };
  st.ascensos = its.reduce((s, x) => s + x.it.veces, 0);
  st.desnivel = its.reduce((s, x) => s + desnivelItem(x.it), 0) + (anio.extra?.desnivel || 0);
  st.km = its.reduce((s, x) => s + (x.it.km || 0), 0) + (anio.extra?.km || 0);
  st.horas = its.reduce((s, x) => s + (x.it.horas || 0), 0) + (anio.extra?.horas || 0);
  st.aprox = its.some(x => x.it.desGps == null && x.c.aprox);
  st.masAlta = [...its].sort((a, b) => b.c.altura - a.c.altura)[0]?.c;
  st.repetida = [...its].sort((a, b) => b.it.veces - a.it.veces)[0];
  const porCerro = {};
  for (const x of its) { const k = x.c.cerro || x.c.nombre; porCerro[k] = (porCerro[k] || 0) + x.it.veces; }
  st.cerroFav = Object.entries(porCerro).sort((a, b) => b[1] - a[1])[0];
  st.meses = Array(12).fill(0);
  for (const x of its) for (const m of x.it.meses) st.meses[m] += Math.max(1, Math.round(x.it.veces / Math.max(1, x.it.meses.length)));
  st.mesTop = st.meses.some(Boolean) ? st.meses.indexOf(Math.max(...st.meses)) : -1;
  st.noche = its.filter(x => x.it.noche).length;
  st.nubes = its.filter(x => x.it.nubes).length;
  const con = {}; for (const x of its) for (const k of x.it.con || []) con[k] = (con[k] || 0) + x.it.veces;
  st.compania = Object.entries(con).sort((a, b) => b[1] - a[1])[0];
  st.estados = new Set(its.map(x => x.c.estado).filter(Boolean)).size;
  st.nl = its.filter(x => x.c.estado === 'Nuevo León').length;
  if (st.masAlta) { let lo = 0, hi = ALTURAS.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ALTURAS[m] < st.masAlta.altura) lo = m + 1; else hi = m; } st.pctAltura = Math.round(100 * lo / ALTURAS.length); }
  st.fuentes = [...new Set(its.map(x => x.it.fuente))];
  [st.apodo, st.apodoTx] = apodo(st);
  return st;
}

// ===== Servidor: ranking, reto, grupo =====
let comunidad = null, retoDatos = null;
async function mandarWrapped(st, reto) {
  try {
    const r = await fetch('/api/wrapped', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      disp: DISP, cumbres: st.its.map(x => x.c.id), desnivel: st.desnivel, km: st.km, nubes: st.nubes, fuente: st.fuentes.join('+'), apodo: st.apodo, reto }) });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}

// ===== Historias (motor en canvas: historias.js) =====
let H = null, S = null, ultimo = null;
function datosHistorias(st) {
  const cs = st.its.map(({ it, c }, k) => ({ id: c.id, nombre: c.nombre, altura: c.altura, cerro: c.cerro || '', estado: c.estado || '', lat: c.lat, lon: c.lon,
    meses: it.meses, veces: it.veces, nubes: !!it.nubes, noche: !!it.noche, credito: fotosUsuario[c.id] ? '' : (c.credito || ''),
    orden: it.meses.length ? Math.min(...it.meses) * 100 + k : 1200 + k }));
  const porId = Object.fromEntries(cs.map(c => [c.id, c]));
  const fav = st.repetida ? { id: st.repetida.c.id, lugar: st.cerroFav ? st.cerroFav[0] : st.repetida.c.nombre, veces: st.cerroFav ? st.cerroFav[1] : st.repetida.it.veces } : null;
  const comp = st.compania ? (COMPANIA.find(x => x[0] === st.compania[0]) || [])[1] : '';
  const estados = [...new Set(cs.map(c => c.estado).filter(Boolean))];
  return { anio: ANIO, alias: anio.alias || '', apodo: st.apodo, apodoTx: st.apodoTx, n: st.n, ascensos: st.ascensos, desnivel: st.desnivel, km: st.km, horas: st.horas,
    aprox: st.aprox, nubes: st.nubes, noche: st.noche, estados: estados.length, estado1: estados[0] || '', mesTop: st.mesTop, cumbres: cs,
    masAlta: st.masAlta ? { ...porId[st.masAlta.id], propiaFoto: !!fotosUsuario[st.masAlta.id] } : null, fav, compania: comp ? comp.replace(/^\S+\s/, '') : '',
    comunidad: comunidad ? { top: comunidad.top, total: comunidad.total } : null };
}
async function fuentesFotos(st) {
  const src = {};
  const sin = [];
  for (const { c } of st.its) { const f = fotosUsuario[c.id] || rutaFoto(c.foto); if (f) src[c.id] = f; else sin.push(c); }
  // Fotos libres de Wikimedia para las que no tienen (máx. 6, sin esperar de más)
  await Promise.race([Promise.all(sin.slice(0, 6).map(async c => { const f = await fotoCommons(c); if (f) { src[c.id] = f.src; c.credito = f.credito; } })), espera(4000)]);
  return src;
}
async function armarHistorias(st) {
  const D = datosHistorias(st);
  const fotos = await fuentesFotos(st);
  for (const c of D.cumbres) { const k = CAT.get(c.id); if (!fotosUsuario[c.id] && k && k.credito) c.credito = k.credito; }
  if (D.masAlta) D.masAlta.credito = (D.cumbres.find(c => c.id === D.masAlta.id) || {}).credito || '';
  S = await RNH.preparar(D, fotos); window.__rnwHistorias = S;
}

let ctrl = null;
function abrirHistorias() {
  if (!S) return;
  $('#barras').innerHTML = S.map(() => '<span><i></i></span>').join('');
  ir('historias');
  const barras = $$('#barras i');
  ctrl = RNH.reproducir($('#lienzo'), S, {
    alTerminar: () => { ev('wrapped-historias-completas'); irATarjeta(); },
    alCambiar: (i, p) => { barras.forEach((b, k) => { b.style.width = k < i ? '100%' : k === i ? ((p || 0) * 100) + '%' : '0'; }); },
  });
  ctrl.mudo(!!leerLS('rnw_mudo'));
  $('#sonido').textContent = leerLS('rnw_mudo') ? '🔇' : '🔊';
}
function irATarjeta() {
  if (ctrl) { if ($('#historias').classList.contains('activa')) ev('wrapped-tarjeta', `salió en historia ${ctrl.actual() + 1} de ${S.length}`); ctrl.parar(); ctrl = null; }
  ir('resultado');
  RNH.dibujar($('#tarjeta'), S, S.length - 1);
  $('#creditoFoto').textContent = '';
  pintarGaleria(); pintarReto2027(ultimo.st); pintarVsReto(ultimo.st);
}
let pulsado = 0;
$$('.hist-zona').forEach(z => {
  z.addEventListener('pointerdown', () => { pulsado = performance.now(); setTimeout(() => { if (pulsado && ctrl) ctrl.pausar(true); }, 250); });
  z.addEventListener('pointerup', () => { const largo = performance.now() - pulsado > 250; pulsado = 0; if (!ctrl) return; if (largo) return ctrl.pausar(false); z.classList.contains('der') ? ctrl.sig() : ctrl.ant(); });
});
if (window.__rnwTeclas) document.removeEventListener('keydown', window.__rnwTeclas);
window.__rnwTeclas = e => { const h = $('#historias'); if (!h || !h.classList.contains('activa') || !ctrl) return; if (e.key === 'ArrowRight') ctrl.sig(); if (e.key === 'ArrowLeft') ctrl.ant(); if (e.key === 'Escape') irATarjeta(); };
document.addEventListener('keydown', window.__rnwTeclas);
$('#cerrarHist').onclick = () => irATarjeta();
document.addEventListener('astro:before-swap', () => { if (ctrl) ctrl.parar(); document.body.style.overflow = ''; }, { once: true });
$('#sonido').onclick = () => { const m = !leerLS('rnw_mudo'); guardarLS('rnw_mudo', m); $('#sonido').textContent = m ? '🔇' : '🔊'; ctrl && ctrl.mudo(m); };
$('#compartirEsta').onclick = async e => { e.stopPropagation(); if (!ctrl) return; ctrl.pausar(true); await compartirImagen(ctrl.actual()); ctrl.pausar(false); };

// ===== Compartir imágenes y video =====
async function compartirArchivo(blob, nombre, texto) {
  const file = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: texto }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
}
async function compartirImagen(i) {
  const b = await RNH.imagen(S, i); if (!b) return alert('No se pudo crear la imagen.');
  ev('wrapped-compartir-historia', `historia ${i + 1}`);
  await compartirArchivo(b, `senderismo-wrapped-${ANIO}-${i + 1}.png`, `Mi Senderismo Wrapped ${ANIO} 🏔️ Haz el tuyo: https://${URL_PUBLICA}`);
}
function pintarGaleria() {
  const g = $('#galeria'); g.innerHTML = '';
  S.forEach((_, i) => {
    const b = document.createElement('button'); b.className = 'mini-h'; b.setAttribute('aria-label', `Compartir historia ${i + 1}`);
    b.appendChild(RNH.miniatura(S, i, 200)); b.insertAdjacentHTML('beforeend', '<span>Compartir</span>');
    b.onclick = () => compartirImagen(i);
    g.appendChild(b);
  });
}
$('#compartir').onclick = () => compartirImagen(S.length - 1);
$('#descargar').onclick = async () => { const b = await RNH.imagen(S, S.length - 1); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `mi-senderismo-wrapped-${ANIO}.png`; a.click(); };
let videoBlob = null;
$('#hacerVideo').onclick = async () => {
  const b = $('#hacerVideo'), p = $('#videoProg');
  if (videoBlob) return compartirArchivo(videoBlob, `senderismo-wrapped-${ANIO}.${videoBlob.type.includes('mp4') ? 'mp4' : 'webm'}`, `Mi Senderismo Wrapped ${ANIO} 🏔️ https://${URL_PUBLICA}`);
  b.disabled = true; p.hidden = false;
  try {
    await RNH.prepararAudio();
    videoBlob = await RNH.video(S, f => { p.querySelector('i').style.width = (f * 100) + '%'; b.textContent = `Grabando tu video… ${Math.round(f * 100)}%`; });
    ev('wrapped-video', videoBlob.type);
    b.textContent = '⬇️ Compartir / guardar mi video';
  } catch (err) { b.textContent = 'Tu navegador no pudo grabar el video'; ev('wrapped-video-error', err.message); }
  b.disabled = false; p.hidden = true;
};

// ===== Ver Wrapped =====
$('#verWrapped').onclick = async () => {
  const b = $('#verWrapped'); b.disabled = true; b.textContent = 'Armando…';
  RNH.prepararAudio().then(a => a && a.ac.resume()).catch(() => {});
  await Promise.all(Object.keys(anio.items).map(id => asegurarDesnivel(CAT.get(id))));
  const st = calcular();
  comunidad = await Promise.race([mandarWrapped(st), espera(3500).then(() => null)]);
  ultimo = { st }; videoBlob = null;
  ev('wrapped-armado', `${st.n} cumbres · ${Math.round(st.desnivel)} m · ${st.fuentes.join('+')}`);
  try { await armarHistorias(st); } catch (err) { console.error(err); }
  await RNH.prepararAudio();
  b.disabled = false; b.textContent = 'Ver mi Wrapped ▶';
  abrirHistorias();
};
$('#verOtraVez').onclick = () => ultimo && abrirHistorias();

// ===== Reto a un amigo =====
function compartirLink(texto, url) {
  if (navigator.share) return navigator.share({ text: texto, url }).catch(() => {});
  window.open('https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url), '_blank');
}
$('#alias').value = anio.alias || '';
$('#alias').oninput = e => { anio.alias = e.target.value.trim().slice(0, 30); guardarAnio(); };
$('#retar').onclick = async () => {
  if (!ultimo) return;
  const st = ultimo.st;
  $('#retar').disabled = true;
  const r = await mandarWrapped(st, { alias: anio.alias || 'Tu amigo', alta: st.masAlta?.nombre, altaM: st.masAlta?.altura });
  $('#retar').disabled = false;
  if (!r || !r.reto) { $('#retoLink').textContent = 'No se pudo crear el reto. Intenta otra vez.'; return; }
  const url = `https://${URL_PUBLICA}/?reto=${r.reto}`;
  $('#retoLink').innerHTML = `Listo: <a href="${url}">${url}</a>`;
  compartirLink(`Te reto: este año subí ${fmt(st.desnivel)} m de desnivel en ${st.n} cumbres 🏔️ ¿Me ganas?`, url);
};
function pintarVsReto(st) {
  const box = $('#vsReto'); if (!retoDatos) { box.hidden = true; return; }
  const gano = st.desnivel > retoDatos.desnivel;
  box.hidden = false;
  box.innerHTML = `<h3>${gano ? '🏆 ¡Le ganaste a ' : '😤 Te ganó '}${esc(retoDatos.alias || 'tu amigo')}${gano ? '!' : '… por ahora'}</h3>
    <p>${esc(retoDatos.alias || 'Tu amigo')}: ${fmt(retoDatos.desnivel)} m · ${retoDatos.n} cumbres<br>Tú: ${fmt(st.desnivel)} m · ${st.n} cumbres</p>
    <button class="btn" id="responderReto">Regrésale el reto</button>`;
  $('#responderReto').onclick = () => $('#retar').click();
}

// ===== Grupo / club =====
function pintarGrupo(g) {
  if (!g || g.error) { $('#grupoRes').innerHTML = `<p>${esc(g?.error || 'No se pudo.')}</p>`; return; }
  const url = `https://${URL_PUBLICA}/?grupo=${g.codigo}`;
  $('#grupoRes').innerHTML = `<p class="tot">${esc(g.nombre)}: ${fmt(g.desnivel)} m entre ${g.miembros.length} · ${g.cumbresUnicas} cumbres distintas</p>
    <ol>${g.miembros.slice(0, 15).map(m => `<li>${esc(m.nombre)} — ${fmt(m.desnivel)} m · ${m.n} cumbres</li>`).join('')}</ol>
    <p>Código: <b>${esc(g.codigo)}</b></p><button class="btn sec" id="invitarGrupo">Invitar al grupo</button>`;
  $('#invitarGrupo').onclick = () => compartirLink(`Únete a "${g.nombre}" en el Senderismo Wrapped ${ANIO} y sumemos metros 🏔️`, url);
}
async function unirGrupo(codigo) {
  if (!ultimo || !codigo) return;
  const st = ultimo.st;
  const r = await fetch('/api/grupo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    codigo, disp: DISP, nombre: anio.alias || 'Anónimo', datos: { desnivel: st.desnivel, n: st.n, cumbres: st.its.map(x => x.c.id) } }) }).then(r => r.json()).catch(() => null);
  if (r && !r.error) { anio.grupo = r.codigo; guardarAnio(); }
  pintarGrupo(r);
}
$('#unirGrupo').onclick = () => { if (!anio.alias) { $('#alias').focus(); $('#alias').placeholder = 'Primero pon tu nombre o apodo'; } unirGrupo($('#grupoCodigo').value.trim().toLowerCase()); };
$('#crearGrupo').onclick = async () => {
  const nombre = $('#grupoNombre').value.trim(); if (!nombre) return $('#grupoNombre').focus();
  const r = await fetch('/api/grupo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'crear', nombre }) }).then(r => r.json()).catch(() => null);
  if (r?.codigo) { $('#grupoCodigo').value = r.codigo; unirGrupo(r.codigo); }
};

// ===== Reto 2027 =====
let reto2027 = leerLS('rnw_reto2027') || [];
function pintarReto2027(st) {
  const hechas = new Set(st.its.map(x => x.c.id));
  const cen = st.its.length ? [st.its.reduce((s, x) => s + x.c.lat, 0) / st.n, st.its.reduce((s, x) => s + x.c.lon, 0) / st.n] : [25.65, -100.33];
  const curadas = LISTA.filter(c => c.curada && !hechas.has(c.id));
  const cands = curadas.sort((a, b) => (b.icono - a.icono) || (distM(cen[0], cen[1], a.lat, a.lon) - distM(cen[0], cen[1], b.lat, b.lon))).slice(0, 10);
  $('#faltan').innerHTML = cands.map(c => `<li><input type="checkbox" value="${esc(c.id)}" ${reto2027.includes(c.id) ? 'checked' : ''} aria-label="${esc(c.nombre)}">
    <span>${esc(c.nombre)}<br><small>${fmt(c.altura)} m · ${esc(c.cerro || '')}</small></span>${c.articulo ? `<a href="${esc(c.articulo)}">Ver ruta →</a>` : ''}</li>`).join('');
  $('#faltan').onchange = e => {
    const id = e.target.value;
    if (e.target.checked) { if (reto2027.length >= 3) { e.target.checked = false; return; } reto2027.push(id); } else reto2027 = reto2027.filter(x => x !== id);
    guardarLS('rnw_reto2027', reto2027);
  };
}
const nombresReto = () => reto2027.map(id => CAT.get(id)?.nombre).filter(Boolean);
$('#compartirReto2027').onclick = () => {
  const n = nombresReto(); if (!n.length) return alert('Elige al menos una cumbre.');
  compartirLink(`Mi Reto ${ANIO + 1} en los cerros: ${n.join(', ')} 🏔️ ¿Quién se apunta? Arma tu Wrapped:`, `https://${URL_PUBLICA}`);
};
$('#agendar').onclick = () => {
  const n = nombresReto(); if (!n.length) return alert('Elige al menos una cumbre.');
  const fechas = ['20270213', '20270417', '20270612'];
  const ev = n.map((x, i) => ['BEGIN:VEVENT', `UID:rn-reto-${Date.now()}-${i}@ricknomada.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${fechas[i]}`, `SUMMARY:Reto ${ANIO + 1}: subir ${x}`, `DESCRIPTION:Tu reto del Senderismo Wrapped. Rutas en https://ricknomada.com`,
    'BEGIN:VALARM', 'TRIGGER:-P3D', 'ACTION:DISPLAY', `DESCRIPTION:En 3 días: ${x}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RickNomada//Wrapped//ES', ...ev, 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `reto-${ANIO + 1}.ics`; a.click();
};

// ===== Arranque =====
fetch('/api/stats').then(r => r.json()).then(s => { if (s.total > 0) $('#contador').textContent = `${fmt(s.total)} senderistas ya armaron el suyo${s.desnivel ? ` · ${fmt(s.desnivel)} m subidos entre todos` : ''}`; }).catch(() => {});
catalogoListo = Promise.all([cargarCatalogo(), idbCargar()]).then(() => { pintarResultados(); if (Object.keys(anio.items).length) $('#continuar').hidden = false; });
$('#continuar').onclick = () => ir('elegir');
if (params.get('reto')) fetch('/api/reto?id=' + encodeURIComponent(params.get('reto'))).then(r => (r.ok ? r.json() : null)).then(d => {
  if (!d) return; retoDatos = d;
  const b = $('#retoBanner'); b.hidden = false;
  b.innerHTML = `🤜 <b>${esc(d.alias || 'Alguien')}</b> te retó: ${d.n} cumbre${d.n === 1 ? '' : 's'} y <b>${fmt(d.desnivel)} m</b> de desnivel en ${ANIO}${d.alta ? ` (la más alta: ${esc(d.alta)})` : ''}. ¿Le ganas?`;
}).catch(() => {});
if (params.get('grupo')) {
  const c = params.get('grupo').toLowerCase().slice(0, 12);
  $('#grupoCodigo').value = c;
  fetch('/api/grupo?c=' + encodeURIComponent(c)).then(r => r.json()).then(g => {
    if (g.error) return; const b = $('#grupoBanner'); b.hidden = false;
    b.innerHTML = `👥 Te invitaron a <b>${esc(g.nombre)}</b>: ${g.miembros.length} integrantes, ${fmt(g.desnivel)} m entre todos. Arma tu Wrapped y súmate.`;
  }).catch(() => {});
}
})();
