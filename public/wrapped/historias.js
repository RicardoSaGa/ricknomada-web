/* Senderismo Wrapped · motor de historias en canvas (RickNómada)
   Un solo dibujo sirve para: verlas en pantalla, guardar cada historia como imagen y grabar el video completo.
   Solo usa datos del usuario. Mapa: © OpenTopoMap (CC-BY-SA) · © OpenStreetMap. */
(function () {
'use strict';
const W = 1080, H = 1920, FPS = 30;
const TIT = '"Big Shoulders Display", Impact, sans-serif', TX = '"Source Sans 3", system-ui, sans-serif';
const NAR = '#ff7a45', CREMA = '#f4efe4';
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fmt = n => Math.round(n || 0).toLocaleString('es-MX');
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - Math.pow(1 - cl(x), 3);
const easeIO = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const spring = x => { x = cl(x, 0, 10); return 1 - Math.exp(-6 * x) * Math.cos(9 * x); };
const rnd = s => { let x = Math.sin(s * 9301 + 49297) * 233280; return x - Math.floor(x); };

// ---------- carga de recursos ----------
function img(src) {
  return new Promise(ok => {
    if (!src) return ok(null);
    const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous';
    i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src;
  });
}
const SONIDOS = ['whoosh', 'whoosh-short', 'pop', 'impact-bass-1', 'riser', 'sparkle', 'chime', 'click-soft'];
let audio = null;
async function prepararAudio() {
  if (audio) return audio;
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return null;
  const ac = new Ctx();
  const master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination);
  const musGain = ac.createGain(); musGain.gain.value = 0.55; musGain.connect(master);
  const sfxGain = ac.createGain(); sfxGain.gain.value = 0.8; sfxGain.connect(master);
  const buf = {};
  const bajar = async (k, u) => { try { const r = await fetch(u); buf[k] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (_) { /* sin ese sonido */ } };
  await Promise.all([bajar('musica', '/wrapped/sonidos/musica.mp3'), ...SONIDOS.map(s => bajar(s, `/wrapped/sonidos/${s}.mp3`))]);
  audio = { ac, master, musGain, sfxGain, buf, mudo: false, fuente: null };
  return audio;
}
function sonar(k, cuando = 0, vol = 1, desde = 0) {
  if (!audio || !audio.buf[k]) return;
  const s = audio.ac.createBufferSource(); s.buffer = audio.buf[k];
  const g = audio.ac.createGain(); g.gain.value = vol; s.connect(g); g.connect(audio.sfxGain);
  s.start(audio.ac.currentTime + cuando, desde);
}
function musica(desde = 0) {
  if (!audio || !audio.buf.musica) return;
  pararMusica();
  const s = audio.ac.createBufferSource(); s.buffer = audio.buf.musica; s.loop = true;
  const g = audio.ac.createGain(); g.gain.setValueAtTime(0, audio.ac.currentTime); g.gain.linearRampToValueAtTime(1, audio.ac.currentTime + 1.2);
  s.connect(g); g.connect(audio.musGain); s.start(0, desde % audio.buf.musica.duration);
  audio.fuente = { s, g };
}
function pararMusica(fade = 0.6) {
  if (!audio || !audio.fuente) return;
  const { s, g } = audio.fuente; const t = audio.ac.currentTime;
  try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); s.stop(t + fade + 0.05); } catch (_) { /* ya paró */ }
  audio.fuente = null;
}

