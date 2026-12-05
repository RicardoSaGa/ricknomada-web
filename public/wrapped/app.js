(function () {
// ===== Configuración (cámbiala aquí) =====
const URL_PUBLICA = 'ricknomada.com/wrapped';   // lo que sale impreso en la tarjeta
const WHATSAPP = '528124430038';
const EVEREST = 8849;

// ===== Estado =====
let cerros = [];
const elegidos = new Set();
const nubes = new Set();
const fotosUsuario = {}; // id -> objectURL (se queda en el cel)
let ultimoResultado = null;

const $ = s => document.querySelector(s);
const fmt = n => n.toLocaleString('es-MX');

function ir(id) {
  document.querySelectorAll('.pantalla').forEach(p => p.classList.toggle('activa', p.id === id));
  scrollTo(0, 0);
}
document.querySelectorAll('[data-ir]').forEach(d => d.addEventListener('click', () => ir(d.dataset.ir)));

// ===== Cargar datos =====
fetch('/wrapped/cerros-nl.json').then(r => r.json()).then(data => { cerros = data.cerros; pintarLista(); });
fetch('/api/stats').then(r => r.json()).then(s => {
  if (s.total > 0) $('#contador').textContent = `${fmt(s.total)} senderistas ya armaron el suyo`;
});

// ===== Lista de cerros =====
function pintarLista() {
  const q = $('#buscar').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const ul = $('#lista');
  ul.innerHTML = '';
  for (const c of cerros) {
    const n = c.nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (q && !n.includes(q)) continue;
    const sel = elegidos.has(c.id);
    const li = document.createElement('li');
    li.className = sel ? 'sel' : '';
    li.innerHTML = `
      <label><input type="checkbox" ${sel ? 'checked' : ''}>
        <span>${c.nombre} ${c.icono ? '<span class="ico">ICÓNICO</span>' : ''}
        <span class="alt">${c.altura ? fmt(c.altura) + ' m' : ''}${c.municipio ? ' · ' + c.municipio : ''}</span></span>
      </label>
      <button class="mini nube ${nubes.has(c.id) ? 'on' : ''}" title="Cama de nubes" ${sel ? '' : 'disabled'}>☁️</button>
      <button class="mini foto ${fotosUsuario[c.id] ? 'on' : ''}" title="Tu foto" ${sel ? '' : 'disabled'}>📷</button>`;
    li.querySelector('input').onchange = e => {
      e.target.checked ? elegidos.add(c.id) : (elegidos.delete(c.id), nubes.delete(c.id));
      pintarLista();
    };
    li.querySelector('.nube').onclick = () => { nubes.has(c.id) ? nubes.delete(c.id) : nubes.add(c.id); pintarLista(); };
    li.querySelector('.foto').onclick = () => elegirFoto(c.id);
    ul.appendChild(li);
  }
  $('#elegidos').textContent = `${elegidos.size} cerro${elegidos.size === 1 ? '' : 's'} · ☁️ ${nubes.size}`;
  $('#verWrapped').disabled = elegidos.size === 0;
}
$('#buscar').oninput = pintarLista;

function elegirFoto(id) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    if (fotosUsuario[id]) URL.revokeObjectURL(fotosUsuario[id]);
    fotosUsuario[id] = URL.createObjectURL(f);
    pintarLista();
  };
  inp.click();
}

// ===== Cálculos =====
function apodo(st) {
  if (st.nubes >= 3 && st.nubes >= st.n / 2) return 'Cazador de Camas de Nubes';
  if (st.ids.includes('potosi') && st.n >= 5) return 'Conquistador del Potosí';
  if (st.n >= 15) return 'Leyenda de la Sierra Madre';
  if (st.n >= 8) return 'Cabra de la Sierra Madre';
  if (st.n >= 4) return 'Explorador de Fin de Semana';
  if (st.n >= 2) return 'Senderista en Ascenso';
  return 'Dominguero del Chipinque';
}

