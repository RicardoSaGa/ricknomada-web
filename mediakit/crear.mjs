import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read = path => fs.readFileSync(path,'utf8')
const data = JSON.parse(read('mediakit/datos.json'))
const sitio = JSON.parse(read('src/data/sitio.json'))
const {actualizado,redes,casos,videos,foto,productos} = data
const lugares = sitio.anunciate.paquetes
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const each = (items,fn) => items.map(fn).join('\n')
const num = n => n.toLocaleString('en-US')
const short = n => n>=1e6 ? (n/1e6).toFixed(1)+' M' : n>=1000 ? Math.round(n/1000)+' mil' : num(n)
function date(s,year=true){
  assert(/^\d{4}-\d\d-\d\d$/.test(s) && s<=actualizado && new Date(s).toISOString().slice(0,10)===s,'Fecha inválida '+s)
  const [y,m,d]=s.split('-')
  return +d+' '+'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')[m-1]+(year?' '+y:'')
}
function range(x){
  assert(x.desde<=x.hasta && x.fuente?.trim(),'Falta periodo o fuente')
  return date(x.desde,x.desde.slice(0,4)!==x.hasta.slice(0,4))+' – '+date(x.hasta)
}
function url(s){
  assert(new URL(s).protocol==='https:','Se requiere HTTPS')
  return escape(s)
}
function unique(a){
  assert.equal(a.length,new Set(a).size,'Hay registros duplicados')
}
const wa = text => 'https://wa.me/'+sitio.monetizacion.whatsapp+'?text='+encodeURIComponent(text)
assert(/^\d{10,15}$/.test(sitio.monetizacion.whatsapp))
assert.deepEqual(redes.map(r=>r.nombre),['Facebook','TikTok','Instagram','YouTube'])
assert(!/recorrido\s*360|tour\s*360|ricardo\.jpg|\$\s*\d|\bMXN\b/i.test(JSON.stringify([data,lugares])),'Revisar contenido o precio privado')
for(const x of [...redes,...videos,foto]) assert(Number.isSafeInteger(x.vistas)&&x.vistas>=0)
for(const r of redes) assert(Number.isSafeInteger(r.seguidores)&&r.seguidores>=0 && r.concepto && r.detalle)
for(const plans of [lugares,productos]){
  assert.equal(plans.length,4)
  unique(plans.map(p=>p.nombre))
  assert.equal(plans.filter(p=>p.destacado).length,1)
  for(const p of plans) assert(!p.precio && p.nombre && p.descripcion && p.incluye.length && p.incluye.every(s=>s.trim()))
}
assert(casos.length>=1)
for (const v of videos) assert(Number.isSafeInteger(v.compartidos)&&v.compartidos>=0&&v.nombre&&v.lugar)
for (const filename of ['hero.jpg','dream_lagoons.jpg']) assert(fs.existsSync('public/mediakit/img/'+filename))
unique(casos.map(c=>c.id))
unique(casos.map(c=>c.video))
unique(videos.map(v=>v.link))
for(const c of casos){
  assert(/^[a-z0-9-]+$/.test(c.id) && c.nombre && c.alt && c.tipo && c.municipio && c.texto)
  assert(/^[\w-]+\.(webp|jpg|png)$/.test(c.imagen) && fs.existsSync('public/mediakit/img/'+c.imagen),'Falta foto propia de '+c.nombre)
  url(c.video)
}
const icons = [
'<path d="M12 2a10 10 0 0 0-1.6 19.9v-7H8V12h2.4V9.8c0-2.5 1.5-3.9 3.8-3.9l2.3.2v2.5h-1.3c-1.2 0-1.6.7-1.6 1.6V12h2.8l-.5 2.9h-2.3v7A10 10 0 0 0 12 2Z"/>',
'<path d="M14 2h3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.7v7.2A6.5 6.5 0 1 1 10 9v3.5a3 3 0 1 0 3.5 3V2Z"/>',
'<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17.5" cy="6.5" r="1.2"/>',
'<path fill-rule="evenodd" d="M5 4h14q4 0 4 4v8q0 4-4 4H5q-4 0-4-4V8q0-4 4-4Zm5 4v8l7-4Z"/>'
]
function plan(p,i,kind){
  const item=kind==='lugares'?'mi lugar':'mi producto'
  const msg='Hola Ricardo, me interesa la opción '+p.nombre+' para '+item+'. ¿Me compartes una cotización?'
  return `<article class="plan${p.destacado?' hot':''}">
  <span class="tag">${p.destacado?'Recomendado':i===3?'Mensual':'Plan 0'+(i+1)}</span>
  <h3>${escape(p.nombre)}</h3>
  <p class="preview">${escape(p.descripcion)}</p>
  <button type="button" class="toggle" aria-expanded="true" aria-controls="${kind}-${i}" hidden>Ver qué incluye</button>
  <ul id="${kind}-${i}">${each(p.incluye,s=>'<li>'+escape(s)+'</li>')}</ul>
  <a class="cta" href="${wa(msg)}" aria-label="Cotizar ${escape(p.nombre)} para ${kind} por WhatsApp">Cotizar por WhatsApp</a>
</article>`
}
function card(c){
  return `<article id="caso-${c.id}">
  <a class="shot" href="${url(c.video)}" aria-label="Ver ${escape(c.nombre)} en YouTube">
  <img loading="lazy" width="960" height="540" src="img/${c.imagen}" alt="${escape(c.alt)}">
  <span class="play"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3v18l15-9Z"/></svg></span></a>
  <span class="tag">${escape(c.tipo)} · ${escape(c.municipio)}</span>
  <h3>${escape(c.nombre)}</h3><p>${escape(c.texto)}</p>
  <div class="links"><a class="link" href="${url(c.video)}">Ver video ↗</a>${c.guia?`<a class="link" href="${url(c.guia)}">Leer guía ↗</a>`:''}</div>
</article>`
}
const html=`<!doctype html>
<!-- Generado con node mediakit/crear.mjs. Editar las fuentes en mediakit/. -->
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RickNómada · Media kit para lugares y marcas</title>
<meta name="description" content="Conoce mis recorridos por Nuevo León, resultados por red y opciones de colaboración para lugares y productos.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Montserrat:wght@400;500;600;700;900&amp;display=swap" rel="stylesheet">
<style>${read('mediakit/estilo.css')}</style>
</head>
<body>
<header id="inicio" class="hero">
<img src="img/hero.jpg" alt="La Huasteca al atardecer desde el dron" fetchpriority="high" width="1800" height="1012">
<div class="wrap">
<div class="mast">
<div class="brand"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#ffcd00"/><g transform="translate(18.5 18) scale(.64)"><circle cx="52" cy="35" r="11.6" fill="#f4511e" /><path fill="#12181c" fill-rule="evenodd" d="M6 13Q6 6 13 6H57C79 6 91 17 91 35C91 47 85 56 75 60L95 94H70.5L59 72L54 78.5L43.5 57L26 94H6ZM52 23.5A11.5 11.5 0 1 0 52 46.5A11.5 11.5 0 1 0 52 23.5Z" /></g></svg>RickNómada</div>
<span class="tag">Media kit · ${actualizado.slice(0,4)}</span>
</div>
<div class="intro">
<h1>De ruta por <span>Nuevo León</span></h1>
<p>Soy Ricardo. Muestro qué hacer, dónde comer y cómo llegar. En mi próxima salida puedo visitar tu negocio o probar tu producto en el camino.</p>
<span class="pin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg>La Huasteca · Santa Catarina</span>
</div></div>
</header>
<main>
<section class="wrap" aria-label="Resultados por red">
<dl class="grid stats">
${each(redes,(r,i)=>`<div><dt><svg viewBox="0 0 24 24" aria-hidden="true">${icons[i]}</svg>${r.nombre}</dt>
<dd><span class="big">${short(r.vistas)}</span><small>${escape(r.concepto)}</small><small>${range(r)}</small></dd></div>`)}
</dl>
<details><summary>Ver audiencia, fechas y fuentes</summary>
<div class="grid notes">${each(redes,r=>`<div><b>${r.nombre} · ${num(r.vistas)} vistas</b><p>${escape(r.detalle)}</p><p>${num(r.seguidores)} ${r.nombre==='YouTube'?'suscriptores':'seguidores'} al ${date(r.corte)}.</p><p>Fuente de vistas · ${escape(r.fuente)}</p></div>`)}</div>
</details>
</section>
<section class="wrap block" id="colaboraciones">
<div class="tag kicker">Portafolio</div><h2>Así muestro cada lugar</h2>
<div class="grid cases">${each(casos.slice(0,3),card)}</div>
<details id="archivo"><summary>Más ejemplos y resultados por publicación</summary>
${casos.length>3?`<div class="grid cases">${each(casos.slice(3),card)}</div>`:''}
${each(videos,v=>`<div class="row"><div><b>${escape(v.nombre)}</b><small>${escape(v.lugar)}</small></div><div>${num(v.vistas)} vistas · ${num(v.compartidos)} compartidos<small>TikTok · Metricool al ${date(v.fecha)}</small></div><div class="links"><a class="link" href="${url(v.link)}">TikTok ↗</a>${v.youtube?`<a class="link" href="${url(v.youtube)}">YouTube ↗</a>`:''}</div></div>`)}
<figure id="dream-lagoons" class="dream"><img loading="lazy" src="img/dream_lagoons.jpg" alt="Dream Lagoons al atardecer en Apodaca"><figcaption>
<span class="tag">Fotografía propia · Facebook</span><h3>${num(foto.vistas)} vistas en Dream Lagoons</h3>
<p>Publiqué esta foto por mi cuenta antes de colaborar con Olivo House. Las vistas corresponden únicamente a la foto.</p>
<small>${range(foto)} · ${escape(foto.fuente)}</small></figcaption></figure>
</details></section>
<section class="offer block" id="paquetes"><div class="wrap">
<div class="tag kicker">Colaboraciones</div>
<div class="spread"><h2>Planes para tu negocio</h2>
<nav class="switch" aria-label="Tipo de colaboración"><a href="#lugares">Lugares</a><a href="#productos">Productos</a></nav></div>
<div class="group" id="lugares" aria-label="Lugares y experiencias" role="region">
<p class="lead">Desde una parada en el recorrido hasta un episodio completo. Muestro cómo llegar, qué se puede hacer y qué conviene saber antes de ir.</p>
<div class="grid plans">${each(lugares,(p,i)=>plan(p,i,'lugares'))}</div>
<div class="line"><div><b>¿Solo necesitas el video para tus redes?</b><p>Producción vertical de 20 a 60 segundos con una revisión de datos. Te entrego el video para uso orgánico en tus cuentas, sin publicación en RickNómada.</p></div><a class="link" href="${wa('Hola Ricardo, quiero cotizar producción vertical para mis propias redes.')}">Cotizar producción ↗</a></div>
<p class="terms">Acordamos visita, acceso, traslado y consumo antes de grabar. Los artículos en la web y las tomas de dron se cotizan aparte y dependen de la viabilidad de cada visita.</p>
</div>
<div class="group" id="productos" aria-label="Marcas y productos" role="region">
<p class="lead">Tu producto en mis aventuras. Por ejemplo, preparo tu bebida en un mirador, la pruebo frente a la sierra y la muestro entre las fotos del recorrido.</p>
<div class="grid plans">${each(productos,(p,i)=>plan(p,i,'productos'))}</div>
<p class="terms">La marca aporta el producto. Acordamos lugar, fechas y costo antes de grabar. Los traslados especiales se cotizan aparte.</p>
</div>
<p class="terms">Identifico cada colaboración en las publicaciones. Los anuncios pagados, la exclusividad y los archivos originales se cotizan por separado. Los resultados anteriores no garantizan vistas, ventas ni reservas.</p>
</div></section>
<section id="contacto" class="contact block wrap">
<div><div class="tag kicker">Contacto</div><h2>¿Qué tienes en mente?</h2>
<p>Cuéntame qué lugar o producto quieres mostrar, en qué municipio y para cuándo. Te propongo un plan y te paso la cotización por WhatsApp.</p>
<a class="cta" href="${wa('Hola Ricardo, vi tu media kit y quiero platicarte de mi proyecto.')}">Escribir por WhatsApp ↗</a></div>
<div class="process"><div><b>Definimos el plan</b><p>Elegimos formatos, fechas y derechos de uso.</p></div><div><b>Grabo la experiencia</b><p>Antes de publicar, revisamos los datos del negocio.</p></div><div><b>Te comparto los resultados</b><p>Recibes los enlaces y las métricas según el plan. Si contrataste solo producción, te entrego el archivo.</p></div></div>
</section>
</main>
<footer><div class="wrap"><b>RickNómada · Monterrey, N.L.</b><nav class="links" aria-label="Redes sociales">${each(redes,r=>`<a href="${url(r.url)}">${r.nombre}</a>`)}</nav><small>Actualizado el ${date(actualizado)}</small></div></footer>
<script>
const mobile=matchMedia('(max-width:590px)')
for (const button of document.querySelectorAll('.toggle')) {
  const items=document.getElementById(button.getAttribute('aria-controls'))
  function expand(open) {
    items.hidden=!open
    button.textContent=open?'Ocultar detalles −':'Ver qué incluye +'
    button.setAttribute('aria-expanded',String(open))
  }
  function resize() {
    button.hidden=!mobile.matches
    expand(!mobile.matches)
  }
  resize()
  mobile.addEventListener('change',resize)
  button.addEventListener('click',()=>expand(items.hidden))
}
const links = document.querySelectorAll('.switch a')
function selectPlan(scroll) {
  const hash = location.hash
  const selected = hash === '#productos' ? hash : '#lugares'
  for (const link of links) {
    const active = link.hash === selected
    document.querySelector(link.hash).hidden = !active
    if (active) link.setAttribute('aria-current','true')
    else link.removeAttribute('aria-current')
  }
  if (scroll && (hash === '#lugares' || hash === '#productos')) {
    document.getElementById('paquetes').scrollIntoView()
  }
  if (hash === '#dream-lagoons' || hash.startsWith('#caso-')) {
    const target = document.getElementById(hash.slice(1))
    const details = target?.closest('details')
    if (details) details.open = true
    if (scroll && target) target.scrollIntoView()
  }
}
selectPlan(false)
window.addEventListener('load',()=>selectPlan(true))
window.addEventListener('hashchange',()=>selectPlan(true))
for (const link of links) link.addEventListener('click',e=>{
  if (link.hash===location.hash) { e.preventDefault();selectPlan(true) }
})
</script>
</body>
</html>
`
unique([...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]))
assert(!/undefined|\bNaN\b|ricardo\.jpg|recorrido 360/i.test(html))
sitio.anunciate.cifras=redes.slice(0,3).map(r=>({
  valor:short(r.vistas),
  texto:r.nombre+' · '+r.concepto+' · '+range(r)+'. '+r.detalle
}))
const outputs={'public/mediakit/index.html':html,'src/data/sitio.json':JSON.stringify(sitio,null,2)+'\n'}
for(const [path,content] of Object.entries(outputs)){
  if(process.argv.includes('--check')) assert(read(path)===content,'Regenerar '+path)
  else if(!fs.existsSync(path)||read(path)!==content) fs.writeFileSync(path,content)
}
console.log('Media kit actualizado y validado. Casos publicados:',casos.length)