// ---------- utilidades de dibujo ----------
function cover(ctx, im, x, y, w, h, zoom = 1, fx = 0.5, fy = 0.5) {
  if (!im) return;
  const r = Math.max(w / im.width, h / im.height) * zoom, iw = im.width * r, ih = im.height * r;
  ctx.drawImage(im, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih);
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function grad(ctx, y0, y1, c0, c1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
function texto(ctx, s, x, y, o = {}) {
  const { size = 60, font = TX, peso = 700, color = '#fff', align = 'left', alpha = 1, sombra = true, max = W - 140, lh = 1.0 } = o;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `${peso} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if (sombra) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4; }
  const lineas = []; let l = '';
  for (const p of String(s).split(' ')) { const pr = l ? l + ' ' + p : p; if (ctx.measureText(pr).width > max && l) { lineas.push(l); l = p; } else l = pr; }
  lineas.push(l);
  lineas.forEach((ln, i) => ctx.fillText(ln, x, y + i * size * lh));
  ctx.restore();
  return lineas.length;
}
// texto que entra (sube y aparece) a partir de t0
function entra(ctx, t, t0, s, x, y, o = {}) {
  const k = ease((t - t0) / 0.5); if (k <= 0) return 0;
  return texto(ctx, s, x, y + (1 - k) * 50, { ...o, alpha: (o.alpha ?? 1) * k });
}
function pinta(ctx, t, t0, s, x, y, o = {}) { // número/palabra que "rebota"
  const k = spring((t - t0) / 0.55); if (t < t0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); texto(ctx, s, 0, 0, { ...o, alpha: cl((t - t0) / 0.15) }); ctx.restore();
}
function cuenta(t, t0, valor, dur = 1.4) { return valor * ease((t - t0) / dur); }
function marcaAgua(ctx) {
  ctx.save(); ctx.globalAlpha = 0.9;
  texto(ctx, '@ricknomada', 70, H - 70, { size: 40, font: TIT, peso: 900, color: NAR });
  texto(ctx, 'ricknomada.com/wrapped', W - 70, H - 70, { size: 30, peso: 600, color: 'rgba(255,255,255,.75)', align: 'right' });
  ctx.restore();
}
let ruido = null;
function grano(ctx, t) {
  if (!ruido) {
    ruido = document.createElement('canvas'); ruido.width = ruido.height = 256;
    const c = ruido.getContext('2d'), d = c.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 18; }
    c.putImageData(d, 0, 0);
  }
  const ox = Math.floor(rnd(Math.floor(t * 12)) * 256), oy = Math.floor(rnd(Math.floor(t * 12) + 7) * 256);
  ctx.save(); ctx.globalCompositeOperation = 'overlay';
  for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) ctx.drawImage(ruido, x, y);
  ctx.restore();
}
function vineta(ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function fondoFoto(ctx, im, t, dur, o = {}) {
  const { osc = 0.55, dir = 1 } = o;
  if (im) { const z = 1.08 + 0.1 * (t / dur); cover(ctx, im, 0, 0, W, H, z, 0.5 + 0.06 * dir * (t / dur), 0.45); }
  else { ctx.fillStyle = grad(ctx, 0, H, '#ffb36b', '#2b2140'); ctx.fillRect(0, 0, W, H); montanasDibujo(ctx); }
  ctx.fillStyle = grad(ctx, 0, H, `rgba(10,15,21,${osc * 0.4})`, `rgba(10,15,21,${Math.min(0.97, osc + 0.35)})`); ctx.fillRect(0, 0, W, H);
}
function montanasDibujo(ctx, y0 = 0.62) {
  for (const [c, b, s] of [['#3d3355', y0, 1], ['#2a2440', y0 + 0.1, 2], ['#121a24', y0 + 0.2, 3]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H * b - Math.abs(Math.sin(x / 160 + s * 3)) * 220 - Math.abs(Math.sin(x / 57 + s)) * 50);
    ctx.lineTo(W, H); ctx.fill();
  }
}
function fotoCirculo(ctx, im, x, y, r, borde = 8) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r + borde, 0, 7); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 20; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  if (im) cover(ctx, im, x - r, y - r, 2 * r, 2 * r); else { ctx.fillStyle = grad(ctx, y - r, y + r, '#ffb36b', '#2b2140'); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.restore();
}
function polaroid(ctx, im, cx, cy, w, h, rot, etiqueta) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-w / 2 - 18, -h / 2 - 18, w + 36, h + 110); ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  if (im) cover(ctx, im, -w / 2, -h / 2, w, h); else { ctx.fillStyle = grad(ctx, -h / 2, h / 2, '#ffb36b', '#2b2140'); ctx.fillRect(-w / 2, -h / 2, w, h); }
  ctx.restore();
  if (etiqueta) texto(ctx, etiqueta, 0, h / 2 + 68, { size: 40, font: TIT, peso: 900, color: '#1a1f27', align: 'center', sombra: false, max: w });
  ctx.restore();
}

// ---------- mapa real (OpenTopoMap) ----------
const proy = (lat, lon, z) => { const n = 256 * Math.pow(2, z), s = Math.sin(lat * Math.PI / 180);
  return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
async function tiles(z, x0, y0, x1, y1) {
  const L = [], sub = 'abc';
  for (let x = Math.floor(x0 / 256); x <= Math.floor(x1 / 256); x++) for (let y = Math.floor(y0 / 256); y <= Math.floor(y1 / 256); y++) {
    if (y < 0 || y >= Math.pow(2, z)) continue;
    const xx = ((x % Math.pow(2, z)) + Math.pow(2, z)) % Math.pow(2, z);
    L.push(img(`https://${sub[(x + y) % 3]}.tile.opentopomap.org/${z}/${xx}/${y}.png`).then(im => ({ x, y, im })));
  }
  return Promise.all(L);
}
async function prepararMapa(puntos) {
  const lats = puntos.map(p => p.lat), lons = puntos.map(p => p.lon);
  const vista = async (pts, maxZ) => {
    const la0 = Math.min(...pts.map(p => p.lat)), la1 = Math.max(...pts.map(p => p.lat)), lo0 = Math.min(...pts.map(p => p.lon)), lo1 = Math.max(...pts.map(p => p.lon));
    let z = maxZ;
    // el mapa se dibuja al doble de tamaño (para que se lea en 1080 px)
    for (; z > 3; z--) { const [a, b] = proy(la1, lo0, z), [c, d] = proy(la0, lo1, z); if ((c - a) * 2 < W * 0.62 && (d - b) * 2 < H * 0.42) break; }
    const [cx, cy] = proy((la0 + la1) / 2, (lo0 + lo1) / 2, z);
    const ts = await tiles(z, cx - W / 4 - 256, cy - H / 4 - 256, cx + W / 4 + 256, cy + H / 4 + 256);
    return { z, cx, cy, ts };
  };
  // grupo principal: el que tiene más cumbres a menos de 150 km
  let grupo = puntos;
  if (puntos.length > 1) {
    const d = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180)) * 111;
    grupo = puntos.map(p => puntos.filter(q => d(p, q) < 150)).sort((a, b) => b.length - a.length)[0];
  }
  const general = await vista(puntos, 12);
  const cerca = grupo.length < puntos.length || general.z < 9 ? await vista(grupo, 13) : null;
  return { general, cerca, lats, lons };
}
function dibujarTiles(ctx, v, cx, cy, escala, alpha = 1) {
  // cx,cy en coordenadas de mundo del zoom v.z; escala = px de pantalla por px de mundo
  ctx.save(); ctx.globalAlpha = alpha;
  for (const t of v.ts) {
    if (!t.im) continue;
    const x = W / 2 + (t.x * 256 - cx) * escala, y = H / 2 + (t.y * 256 - cy) * escala;
    ctx.drawImage(t.im, x, y, 256 * escala + 1, 256 * escala + 1);
  }
  ctx.restore();
}