function calcular() {
  const lista = cerros.filter(c => elegidos.has(c.id));
  const metros = lista.reduce((s, c) => s + (c.altura || 0), 0);
  const masAlto = [...lista].sort((a, b) => (b.altura || 0) - (a.altura || 0))[0];
  const iconos = cerros.filter(c => c.icono);
  const st = {
    ids: lista.map(c => c.id), n: lista.length, metros, nubes: nubes.size, masAlto,
    everest: metros / EVEREST,
    iconosHechos: iconos.filter(c => elegidos.has(c.id)).length, iconosTotal: iconos.length,
  };
  st.apodo = apodo(st);
  return st;
}

// ===== Ver Wrapped =====
$('#verWrapped').onclick = async () => {
  const st = calcular();
  let rk = null;
  try {
    const r = await fetch('/api/wrapped', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cerros: [...elegidos], nubes: [...nubes] }),
    });
    if (r.ok) rk = await r.json();
  } catch (_) { /* sin ranking si falla el servidor */ }
  ultimoResultado = { st, rk };
  await dibujarTarjeta(st, rk);
  pintarFaltan();
  $('#avisame').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Avísame cuando salgan los exclusivos de RickNómada 🏔️')}`;
  ir('resultado');
};

function pintarFaltan() {
  const ul = $('#faltan');
  ul.innerHTML = '';
  const faltan = cerros.filter(c => !elegidos.has(c.id)).sort((a, b) => (b.icono - a.icono) || (!!b.video - !!a.video)).slice(0, 8);
  for (const c of faltan) {
    const li = document.createElement('li');
    li.innerHTML = `<span>${c.nombre}${c.altura ? ' · ' + fmt(c.altura) + ' m' : ''}</span>` +
      (c.video ? `<a href="${c.video}">Ver ruta →</a>` : '');
    ul.appendChild(li);
  }
}

// ===== Tarjeta 9:16 =====
function cargarImg(src) {
  return new Promise(ok => { if (!src) return ok(null);
    const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}

function cubrir(ctx, img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height);
  const iw = img.width * r, ih = img.height * r;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function montanas(ctx, W, H) {
  // Fondo dibujado cuando no hay foto
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffb36b'); g.addColorStop(.5, '#d9603a'); g.addColorStop(1, '#2b2140');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const capas = [['#3d3355', .55], ['#2a2440', .68], ['#121a24', .8]];
  for (const [color, base] of capas) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 60) ctx.lineTo(x, H * base - Math.abs(Math.sin(x / 170 + base * 9)) * 260);
    ctx.lineTo(W, H); ctx.fill();
  }
}

