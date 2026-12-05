// Trae los cerros con nombre de Nuevo León desde OpenStreetMap (API Overpass, gratis)
// y los junta con data/cerros-nl.json sin borrar tus videos, fotos ni íconos.
// Uso: npm run cerros
const fs = require('fs');
const path = require('path');

const ARCHIVO = path.join(__dirname, "..", "public", "wrapped", "cerros-nl.json");
const QUERY = `
[out:json][timeout:90];
area["name"="Nuevo León"]["admin_level"="4"]->.nl;
node["natural"="peak"]["name"](area.nl);
out body;`;

const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

(async () => {
  console.log('Consultando OpenStreetMap…');
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(QUERY),
  });
  if (!res.ok) throw new Error('Overpass respondió ' + res.status);
  const { elements } = await res.json();

  const db = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
  const porNombre = new Map(db.cerros.map(c => [slug(c.nombre), c]));
  let nuevos = 0, actualizados = 0;

  for (const el of elements) {
    const nombre = el.tags.name;
    const altura = parseInt(String(el.tags.ele || '').replace(/[^0-9.]/g, ''), 10) || null;
    const ya = porNombre.get(slug(nombre));
    if (ya) {
      if (altura) { ya.altura = altura; ya.verificar = false; actualizados++; }
      ya.lat = el.lat; ya.lon = el.lon; ya.osm = el.id;
      continue;
    }
    if (!altura) continue; // sin altura no sirve para las estadísticas
    const c = { id: slug(nombre) + '-' + el.id, nombre, municipio: '', altura, icono: false,
      verificar: false, video: '', foto: '', credito: '', lat: el.lat, lon: el.lon, osm: el.id };
    db.cerros.push(c); porNombre.set(slug(nombre), c); nuevos++;
  }

  db.cerros.sort((a, b) => (b.icono - a.icono) || a.nombre.localeCompare(b.nombre, 'es'));
  fs.writeFileSync(ARCHIVO, JSON.stringify(db, null, 2));
  console.log(`Listo: ${nuevos} cerros nuevos, ${actualizados} alturas corregidas. Total: ${db.cerros.length}`);
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