// ---------- las historias ----------
function construir(D, F) {
  // D = datos, F = fotos {id: Image}
  const fotoDe = c => F[c.id] || null;
  const conFoto = D.cumbres.filter(c => F[c.id]);
  const portada = D.masAlta && F[D.masAlta.id] ? F[D.masAlta.id] : (conFoto[0] ? F[conFoto[0].id] : null);
  const S = [];

  // 1. Portada: collage de polaroids
  S.push({ dur: 4.6, sfx: [['whoosh', 0.05]], dibujar(ctx, t) {
    ctx.fillStyle = grad(ctx, 0, H, '#2b1a3a', '#0b1118'); ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.7, 380, 50, W * 0.7, 380, 900); g.addColorStop(0, 'rgba(255,122,69,.55)'); g.addColorStop(1, 'rgba(255,122,69,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const fs = (conFoto.length ? conFoto : D.cumbres).slice(0, 5);
    fs.forEach((c, i) => {
      const k = spring((t - 0.15 - i * 0.18) / 0.8); if (t < 0.15 + i * 0.18) return;
      const ang = (i - (fs.length - 1) / 2) * 0.16 + (rnd(i) - 0.5) * 0.1;
      const x = W / 2 + (i - (fs.length - 1) / 2) * 150, y = 640 + Math.abs(i - (fs.length - 1) / 2) * 40;
      polaroid(ctx, fotoDe(c), x, y + (1 - k) * 1100, 430, 520, ang * k + (1 - k) * 0.6, c.nombre.length < 20 ? c.nombre : '');
    });
    entra(ctx, t, 1.3, `SENDERISMO WRAPPED ${D.anio}`, 70, 1340, { size: 44, color: NAR, peso: 700 });
    pinta(ctx, t, 1.5, D.alias ? `${D.alias},` : 'Tu', 70, 1470, { size: 140, font: TIT, peso: 900 });
    pinta(ctx, t, 1.7, D.alias ? 'tu año en los cerros' : 'año en los cerros', 70, 1600, { size: 120, font: TIT, peso: 900, max: W - 140 });
  } });

  // 2. Cumbres: número + cuadrícula de fotos
  S.push({ dur: 6, sfx: [['whoosh-short', 0], ['pop', 1.6, .5], ['pop', 2.0, .5], ['pop', 2.4, .5]], dibujar(ctx, t, dur) {
    fondoFoto(ctx, portada, t, dur, { osc: 0.78 });
    entra(ctx, t, 0.15, 'ESTE AÑO SUBISTE', 70, 250, { size: 46, color: NAR });
    texto(ctx, fmt(cuenta(t, 0.3, D.n, 1)), 70, 520, { size: 300, font: TIT, peso: 900 });
    entra(ctx, t, 0.5, D.n === 1 ? 'cumbre' : 'cumbres', 70, 620, { size: 110, font: TIT, peso: 900 });
    if (D.ascensos > D.n) entra(ctx, t, 0.9, `en ${D.ascensos} subidas`, 70, 700, { size: 48, color: '#dfe6ea', peso: 600 });
    const fs = D.cumbres.slice(0, 9), col = 3, tam = 300, gap = 30, x0 = (W - col * tam - (col - 1) * gap) / 2;
    fs.forEach((c, i) => {
      const t0 = 1.3 + i * 0.16, k = spring((t - t0) / 0.6); if (t < t0) return;
      const x = x0 + (i % col) * (tam + gap), y = 800 + Math.floor(i / col) * (tam + 70);
      ctx.save(); ctx.translate(x + tam / 2, y + tam / 2); ctx.scale(k, k); ctx.rotate((rnd(i + 3) - 0.5) * 0.08);
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; rr(ctx, -tam / 2, -tam / 2, tam, tam, 26); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.save(); rr(ctx, -tam / 2 + 6, -tam / 2 + 6, tam - 12, tam - 12, 22); ctx.clip();
      const im = fotoDe(c); if (im) cover(ctx, im, -tam / 2, -tam / 2, tam, tam); else { ctx.fillStyle = grad(ctx, -tam / 2, tam / 2, '#ffb36b', '#2b2140'); ctx.fillRect(-tam / 2, -tam / 2, tam, tam); }
      ctx.fillStyle = grad(ctx, 0, tam / 2, 'rgba(0,0,0,0)', 'rgba(0,0,0,.75)'); ctx.fillRect(-tam / 2, 0, tam, tam / 2);
      texto(ctx, c.nombre, -tam / 2 + 18, tam / 2 - 50, { size: 34, font: TIT, peso: 900, max: tam - 30, lh: 0.95 });
      texto(ctx, fmt(c.altura) + ' m', -tam / 2 + 18, tam / 2 - 16, { size: 26, color: '#ffd0bd', peso: 700 });
      ctx.restore(); ctx.restore();
    });
    if (D.n > 9) entra(ctx, t, 3, `+ ${D.n - 9} más`, W / 2, 1830, { size: 50, align: 'center', font: TIT, peso: 900 });
  } });

  // 3. Desnivel: siluetas de TUS cumbres, cada una a su altura
  S.push({ dur: 6.5, sfx: [['whoosh', 0], ['sparkle', 1.9, .6]], dibujar(ctx, t) {
    const cielo = ctx.createLinearGradient(0, 0, 0, H); cielo.addColorStop(0, '#1b2a4a'); cielo.addColorStop(0.55, '#e0794a'); cielo.addColorStop(1, '#f3b36d');
    ctx.fillStyle = cielo; ctx.fillRect(0, 0, W, H);
    const sol = ctx.createRadialGradient(W * 0.72, 1080, 10, W * 0.72, 1080, 420); sol.addColorStop(0, 'rgba(255,236,190,.95)'); sol.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = sol; ctx.fillRect(0, 0, W, H);
    entra(ctx, t, 0.1, 'METROS DE DESNIVEL QUE SUBISTE', 70, 230, { size: 44, color: '#ffe2cf' });
    texto(ctx, fmt(cuenta(t, 0.25, D.desnivel, 1.6)) + (D.aprox ? '' : ''), 70, 470, { size: 250, font: TIT, peso: 900 });
    entra(ctx, t, 0.6, `metros para arriba${D.aprox ? ' (aprox.)' : ''}`, 70, 560, { size: 70, font: TIT, peso: 900 });
    const cs = [...D.cumbres].sort((a, b) => a.orden - b.orden).slice(0, 8);
    const maxA = Math.max(...cs.map(c => c.altura), 1), base = H - 140, alto = 820, n = cs.length;
    const paso = W / (n + 0.6);
    cs.forEach((c, i) => {
      const t0 = 0.8 + i * 0.22, k = ease((t - t0) / 0.9); if (k <= 0) return;
      const x = paso * (i + 0.8), h = (0.25 + 0.75 * c.altura / maxA) * alto * k, ancho = paso * 1.15;
      const col = `hsl(${250 - i * 8}, 28%, ${16 + i * 3}%)`;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - ancho, base + 10); ctx.lineTo(x - ancho * 0.18, base - h * 0.82); ctx.lineTo(x, base - h); ctx.lineTo(x + ancho * 0.25, base - h * 0.86); ctx.lineTo(x + ancho, base + 10); ctx.fill();
      // nieve/roca en la punta
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(x - ancho * 0.18, base - h * 0.82); ctx.lineTo(x, base - h); ctx.lineTo(x + ancho * 0.25, base - h * 0.86); ctx.lineTo(x + 6, base - h * 0.9); ctx.fill();
      if (k > 0.85) {
        const a = cl((t - t0 - 0.7) / 0.3);
        ctx.save(); ctx.globalAlpha = a;
        fotoCirculo(ctx, fotoDe(c), x, base - h - 70, 44, 6);
        texto(ctx, fmt(c.altura) + ' m', x, base - h - 135, { size: 34, font: TIT, peso: 900, align: 'center' });
        ctx.restore();
      }
    });
    ctx.fillStyle = '#0b1118'; ctx.fillRect(0, base, W, H - base);
  } });

  // 4. Km y horas (solo si hubo archivos GPS)
  if (D.km > 1) S.push({ dur: 4.5, sfx: [['whoosh-short', 0]], dibujar(ctx, t, dur) {
    fondoFoto(ctx, F[(conFoto[1] || conFoto[0] || {}).id], t, dur, { osc: 0.7, dir: -1 });
    entra(ctx, t, 0.1, 'CON TUS ARCHIVOS GPS', 70, 1180, { size: 44, color: NAR });
    texto(ctx, fmt(cuenta(t, 0.2, D.km, 1.2)) + ' km', 70, 1420, { size: 240, font: TIT, peso: 900 });
    if (D.horas > 1) entra(ctx, t, 0.6, `${fmt(D.horas)} horas en el monte`, 70, 1530, { size: 70, font: TIT, peso: 900 });
  } });

  // 5. Cumbre más alta: tu foto a pantalla completa
  if (D.masAlta) S.push({ dur: 5.2, sfx: [['whoosh', 0], ['impact-bass-1', 0.55, .55]], dibujar(ctx, t, dur) {
    fondoFoto(ctx, F[D.masAlta.id], t, dur, { osc: 0.5 });
    entra(ctx, t, 0.15, 'TU CUMBRE MÁS ALTA', 70, 1300, { size: 46, color: NAR });
    const lineas = entra(ctx, t, 0.3, D.masAlta.nombre, 70, 1410, { size: 110, font: TIT, peso: 900 });
    const y = 1410 + Math.max(1, lineas) * 110 + 150;
    texto(ctx, fmt(cuenta(t, 0.55, D.masAlta.altura, 1.3)) + ' m', 70, y, { size: 220, font: TIT, peso: 900, color: '#ffd166' });
    entra(ctx, t, 1.1, [D.masAlta.cerro, D.masAlta.estado].filter(Boolean).join(' · '), 70, y + 70, { size: 44, color: '#e6ebee', peso: 600 });
    if (D.masAlta.credito) texto(ctx, 'Foto: ' + D.masAlta.credito, 70, 175, { size: 22, color: 'rgba(255,255,255,.7)', peso: 400, max: W - 140 });
  } });

  // 6. Tu año: tus fotos acomodadas en su mes
  if (D.mesTop >= 0) S.push({ dur: 6.5, sfx: [['whoosh-short', 0], ['chime', 1.8, .5]], dibujar(ctx, t) {
    ctx.fillStyle = grad(ctx, 0, H, '#24183a', '#0b1118'); ctx.fillRect(0, 0, W, H);
    entra(ctx, t, 0.1, 'TU AÑO EN LOS CERROS', 70, 210, { size: 44, color: NAR });
    entra(ctx, t, 0.25, `Tu mes más cerrero fue ${MESES_L[D.mesTop]}`, 70, 320, { size: 96, font: TIT, peso: 900 });
    const y0 = 520, fila = 108;
    for (let m = 0; m < 12; m++) {
      const y = y0 + m * fila, k = ease((t - 0.4 - m * 0.06) / 0.4); if (k <= 0) continue;
      ctx.save(); ctx.globalAlpha = k;
      const top = m === D.mesTop;
      if (top) { const p = 0.5 + 0.5 * Math.sin(t * 5); rr(ctx, 50, y - 70, W - 100, 96, 48); ctx.fillStyle = `rgba(255,122,69,${0.18 + 0.12 * p})`; ctx.fill(); }
      texto(ctx, MESES[m].toUpperCase(), 80, y, { size: 52, font: TIT, peso: 900, color: top ? '#ffd166' : 'rgba(255,255,255,.55)', sombra: false });
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(220, y - 18); ctx.lineTo(W - 70, y - 18); ctx.stroke();
      ctx.restore();
      const del = D.cumbres.filter(c => c.meses.includes(m));
      del.forEach((c, j) => {
        const t0 = 0.9 + m * 0.07 + j * 0.12, kk = spring((t - t0) / 0.5); if (t < t0) return;
        ctx.save(); ctx.translate(290 + j * 120, y - 20); ctx.scale(kk, kk); fotoCirculo(ctx, fotoDe(c), 0, 0, 42, 5); ctx.restore();
        if (j === 0 && del.length === 1) entra(ctx, t, t0 + 0.2, c.nombre, 360, y - 2, { size: 38, peso: 700, max: W - 440, sombra: false });
      });
    }
  } });

  // 7. Momentos: cama de nubes y de noche
  const nub = D.cumbres.filter(c => c.nubes), noc = D.cumbres.filter(c => c.noche);
  if (nub.length || noc.length) S.push({ dur: 5.2, sfx: [['whoosh', 0], ['sparkle', 0.6, .5]], dibujar(ctx, t, dur) {
    const partes = [nub.length && ['☁️', nub.length === 1 ? 'Cama de nubes' : `${nub.length} camas de nubes`, nub], noc.length && ['🌙', noc.length === 1 ? 'De noche o madrugada' : `${noc.length} de noche o madrugada`, noc]].filter(Boolean);
    const alto = H / partes.length;
    partes.forEach(([emo, tit, cs], i) => {
      const y0 = i * alto, k = ease((t - i * 0.35) / 0.6);
      ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, alto); ctx.clip();
      ctx.translate((1 - k) * (i ? -W : W), 0);
      const im = fotoDe(cs[0]);
      if (im) cover(ctx, im, 0, y0, W, alto, 1.08 + 0.08 * t / dur); else { ctx.fillStyle = grad(ctx, y0, y0 + alto, i ? '#1b2a4a' : '#e9e4f0', '#0b1118'); ctx.fillRect(0, y0, W, alto); }
      ctx.fillStyle = grad(ctx, y0, y0 + alto, 'rgba(10,15,21,.1)', 'rgba(10,15,21,.85)'); ctx.fillRect(0, y0, W, alto);
      const yb = y0 + alto - (i === partes.length - 1 ? 170 : 60);
      texto(ctx, emo, 70, yb - 200, { size: 110, sombra: false });
      texto(ctx, tit, 70, yb - 80, { size: 90, font: TIT, peso: 900 });
      texto(ctx, cs.map(c => c.nombre).slice(0, 3).join(' · '), 70, yb - 20, { size: 40, peso: 600, color: '#e6ebee' });
      ctx.restore();
    });
  } });

  // 8. Tu lugar favorito / con quién
  if (D.fav && (D.fav.veces > 1 || D.compania)) S.push({ dur: 5, sfx: [['whoosh-short', 0]], dibujar(ctx, t, dur) {
    fondoFoto(ctx, F[D.fav.id], t, dur, { osc: 0.6, dir: -1 });
    entra(ctx, t, 0.1, 'TU LUGAR FAVORITO', 70, 1250, { size: 46, color: NAR });
    entra(ctx, t, 0.25, D.fav.lugar, 70, 1370, { size: 110, font: TIT, peso: 900 });
    if (D.fav.veces > 1) texto(ctx, `${fmt(cuenta(t, 0.5, D.fav.veces, 0.8))} subidas`, 70, 1560, { size: 150, font: TIT, peso: 900, color: '#ffd166' });
    if (D.compania) entra(ctx, t, 1.0, `Casi siempre con: ${D.compania}`, 70, 1660, { size: 50, peso: 600 });
  } });

  // 9. Mapa real
  S.push({ dur: 7.5, mapa: true, sfx: [['whoosh', 0], ['pop', 1.2, .45], ['pop', 1.8, .45], ['pop', 2.4, .45], ['riser', 5.7, .5, 8.2]], dibujar(ctx, t) {
    ctx.fillStyle = '#d9d3c4'; ctx.fillRect(0, 0, W, H);
    const M = D._mapa;
    if (M) {
      const g = M.general, c = M.cerca;
      // 0–2.6 s vista general; 2.6–4.2 s zoom al grupo principal
      const kz = c ? easeIO((t - 2.6) / 1.6) : 0;
      const centro = (lat, lon) => proy(lat, lon, 0);
      const [gx0, gy0] = [g.cx / Math.pow(2, g.z), g.cy / Math.pow(2, g.z)];
      const [cx0, cy0] = c ? [c.cx / Math.pow(2, c.z), c.cy / Math.pow(2, c.z)] : [gx0, gy0];
      const zoomG = g.z + Math.log2(2) + 0.08 * cl(t / 2.6), zoomC = c ? c.z + 1 : zoomG;
      const zoom = zoomG + (zoomC - zoomG) * kz;
      const mx = gx0 + (cx0 - gx0) * kz, my = gy0 + (cy0 - gy0) * kz; // centro en mundo z0
      const pinta = v => { const esc = Math.pow(2, zoom - v.z); dibujarTiles(ctx, v, mx * Math.pow(2, v.z), my * Math.pow(2, v.z), esc); };
      pinta(g); if (c && kz > 0) { ctx.save(); ctx.globalAlpha = kz; pinta(c); ctx.restore(); }
      ctx.fillStyle = 'rgba(10,15,21,.18)'; ctx.fillRect(0, 0, W, H);
      const aPant = (lat, lon) => { const [x, y] = centro(lat, lon); const e = Math.pow(2, zoom); return [W / 2 + (x - mx) * e, H / 2 + (y - my) * e]; };
      // línea en orden cronológico
      const orden = [...D.cumbres].sort((a, b) => a.orden - b.orden);
      const kl = ease((t - 0.8) / 2.2);
      if (orden.length > 1 && kl > 0) {
        ctx.save(); ctx.strokeStyle = NAR; ctx.lineWidth = 8; ctx.setLineDash([22, 16]); ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 8;
        ctx.beginPath(); const tot = orden.length - 1, hasta = kl * tot;
        orden.forEach((c2, i) => { if (i > Math.ceil(hasta)) return; const [x, y] = aPant(c2.lat, c2.lon);
          if (i === 0) ctx.moveTo(x, y); else if (i <= hasta) ctx.lineTo(x, y); else { const [px, py] = aPant(orden[i - 1].lat, orden[i - 1].lon), f = hasta - (i - 1); ctx.lineTo(px + (x - px) * f, py + (y - py) * f); } });
        ctx.stroke(); ctx.restore();
      }
      orden.forEach((c2, i) => {
        const t0 = 0.8 + i * (2.2 / Math.max(1, orden.length)), k = spring((t - t0) / 0.5); if (t < t0) return;
        const [x, y] = aPant(c2.lat, c2.lon);
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-16, -40); ctx.lineTo(0, 0); ctx.lineTo(16, -40); ctx.fill();
        fotoCirculo(ctx, fotoDe(c2), 0, -78, 44, 6);
        ctx.restore();
      });
    } else montanasDibujo(ctx, 0.5);
    ctx.fillStyle = grad(ctx, 0, 420, 'rgba(10,15,21,.85)', 'rgba(10,15,21,0)'); ctx.fillRect(0, 0, W, 420);
    ctx.fillStyle = grad(ctx, H - 520, H, 'rgba(10,15,21,0)', 'rgba(10,15,21,.9)'); ctx.fillRect(0, H - 520, W, 520);
    entra(ctx, t, 0.1, `TU MAPA ${D.anio}`, 70, 200, { size: 46, color: NAR });
    entra(ctx, t, 0.25, D.estados > 1 ? `${D.n} cumbres en ${D.estados} estados` : `${D.n} cumbre${D.n === 1 ? '' : 's'}${D.estado1 ? ' en ' + D.estado1 : ''}`, 70, 300, { size: 84, font: TIT, peso: 900 });
    texto(ctx, '© OpenTopoMap (CC-BY-SA) · © colaboradores de OpenStreetMap', 70, H - 150, { size: 22, peso: 400, color: 'rgba(255,255,255,.7)', sombra: false });
  } });

  // 10. Tipo de senderista
  S.push({ dur: 6, sfx: [['impact-bass-1', 0.5, .8]], dibujar(ctx, t, dur) {
    ctx.fillStyle = '#0b1118'; ctx.fillRect(0, 0, W, H);
    const fs = conFoto.length ? conFoto : D.cumbres; const col = 3, tam = W / col;
    ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(0, -120 * (t / dur));
    for (let i = 0; i < 18; i++) { const c = fs[i % fs.length]; const im = c ? fotoDe(c) : null; const x = (i % col) * tam, y = Math.floor(i / col) * tam;
      ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, tam - 6, tam - 6); ctx.clip(); if (im) cover(ctx, im, x, y, tam, tam); else { ctx.fillStyle = '#2b2140'; ctx.fillRect(x, y, tam, tam); } ctx.restore(); }
    ctx.restore();
    ctx.fillStyle = grad(ctx, 0, H, 'rgba(217,80,31,.55)', 'rgba(11,17,24,.96)'); ctx.fillRect(0, 0, W, H);
    // insignia
    const k = spring((t - 0.5) / 0.7);
    if (t > 0.5) {
      ctx.save(); ctx.translate(W / 2, 640); ctx.scale(k, k); ctx.rotate((1 - k) * -0.6);
      ctx.beginPath(); ctx.arc(0, 0, 230, 0, 7); ctx.fillStyle = '#f4efe4'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 50; ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.beginPath(); ctx.arc(0, 0, 200, 0, 7); ctx.strokeStyle = NAR; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = '#121a24'; ctx.beginPath(); ctx.moveTo(-150, 80); ctx.lineTo(-40, -90); ctx.lineTo(10, -20); ctx.lineTo(50, -70); ctx.lineTo(150, 80); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-40, -90); ctx.lineTo(-62, -56); ctx.lineTo(-30, -62); ctx.lineTo(-18, -55); ctx.fill();
      texto(ctx, String(D.anio), 0, 150, { size: 64, font: TIT, peso: 900, color: NAR, align: 'center', sombra: false });
      ctx.restore();
      // destellos
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 260 + 160 * ease((t - 0.5) / 0.8); ctx.fillStyle = `rgba(255,209,102,${cl(1.6 - (t - 0.5))})`; ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * r, 640 + Math.sin(a) * r, 8, 0, 7); ctx.fill(); }
    }
    entra(ctx, t, 1.0, 'TU TIPO DE SENDERISTA', W / 2, 1060, { size: 46, color: NAR, align: 'center' });
    pinta(ctx, t, 1.15, D.apodo, W / 2, 1220, { size: 130, font: TIT, peso: 900, align: 'center', max: W - 120 });
    entra(ctx, t, 1.6, D.apodoTx, W / 2, 1500, { size: 50, peso: 600, align: 'center', color: '#e6ebee', max: W - 180, lh: 1.15 });
  } });

  // 11. Resumen (la tarjeta)
  S.push({ dur: 6, sfx: [['chime', 0.2, .6]], dibujar(ctx, t) { tarjeta(ctx, D, F, portada, t); } });
  return S;
}