let TIT = 'Impact, sans-serif';
async function dibujarTarjeta(st, rk) {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--font-titulo').trim();
  if (v) { TIT = v; try { await document.fonts.load('900 92px ' + v); } catch (_) {} }
  const cv = $('#tarjeta'), ctx = cv.getContext('2d');
  const W = 1080, H = 1920, FH = 1000;
  ctx.clearRect(0, 0, W, H);

  // Foto de portada: la del usuario del cerro más alto que tenga foto, si no, la foto por defecto
  const ordenados = cerros.filter(c => elegidos.has(c.id)).sort((a, b) => (b.altura || 0) - (a.altura || 0));
  const conFotoUsuario = ordenados.find(c => fotosUsuario[c.id]);
  const conFoto = conFotoUsuario || ordenados.find(c => c.foto);
  const img = await cargarImg(conFotoUsuario ? fotosUsuario[conFotoUsuario.id] : conFoto && '/wrapped/fotos/' + conFoto.foto);

  ctx.fillStyle = '#121a24'; ctx.fillRect(0, 0, W, H);
  if (img) cubrir(ctx, img, 0, 0, W, FH); else montanas(ctx, W, FH);
  const g = ctx.createLinearGradient(0, FH * .45, 0, FH);
  g.addColorStop(0, 'rgba(18,26,36,0)'); g.addColorStop(1, 'rgba(18,26,36,1)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, FH);
  const g2 = ctx.createLinearGradient(0, 0, 0, 260);
  g2.addColorStop(0, 'rgba(0,0,0,.55)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, 260);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff7a45'; ctx.font = '800 40px ' + TIT;
  ctx.fillText('SENDERISMO WRAPPED 2026', 70, 110);
  if (conFoto) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '500 30px system-ui, sans-serif';
    ctx.fillText('📍 ' + conFoto.nombre, 70, 160); }
  if (conFoto && !conFotoUsuario && conFoto.credito) { ctx.font = '400 20px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText('Foto: ' + conFoto.credito, 70, FH - 30); }

  // Apodo
  ctx.fillStyle = '#f4efe4'; ctx.font = '500 36px system-ui, sans-serif';
  ctx.fillText('Este año fuiste', 70, FH + 30);
  ctx.font = '900 92px ' + TIT;
  envolver(ctx, st.apodo, 70, FH + 120, W - 140, 92);

  // Estadísticas
  const filas = [
    [fmt(st.n), st.n === 1 ? 'cerro subido' : 'cerros subidos'],
    [fmt(st.metros) + ' m', `de cumbres · ${st.everest >= 0.1 ? st.everest.toFixed(1) : '<0.1'} Everest`],
    ['☁️ ' + st.nubes, st.nubes === 1 ? 'cama de nubes' : 'camas de nubes'],
    [`${st.iconosHechos}/${st.iconosTotal}`, 'icónicos de Nuevo León'],
  ];
  let y = FH + 330;
  filas.forEach(([big, small], i) => {
    const x = i % 2 ? 560 : 70;
    if (i === 2) y += 190;
    ctx.fillStyle = '#ff7a45'; ctx.font = '900 84px ' + TIT; ctx.fillText(big, x, y);
    ctx.fillStyle = '#c9d6cf'; ctx.font = '500 30px system-ui, sans-serif'; ctx.fillText(small, x, y + 46);
  });

  // Ranking
  y += 150;
  ctx.fillStyle = '#1d2733'; redondo(ctx, 70, y - 60, W - 140, 110, 24); ctx.fill();
  ctx.fillStyle = '#f4efe4'; ctx.font = '700 36px system-ui, sans-serif';
  const linea = rk && rk.total >= 20
    ? `🏆 Estás en el top ${rk.top} % de senderistas`
    : `⛰️ Tu cumbre más alta: ${st.masAlto ? fmt(st.masAlto.altura || 0) + ' m' : '-'}`;
  ctx.fillText(linea, 100, y + 8);

  // Marca
  ctx.fillStyle = '#ff7a45'; ctx.font = '900 52px ' + TIT;
  ctx.fillText('@ricknomada', 70, H - 110);
  ctx.fillStyle = '#9fb3a8'; ctx.font = '500 30px system-ui, sans-serif';
  ctx.fillText('Haz el tuyo en ' + URL_PUBLICA, 70, H - 62);
}

function envolver(ctx, txt, x, y, maxW, lh) {
  let linea = '';
  for (const p of txt.split(' ')) {
    const prueba = linea ? linea + ' ' + p : p;
    if (ctx.measureText(prueba).width > maxW && linea) { ctx.fillText(linea, x, y); linea = p; y += lh; }
    else linea = prueba;
  }
  ctx.fillText(linea, x, y);
}
function redondo(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ===== Compartir / descargar =====
const blobTarjeta = () => new Promise(ok => $('#tarjeta').toBlob(ok, 'image/png'));
$('#descargar').onclick = async () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await blobTarjeta());
  a.download = 'mi-senderismo-wrapped-2026.png'; a.click();
};
$('#compartir').onclick = async () => {
  const file = new File([await blobTarjeta()], 'senderismo-wrapped.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `Mi Senderismo Wrapped 2026 🏔️ Haz el tuyo: https://${URL_PUBLICA}` }); } catch (_) {}
  } else $('#descargar').click();
};

})();