function tarjeta(ctx, D, F, portada, t = 99) {
  const FH = 960;
  ctx.fillStyle = '#121a24'; ctx.fillRect(0, 0, W, H);
  if (portada) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, FH); ctx.clip(); cover(ctx, portada, 0, 0, W, FH, 1.04 - 0.04 * ease(t / 6)); ctx.restore(); } else { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, FH); ctx.clip(); ctx.fillStyle = grad(ctx, 0, FH, '#ffb36b', '#2b2140'); ctx.fillRect(0, 0, W, FH); montanasDibujo(ctx, 0.3); ctx.restore(); }
  ctx.fillStyle = grad(ctx, FH * 0.4, FH, 'rgba(18,26,36,0)', 'rgba(18,26,36,1)'); ctx.fillRect(0, 0, W, FH);
  ctx.fillStyle = grad(ctx, 0, 260, 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)'); ctx.fillRect(0, 0, W, 260);
  entra(ctx, t, 0, 'SENDERISMO WRAPPED ' + D.anio, 70, 110, { size: 44, font: TIT, peso: 900, color: NAR });
  if (D.masAlta) entra(ctx, t, 0.1, '📍 ' + D.masAlta.nombre, 70, 165, { size: 32, peso: 600 });
  entra(ctx, t, 0.2, (D.alias ? D.alias + ', este' : 'Este') + ' año fuiste', 70, FH + 20, { size: 38, peso: 600, color: CREMA });
  ctx.font = `900 96px ${TIT}`; const tam = ctx.measureText(D.apodo).width > W - 140 ? 84 : 96;
  const lin = entra(ctx, t, 0.3, D.apodo, 70, FH + 115, { size: tam, font: TIT, peso: 900, color: CREMA }) || 1;
  const filas = [[fmt(D.desnivel) + ' m', 'de desnivel'], [fmt(D.n), D.n === 1 ? 'cumbre' : 'cumbres'], [D.masAlta ? fmt(D.masAlta.altura) + ' m' : '-', 'cumbre más alta'],
    D.km > 1 ? [fmt(D.km) + ' km', 'caminados'] : [`${D.estados || 1}`, D.estados === 1 ? 'estado' : 'estados']];
  let y = FH + 300 + (lin - 1) * tam;
  filas.forEach(([g, p], i) => {
    const x = i % 2 ? 580 : 70; if (i === 2) y += 175;
    entra(ctx, t, 0.45 + i * 0.12, g, x, y, { size: 86, font: TIT, peso: 900, color: NAR });
    entra(ctx, t, 0.5 + i * 0.12, p, x, y + 44, { size: 30, peso: 600, color: '#c9d6cf' });
  });
  y += 150;
  const chips = [D.nubes ? `☁️ ${D.nubes} cama${D.nubes === 1 ? '' : 's'} de nubes` : '', D.noche ? `🌙 ${D.noche} de noche` : '', D.comunidad && D.comunidad.total >= 30 && D.comunidad.top <= 50 ? `🏆 top ${D.comunidad.top}%` : ''].filter(Boolean);
  if (chips.length) {
    ctx.save(); ctx.globalAlpha = ease((t - 1) / 0.5); ctx.fillStyle = '#1d2733'; rr(ctx, 70, y - 58, W - 140, 104, 24); ctx.fill(); ctx.restore();
    entra(ctx, t, 1, chips.join('   '), 100, y + 6, { size: 34, peso: 700, color: CREMA, max: W - 200 });
  }
  texto(ctx, '@ricknomada', 70, H - 110, { size: 54, font: TIT, peso: 900, color: NAR });
  texto(ctx, 'Haz el tuyo en ricknomada.com/wrapped', 70, H - 62, { size: 30, peso: 600, color: '#9fb3a8' });
  if (D.masAlta && D.masAlta.credito && portada && !D.masAlta.propiaFoto) texto(ctx, 'Foto: ' + D.masAlta.credito, 70, FH - 24, { size: 20, peso: 400, color: 'rgba(255,255,255,.65)', sombra: false });
}

// ---------- reproductor ----------
function dibujarCuadro(ctx, S, i, t) {
  ctx.save(); ctx.clearRect(0, 0, W, H);
  S[i].dibujar(ctx, t, S[i].dur);
  if (i !== S.length - 1) { vineta(ctx); marcaAgua(ctx); }
  grano(ctx, t + i * 10);
  // transición: destello al inicio de cada historia
  if (t < 0.18 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - t / 0.18)})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function programarSfx(S, i, retraso = 0) {
  for (const [k, cuando, vol = .7, desde = 0] of S[i].sfx || []) sonar(k, Math.max(0, cuando + retraso), vol, desde + Math.max(0, -(cuando + retraso)));
}

async function preparar(D, fotosSrc) {
  try { await Promise.all([document.fonts.load(`900 100px ${TIT}`), document.fonts.load(`700 40px ${TX}`), document.fonts.load(`600 40px ${TX}`)]); } catch (_) { /* fuentes de respaldo */ }
  const F = {};
  await Promise.all(Object.entries(fotosSrc).map(async ([id, src]) => { F[id] = await img(src); }));
  for (const id in F) if (!F[id]) delete F[id];
  try { if (D.cumbres.length) D._mapa = await prepararMapa(D.cumbres); } catch (_) { D._mapa = null; }
  return construir(D, F);
}

// Reproduce en un canvas visible. Devuelve controles.
function reproducir(canvas, S, { alTerminar, alCambiar } = {}) {
  const ctx = canvas.getContext('2d');
  let i = 0, t0 = performance.now(), pausa = false, tPausa = 0, raf = 0, vivo = true;
  const ir = k => { i = Math.max(0, Math.min(S.length - 1, k)); t0 = performance.now(); if (!audio?.mudo) programarSfx(S, i); alCambiar && alCambiar(i); };
  const paso = () => {
    if (!vivo) return;
    const t = pausa ? tPausa : (performance.now() - t0) / 1000;
    if (!pausa && t >= S[i].dur) { if (i < S.length - 1) ir(i + 1); else { vivo = false; alTerminar && alTerminar(); return; } }
    dibujarCuadro(ctx, S, i, Math.min(pausa ? tPausa : (performance.now() - t0) / 1000, S[i].dur));
    alCambiar && alCambiar(i, Math.min(1, (pausa ? tPausa : (performance.now() - t0) / 1000) / S[i].dur));
    raf = requestAnimationFrame(paso);
  };
  if (audio && !audio.mudo) { audio.ac.resume(); musica(0); }
  ir(0); paso();
  return {
    sig: () => { if (i < S.length - 1) ir(i + 1); else { vivo = false; cancelAnimationFrame(raf); alTerminar && alTerminar(); } },
    ant: () => ir(i - 1),
    pausar: p => { if (p && !pausa) { pausa = true; tPausa = (performance.now() - t0) / 1000; } else if (!p && pausa) { pausa = false; t0 = performance.now() - tPausa * 1000; } },
    actual: () => i,
    parar: () => { vivo = false; cancelAnimationFrame(raf); pararMusica(); },
    mudo: m => { if (!audio) return; audio.mudo = m; audio.master.gain.value = m ? 0 : 1; if (!m && !audio.fuente) musica(0); },
  };
}

// Imagen PNG de una historia (en su estado final)
async function imagen(S, i) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  dibujarCuadro(c.getContext('2d'), S, i, S[i].dur - 0.01);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
function miniatura(S, i, ancho = 216) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  dibujarCuadro(c.getContext('2d'), S, i, S[i].dur - 0.01);
  const m = document.createElement('canvas'); m.width = ancho; m.height = Math.round(ancho * H / W);
  m.getContext('2d').drawImage(c, 0, 0, m.width, m.height); return m;
}

// Video completo con música y efectos (se graba en tiempo real)
async function video(S, alProgreso) {
  const tipos = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc3.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const tipo = tipos.find(x => window.MediaRecorder && MediaRecorder.isTypeSupported(x));
  if (!tipo) throw new Error('Tu navegador no puede grabar video');
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  const flujo = c.captureStream(FPS);
  await prepararAudio();
  let destino = null;
  if (audio) { await audio.ac.resume(); destino = audio.ac.createMediaStreamDestination(); audio.master.connect(destino); destino.stream.getAudioTracks().forEach(tr => flujo.addTrack(tr)); }
  const antesMudo = audio?.mudo; if (audio) { audio.master.gain.value = 1; audio.mudo = false; }
  const rec = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 6_000_000 });
  const partes = []; rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const total = S.reduce((s, x) => s + x.dur, 0);
  const fin = new Promise(ok => { rec.onstop = ok; });
  rec.start(500);
  if (audio) musica(0);
  let i = 0, ini = performance.now(), acum = 0;
  programarSfx(S, 0);
  await new Promise(ok => {
    const paso = () => {
      let t = (performance.now() - ini) / 1000 - acum;
      if (t >= S[i].dur) { acum += S[i].dur; i++; if (i >= S.length) return ok(); t = 0; programarSfx(S, i); }
      dibujarCuadro(ctx, S, i, t);
      alProgreso && alProgreso((acum + t) / total);
      requestAnimationFrame(paso);
    };
    paso();
  });
  pararMusica(0.3);
  await new Promise(r => setTimeout(r, 400));
  rec.stop(); await fin;
  if (audio && destino) { try { audio.master.disconnect(destino); } catch (_) { /* nada */ } audio.mudo = antesMudo; audio.master.gain.value = antesMudo ? 0 : 1; }
  return new Blob(partes, { type: tipo.split(';')[0] });
}

window.RNH = { preparar, prepararAudio, reproducir, imagen, miniatura, video, W, H, dibujar: (canvas, S, i, t) => dibujarCuadro(canvas.getContext('2d'), S, i, t ?? S[i].dur - 0.01) };
})();
