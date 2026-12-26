import { limpiar, revisar, necesitaApoyo, MAX_MENSAJE, MAX_NOMBRE } from "@/lib/filtroDeseos";

type Carta = { id: number; c: number; t: string; e: "a" | "s" | "r"; n?: string; m?: string; mia?: boolean; sec?: boolean };
type P2 = { x: number; y: number };
const T0 = Date.parse("2027-01-01T00:00:00-06:00");
const COL = ["#ffd45e", "#ff8a5c", "#7ee0a8", "#8cc4ff", "#f3a6d8"];
const SITIO = "ricknomada.com/deseos";
const az = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const suave = (t: number) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- dibujos ---------- */
export function cohete(g: CanvasRenderingContext2D, x: number, base: number, h: number, llama = 0, luces = 0, t = 0) {
  g.save(); g.translate(x, base); g.scale(h / 100, h / 100);
  if (llama > 0) {
    const L = (26 + Math.sin(t * 40) * 4 + Math.sin(t * 23) * 3) * llama;
    for (const [w, l, c] of [[11, 1.5, "#ff7a45"], [7.5, 1.1, "#ffd45e"], [4, .65, "#fff8e0"]] as const) {
      g.fillStyle = c; g.beginPath(); g.moveTo(-w, -4); g.quadraticCurveTo(-w * .9, L * l * .5, 0, L * l); g.quadraticCurveTo(w * .9, L * l * .5, w, -4); g.fill();
    }
  }
  const aleta = (s: number) => { g.beginPath(); g.moveTo(s * 13, -38); g.bezierCurveTo(s * 28, -30, s * 31, -12, s * 29, 2); g.bezierCurveTo(s * 24, -7, s * 19, -10, s * 12, -11); g.closePath(); g.fill(); };
  g.fillStyle = "#d9501f"; aleta(-1); g.fillStyle = "#b53d12"; aleta(1);
  g.fillStyle = "#39435f"; g.beginPath(); g.moveTo(-9, -12); g.lineTo(9, -12); g.lineTo(12, -2); g.lineTo(-12, -2); g.fill();
  const cuerpo = new Path2D("M0 -100 C15 -88 20 -62 17 -34 C16 -24 14 -15 12 -9 L-12 -9 C-14 -15 -16 -24 -17 -34 C-20 -62 -15 -88 0 -100Z");
  const d = g.createLinearGradient(-18, 0, 18, 0); d.addColorStop(0, "#fff"); d.addColorStop(.45, "#f4f1ea"); d.addColorStop(1, "#b9bfd2");
  g.fillStyle = d; g.fill(cuerpo);
  g.save(); g.clip(cuerpo);
  const p = g.createLinearGradient(-18, 0, 18, 0); p.addColorStop(0, "#ff8a55"); p.addColorStop(1, "#c9430f");
  g.fillStyle = p; g.fillRect(-20, -102, 40, 23.5); g.fillRect(-20, -27, 40, 6);
  g.restore();
  g.fillStyle = "#39435f"; g.beginPath(); g.arc(0, -61, 8.6, 0, 7); g.fill();
  const v = g.createRadialGradient(-2, -64, 1, 0, -61, 7); v.addColorStop(0, "#fff6cf"); v.addColorStop(1, luces ? "#ffc93d" : "#6fa8e8");
  g.fillStyle = v; g.beginPath(); g.arc(0, -61, 6.4, 0, 7); g.fill();
  // cerros del logo
  g.fillStyle = "#1b2c66"; g.beginPath(); g.moveTo(-10, -34); g.lineTo(-4, -44); g.lineTo(-1, -39.5); g.lineTo(3, -46); g.lineTo(10, -34); g.fill();
  g.fillStyle = "#ff7a45"; g.beginPath(); g.arc(7.4, -44, 1.7, 0, 7); g.fill();
  g.fillStyle = "#d9501f"; g.beginPath(); g.moveTo(-2.6, -24); g.lineTo(2.6, -24); g.lineTo(3.4, 1); g.lineTo(-3.4, 1); g.fill();
  if (luces) for (let i = 0; i < 5; i++) { g.fillStyle = COL[(i + Math.floor(t * 2)) % 5]; g.beginPath(); g.arc(-12 + i * 6, -24, 1.4, 0, 7); g.fill(); }
  g.restore();
}
function torre(g: CanvasRenderingContext2D, x: number, base: number, h: number, etapa: number, abre: number, t: number) {
  g.save(); g.translate(x, base); g.scale(h / 100, h / 100); g.strokeStyle = "#8e9ac0"; g.lineWidth = 1; g.lineCap = "round";
  const reja = (a: number, b: number, alto: number) => { g.beginPath(); g.moveTo(a, 0); g.lineTo(a, -alto); g.moveTo(b, 0); g.lineTo(b, -alto); for (let y = 0; y < alto - 1; y += 10) { g.moveTo(a, -y); g.lineTo(b, -y - 10); g.moveTo(b, -y); g.lineTo(a, -y - 10); g.moveTo(a, -y - 10); g.lineTo(b, -y - 10); } g.stroke(); };
  reja(-46, -36, 100);
  g.fillStyle = Math.sin(t * 4) > 0 ? "#ff5a4a" : "#6b2430"; g.beginPath(); g.arc(-41, -104, 2, 0, 7); g.fill();
  g.lineWidth = 2.2; for (const y of [-72, -40]) { g.save(); g.translate(-36, y); g.rotate(-abre * 1.2); g.beginPath(); g.moveTo(0, 0); g.lineTo(y === -72 ? 19 : 18, 0); g.stroke(); g.restore(); }
  if (etapa < 2) { g.lineWidth = .8; g.globalAlpha = .75; reja(24, 32, 60); }
  g.restore();
}
function sobre(g: CanvasRenderingContext2D, x: number, y: number, w: number, rot: number, k: Carta, mov = 0) {
  const h = w * .7; g.save(); g.translate(x, y); g.rotate(rot + mov);
  g.fillStyle = "#0006"; g.fillRect(-w / 2 + 1, -h / 2 + 2, w, h);
  g.fillStyle = COL[k.c] ?? COL[0]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .09); g.fill();
  g.strokeStyle = "#14204a88"; g.lineWidth = Math.max(1, w * .045); g.lineJoin = "round"; g.beginPath(); g.moveTo(-w / 2 + 1, -h / 2 + 1); g.lineTo(0, h * .08); g.lineTo(w / 2 - 1, -h / 2 + 1); g.stroke();
  if (k.e === "s") { g.fillStyle = "#14204a"; g.fillRect(-w * .12, 0, w * .24, w * .19); g.beginPath(); g.arc(0, 0, w * .08, Math.PI, 0); g.stroke(); }
  if (k.mia) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .09); g.stroke(); }
  g.restore();
}
function estrella(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, a = 1) {
  g.save(); g.globalAlpha *= a; g.translate(x, y);
  const d = g.createRadialGradient(0, 0, 0, 0, 0, r * 3.4); d.addColorStop(0, c); d.addColorStop(1, c + "00"); g.globalAlpha *= .45; g.fillStyle = d; g.beginPath(); g.arc(0, 0, r * 3.4, 0, 7); g.fill();
  g.globalAlpha /= .45; g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .34 : r * 1.25, z = i * Math.PI / 4; g[i ? "lineTo" : "moveTo"](Math.sin(z) * q, -Math.cos(z) * q); } g.fill(); g.restore();
}

let nube: HTMLCanvasElement | null = null;
function bocanada(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  if (!nube) { nube = document.createElement("canvas"); nube.width = nube.height = 128; const q = nube.getContext("2d")!, d = q.createRadialGradient(64, 58, 4, 64, 64, 64); d.addColorStop(0, "#fffaf0"); d.addColorStop(.45, "#e6e9f4b0"); d.addColorStop(1, "#b9c3de00"); q.fillStyle = d; q.fillRect(0, 0, 128, 128); }
  g.drawImage(nube, x - r, y - r, r * 2, r * 2);
}

/* ---------- página ---------- */
let cortar = () => {};
export function iniciarNave() {
  cortar();
  const raiz = document.getElementById("nave"); if (!raiz) return;
  const ac = new AbortController(), on = { signal: ac.signal };
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const fondo = $<HTMLCanvasElement>("nv-fondo"), cv = $<HTMLCanvasElement>("nv-cv"), gf = fondo.getContext("2d")!, g = cv.getContext("2d")!;
  const DEMO = raiz.dataset.demo === "1", quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const texto = (id: string, s: string) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  const hoja = $<HTMLDialogElement>("nv-hoja"), carta = $<HTMLDialogElement>("nv-carta"), pase = $<HTMLDialogElement>("nv-pase");

  let W = 0, H = 0, suelo = 0, alto = 0, raf = 0, desfase = 0, sim: number | null = null, visible = true;
  let cartas: Carta[] = [], pos: P2[] = [], cielo: P2[] = [], ancho = 30, total = 0, tiembla = -1, tTiembla = 0;
  let nueva: { id: number; t: number } | null = null;
  const humo: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = [];
  const chispas: { x: number; y: number; vx: number; vy: number; a: number; c: string }[] = [];
  const img = new Image(); img.src = raiz.dataset.foto!; img.onload = () => pintaFondo();

  /* memoria del celular */
  const LL = "rn_deseos_2027";
  const mias = (): Carta[] => { try { return JSON.parse(localStorage.getItem(LL) || "[]"); } catch { return []; } };
  const guarda = (k: Carta) => { const l = [...mias(), k].slice(-20); try { localStorage.setItem(LL, JSON.stringify(l)); } catch { /* sin memoria */ } };

  const ahora = () => (sim !== null ? (performance.now() - sim) / 1000 - 11 : (Date.now() + desfase - T0) / 1000); // segundos; 0 = despegue

  function pintaFondo() {
    const d = Math.min(devicePixelRatio || 1, 2); fondo.width = W * d; fondo.height = H * d; gf.setTransform(d, 0, 0, d, 0, 0);
    const c = gf.createLinearGradient(0, 0, 0, H); c.addColorStop(0, "#050b1f"); c.addColorStop(.35, "#121d44"); c.addColorStop(.6, "#33405f"); gf.fillStyle = c; gf.fillRect(0, 0, W, H);
    for (let i = 0; i < 130; i++) { gf.globalAlpha = .2 + az(i) * .6; gf.fillStyle = "#fff"; gf.beginPath(); gf.arc(az(i + 200) * W, az(i + 400) * H * .56, .5 + az(i + 600) * 1.1, 0, 7); gf.fill(); } gf.globalAlpha = 1;
    if (img.complete && img.naturalWidth) {
      // el Cerro de la Silla queda a la derecha para que el cohete no lo tape
      const px = W < 700 ? .76 : .77, s = Math.max(px * W / 1240, (1 - px) * W / 560, H * .5 / 880), x = px * W - 1240 * s, y = H * .64 - 505 * s;
      const o = document.createElement("canvas"); o.width = Math.ceil(W); o.height = Math.ceil(880 * s); const q = o.getContext("2d")!;
      q.drawImage(img, x, 0, 1800 * s, 880 * s); q.globalCompositeOperation = "destination-in"; const m = q.createLinearGradient(0, 0, 0, 260 * s); m.addColorStop(0, "#0000"); m.addColorStop(1, "#000"); q.fillStyle = m; q.fillRect(0, 0, o.width, o.height);
      gf.drawImage(o, 0, y);
    }
    const p = gf.createLinearGradient(0, suelo - 30, 0, H); p.addColorStop(0, "#1a2552"); p.addColorStop(.35, "#101a3e"); p.addColorStop(1, "#0b1430");
    gf.fillStyle = p; gf.beginPath(); gf.moveTo(0, suelo + 6); gf.quadraticCurveTo(W / 2, suelo - 26, W, suelo + 6); gf.lineTo(W, H); gf.lineTo(0, H); gf.fill();
    gf.fillStyle = "#56628c"; gf.beginPath(); gf.ellipse(W / 2, suelo, alto * .52, alto * .05, 0, 0, 7); gf.fill(); gf.fillStyle = "#3b4670"; gf.beginPath(); gf.ellipse(W / 2, suelo + 2, alto * .4, alto * .034, 0, 0, 7); gf.fill();
  }
  function acomoda() {
    const n = Math.max(1, cartas.length), corto = W < 700; ancho = lim((corto ? 36 : 44) - n * .08, 22, 44);
    pos = cartas.map((k, i) => { const s = az(k.id + 9), lado = i % 2 ? 1 : -1, u = az(k.id * 3 + 1) ** 1.25, ini = alto * .3; return { x: W / 2 + lado * (ini + u * (Math.min(W / 2, 620) - ini - ancho * .6)), y: suelo + 8 + s * (H - suelo) * .42 }; });
    cielo = cartas.map(k => ({ x: W * (.05 + az(k.id * 5 + 2) * .9), y: H * (.31 + az(k.id * 7 + 3) * .27) }));
  }
  function mide() {
    const r = cv.parentElement!.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; suelo = H * .765; alto = Math.min(H * .38, W * .78, 380);
    const d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); pintaFondo(); acomoda();
  }

  /* datos */
  function mezcla(l: Carta[]) {
    const m = new Map(mias().map(k => [k.id, k])), max = W < 700 ? 90 : 170;
    const vistas = l.map(k => { const y = m.get(k.id); return y ? { ...k, n: y.n, m: y.m, mia: true } : k; });
    for (const k of m.values()) if (!vistas.some(v => v.id === k.id)) vistas.push({ ...k, mia: true });
    cartas = vistas.sort((a, b) => Number(!!b.mia) - Number(!!a.mia) || b.id - a.id).slice(0, max).reverse(); acomoda(); lista(vistas);
  }
  async function trae() {
    if (DEMO) { const e = JSON.parse(raiz!.dataset.ejemplos || "[]") as Carta[]; total = e.length + mias().length; mezcla(e); return; }
    try {
      const a = Date.now(), r = await fetch("/api/deseos"); if (!r.ok) throw 0;
      const f = Date.parse(r.headers.get("date") ?? ""), b = Date.now(); if (f && !r.headers.get("age") && Math.abs(f - b) > 4000) desfase = f - (a + b) / 2;
      const d = (await r.json()) as { total: number; deseos: Carta[] }; total = d.total; mezcla(d.deseos);
    } catch { if (!cartas.length) mezcla([]); }
  }
  let ver = 12;
  function lista(l: Carta[]) {
    const ab = l.filter(k => k.e === "a" || (k.mia && k.e !== "s")).sort((a, b) => b.id - a.id), sec = l.filter(k => k.e === "s").length;
    texto("nv-total", String(total)); texto("nv-sub", total === 0 ? "Estrena la nave: tu carta puede ser la primera." : `${total === 1 ? "carta lista" : "cartas listas"} para despegar${sec ? `, ${sec} ${sec === 1 ? "secreta" : "secretas"}` : ""}.`);
    const u = $("nv-lista"); u.replaceChildren(...ab.slice(0, ver).map(k => {
      const li = document.createElement("li"), b = document.createElement("button"), n = document.createElement("b"), p = document.createElement("span");
      b.type = "button"; b.style.setProperty("--c", COL[k.c]); n.textContent = k.n ?? ""; p.textContent = k.m ?? ""; b.appendChild(p); b.appendChild(n); b.onclick = () => abre(k); li.appendChild(b); return li;
    })); $("nv-vacio").hidden = ab.length > 0; $("nv-mas").hidden = ab.length <= ver;
  }
  $("nv-mas").addEventListener("click", () => { ver += 24; trae(); }, on);

  /* leer una carta */
  function abre(k: Carta) {
    if (k.mia) return void haceme(k); // la propia: pase y carta en la misma ventana
    const s = k.e === "s"; carta.style.setProperty("--c", COL[k.c]);
    texto("nc-tipo", k.t === "gracias" ? "Agradecimiento" : "Deseo para 2027"); texto("nc-num", `Tripulante #${k.id}`);
    texto("nc-msg", s ? "Este deseo es secreto 🤫" : k.e === "r" ? "Esta carta acaba de llegar. Se podrá leer cuando la revisemos." : k.m ?? "");
    texto("nc-de", s ? "Solo quien lo escribió sabe qué pidió." : k.n ? `— ${k.n}` : "");
    $("nc-rep").hidden = k.e !== "a"; texto("nc-rep", "Reportar");
    $("nc-rep").onclick = async () => { ($("nc-rep") as HTMLButtonElement).disabled = true; if (!DEMO) await fetch("/api/deseos", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ reportar: k.id }) }).catch(() => {}); texto("nc-rep", "Gracias, lo revisamos"); };
    ($("nc-rep") as HTMLButtonElement).disabled = false;
    carta.showModal();
  }
  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, T = ahora(); if (ben || T > -8.5 && T < 9) return;
    const l = T >= 9 ? cielo : pos; let j = -1, m = 30; l.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d <= m) { m = d; j = i; } });
    if (j < 0) return; const k = cartas[j]; if (k.e === "s" && !k.mia) { tiembla = j; tTiembla = performance.now(); setTimeout(() => abre(k), quieto ? 0 : 420); } else abre(k);
  }, on);

  /* escribir */
  const f = $<HTMLFormElement>("nv-form"), boton = $<HTMLButtonElement>("nf-enviar"); let ficha = "", wid: string | null = null;
  type TS = { render(e: HTMLElement, o: object): string; reset(i: string): void };
  const ts = () => (window as unknown as { turnstile?: TS }).turnstile;
  const verifica = () => {
    if (DEMO || wid) return;
    const pon = () => { if (!wid && ts()) wid = ts()!.render($("nf-ts"), { sitekey: raiz!.dataset.sitekey, language: "es", theme: "light", size: "flexible", callback: (x: string) => { ficha = x; }, "expired-callback": () => { ficha = ""; } }); };
    if (ts()) pon(); else { const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.onload = pon; s.onerror = () => texto("nf-error", "No cargó la verificación. Revisa tu conexión y vuelve a abrir la página."); document.head.appendChild(s); }
  };
  const campo = (n: string) => f.elements.namedItem(n) as HTMLInputElement;
  const modo = () => { const s = campo("priv").value === "s"; $("nf-permiso").hidden = s; texto("nf-ayuda", s ? "No se envía al sitio: el texto se queda guardado solo en este celular o computadora. Si borras los datos del navegador, se pierde." : "La revisamos antes de publicarla. Usa un nombre o apodo, sin datos personales."); };
  f.addEventListener("change", modo, on);
  campo("mensaje").addEventListener("input", () => { texto("nf-cuenta", `${campo("mensaje").value.length}/${MAX_MENSAJE}`); $("nf-apoyo").hidden = !necesitaApoyo(campo("mensaje").value); }, on);
  document.querySelectorAll<HTMLElement>("[data-escribir]").forEach(b => b.addEventListener("click", () => { modo(); texto("nf-error", ""); hoja.showModal(); verifica(); }, on));
  f.addEventListener("submit", async e => {
    e.preventDefault(); if (boton.disabled) return;
    const n = limpiar(campo("nombre").value, MAX_NOMBRE), m = limpiar(campo("mensaje").value, MAX_MENSAJE), s = campo("priv").value === "s", c = Number(campo("color").value), t = campo("tipo").value;
    const mal = !n ? "Escribe tu nombre o apodo." : m.length < 3 ? "Escribe tu mensaje." : s ? null : revisar(n) ?? revisar(m); if (mal) return texto("nf-error", mal);
    if (mias().filter(k => (k as Carta & { d?: string }).d === new Date().toDateString()).length >= 3) return texto("nf-error", "Llevas 3 cartas hoy. Mañana puedes mandar más.");
    if (!DEMO && !ficha) return texto("nf-error", "Espera un segundo a que termine la verificación.");
    boton.disabled = true; texto("nf-error", ""); texto("nf-enviar", "Enviando…");
    try {
      let id = 100 + mias().length;
      if (!DEMO) {
        const r = await fetch("/api/deseos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secreto: s, tipo: t, color: c, ficha, web: campo("web").value, ...(s ? {} : { nombre: n, mensaje: m, permiso: campo("permiso").checked }) }) });
        const d = (await r.json().catch(() => ({}))) as { error?: string; id: number }; if (!r.ok) throw new Error(d.error || "No se pudo enviar. Intenta otra vez."); id = d.id;
      }
      const k = { id, c, t, e: s ? "s" : "r", n, m, mia: true, d: new Date().toDateString() } as Carta; guarda(k); total++;
      hoja.close(); f.reset(); texto("nf-cuenta", `0/${MAX_MENSAJE}`); $("nf-apoyo").hidden = true;
      const otras = cartas.filter(x => x.id !== id).map(({ mia, ...x }) => (void mia, x) as Carta); mezcla([...otras, k]); nueva = { id, t: performance.now() };
      scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); setTimeout(() => haceme(k, true), quieto ? 200 : 2700);
      (window as unknown as { rnEvento?: (a: string, b?: string) => void }).rnEvento?.("deseo-enviado", s ? "secreto" : "abierto");
    } catch (x) { texto("nf-error", x instanceof Error ? x.message : "No se pudo enviar. Intenta otra vez."); }
    finally { boton.disabled = false; texto("nf-enviar", "Mandar a la nave"); ficha = ""; if (wid) ts()?.reset(wid); }
  }, on);

  /* pase de abordar */
  let archivo: File | null = null;
  async function haceme(k: Carta, recien = false) {
    if (pase.open || hoja.open) return;
    texto("np-h", recien ? "Tu carta ya está en la nave" : "Tu carta"); $("np-carta").style.setProperty("--c", COL[k.c]);
    texto("np-tipo", k.t === "gracias" ? "Tu agradecimiento" : "Tu deseo para 2027"); texto("np-msg", k.m ?? ""); texto("np-de", k.n ? `— ${k.n}` : "");
    texto("np-nota", k.e === "s" ? "🔒 Secreta: solo tú la puedes leer, en este celular o computadora." : k.e === "r" ? "🔓 Abierta: los demás la verán cuando la revisemos." : "🔓 Abierta: ya la pueden leer todos.");
    const c = $<HTMLCanvasElement>("np-cv"), q = c.getContext("2d")!; c.width = 1080; c.height = 1920;
    await Promise.all(["900 100px 'Big Shoulders Display'", getComputedStyle(raiz!).getPropertyValue("--font-titulo") && `900 100px ${getComputedStyle(raiz!).getPropertyValue("--font-titulo")}`].filter(Boolean).map(x => document.fonts.load(x as string).catch(() => {})));
    const F = getComputedStyle(raiz!).getPropertyValue("--font-titulo") || "sans-serif", let_ = (s: string, x: number, y: number, t: number, col = "#fff", al: CanvasTextAlign = "center", max = 940) => { q.font = `800 ${t}px ${F}`; while (q.measureText(s).width > max && t > 24) q.font = `800 ${--t}px ${F}`; q.fillStyle = col; q.textAlign = al; q.fillText(s, x, y); };
    const d = q.createLinearGradient(0, 0, 0, 1920); d.addColorStop(0, "#050b1f"); d.addColorStop(.6, "#1b2c66"); d.addColorStop(1, "#0b1430"); q.fillStyle = d; q.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 150; i++) { q.globalAlpha = .25 + az(i) * .6; q.fillStyle = "#fff"; q.beginPath(); q.arc(az(i + 50) * 1080, az(i + 90) * 1920, 1 + az(i + 70) * 2.4, 0, 7); q.fill(); } q.globalAlpha = 1;
    let_("Mi deseo ya va en la nave", 540, 350, 110); q.save(); q.translate(540, 660); q.rotate(.5); cohete(q, 0, 190, 390, 1, 1, .3); q.restore();
    q.fillStyle = "#f6f2e8"; q.beginPath(); q.roundRect(90, 960, 900, 590, 36); q.fill(); q.fillStyle = COL[k.c]; q.beginPath(); q.roundRect(90, 960, 900, 118, [36, 36, 0, 0]); q.fill();
    let_("Pase de abordar", 140, 1042, 66, "#14204a", "left"); let_(`#${k.id}`, 940, 1042, 66, "#14204a", "right", 300);
    let_("Tripulante", 140, 1145, 38, "#56628c", "left"); let_(k.n ?? "", 140, 1232, 92, "#14204a", "left", 800);
    let_("Sale", 140, 1325, 38, "#56628c", "left"); let_("1 ene, 12:00 a. m.", 140, 1395, 62, "#14204a", "left", 430); let_("Destino", 620, 1325, 38, "#56628c", "left"); let_("Las estrellas", 620, 1395, 62, "#14204a", "left", 330);
    q.strokeStyle = "#b8bccb"; q.lineWidth = 4; q.setLineDash([14, 14]); q.beginPath(); q.moveTo(130, 1440); q.lineTo(950, 1440); q.stroke(); q.setLineDash([]);
    let_(k.e === "s" ? "Lleva un deseo secreto" : k.t === "gracias" ? "Lleva un agradecimiento" : "Lleva un deseo para 2027", 540, 1512, 50, "#14204a");
    let_(SITIO, 540, 1650, 72, "#ffd76a");
    c.setAttribute("aria-label", `Pase de abordar de ${k.n}, tripulante ${k.id}`);
    archivo = await new Promise<File | null>(r => c.toBlob(b => r(b ? new File([b], "pase-nave-de-los-deseos.jpg", { type: "image/jpeg" }) : null), "image/jpeg", .92));
    $("np-compartir").hidden = !(archivo && navigator.canShare?.({ files: [archivo] })); pase.showModal(); pase.scrollTop = 0;
  }
  $("np-compartir").addEventListener("click", () => { if (archivo) navigator.share({ files: [archivo], text: `Mi deseo ya va en la nave 🚀 Escribe el tuyo: https://${SITIO}/` }).catch(() => {}); }, on);
  $("np-bajar").addEventListener("click", () => { if (!archivo) return; const a = document.createElement("a"), u = URL.createObjectURL(archivo); a.href = u; a.download = archivo.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }, on);
  document.querySelectorAll<HTMLElement>("[data-cerrar]").forEach(b => b.addEventListener("click", () => b.closest("dialog")?.close(), on));
  [hoja, carta, pase].forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }, on));

  /* bengala: dura 30 segundos y sigue el dedo o el mouse; el trazo se queda un momento para escribir en el aire */
  const DURA = 30; let ben: { t: number; x: number; y: number; mx: number; my: number } | null = null;
  const rastro: { x: number; y: number; t: number; salto: boolean }[] = [], luz: { x: number; y: number; vx: number; vy: number; a: number }[] = [];
  const bb = $("nv-bengala"), apaga = () => { ben = null; rastro.length = 0; raiz.classList.remove("ben"); texto("nv-bengala", "Bengala"); };
  bb.addEventListener("click", () => { if (ben) return apaga(); ben = { t: performance.now(), x: W * .5, y: H * .45, mx: W * .5, my: H * .45 }; luz.length = 0; raiz.classList.add("ben"); }, on);
  let salto = false;
  const mueve = (e: PointerEvent) => { if (!ben) return; const c = cv.getBoundingClientRect(); ben.mx = e.clientX - c.left; ben.my = e.clientY - c.top; };
  cv.addEventListener("pointerdown", e => { if (!ben) return; mueve(e); ben.x = ben.mx; ben.y = ben.my; salto = true; }, on); cv.addEventListener("pointermove", mueve, on);
  function pintaBengala(ms: number, dt: number) {
    if (ben) {
      const q = (ms - ben.t) / 1000 / DURA; if (q >= 1) apaga(); else {
        texto("nv-bengala", `Apagar (${Math.ceil(DURA * (1 - q))})`);
        ben.x += (ben.mx - ben.x) * Math.min(1, dt * 26); ben.y += (ben.my - ben.y) * Math.min(1, dt * 26);
        const u = rastro.at(-1); if (!u || salto || Math.hypot(u.x - ben.x, u.y - ben.y) > 2) { rastro.push({ x: ben.x, y: ben.y, t: ms, salto }); salto = false; }
        for (let i = 0; i < (quieto ? 1 : 5); i++) { const a = Math.random() * 6.283, v = 50 + Math.random() * 170; luz.push({ x: ben.x, y: ben.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1 }); }
        // varilla: la parte sin quemar se acorta
        const L = 110; g.lineCap = "round"; g.lineWidth = 3; g.strokeStyle = "#7c86a8"; g.beginPath(); g.moveTo(ben.x, ben.y); g.lineTo(ben.x + L * .35 * (1 - q * .6), ben.y + L * (1 - q * .6)); g.stroke();
      }
    }
    while (rastro.length && ms - rastro[0].t > 2600) rastro.shift();
    g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
    for (let i = 1; i < rastro.length; i++) { const a = rastro[i - 1], b = rastro[i], k = 1 - (ms - b.t) / 2600; if (b.salto || k <= 0) continue; for (const [w, c, o] of [[13, "#ff8a2a", .16], [5, "#ffd45e", .55], [2, "#fffbe8", .9]] as const) { g.globalAlpha = k * o; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } }
    g.lineWidth = 1.6; for (let i = luz.length - 1; i >= 0; i--) { const l = luz[i]; l.x += l.vx * dt; l.y += l.vy * dt; l.vx *= .93; l.vy = l.vy * .93 + 60 * dt; l.a -= dt * 2.6; if (l.a <= 0) { luz.splice(i, 1); continue; } g.globalAlpha = l.a; g.strokeStyle = l.a > .6 ? "#fffbe8" : "#ffc04a"; g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(l.x - l.vx * .045, l.y - l.vy * .045); g.stroke(); }
    if (ben) { g.globalAlpha = 1; const r = 46 + Math.random() * 10, d = g.createRadialGradient(ben.x, ben.y, 0, ben.x, ben.y, r); d.addColorStop(0, "#fff"); d.addColorStop(.16, "#ffe9a0"); d.addColorStop(1, "#ff8a2a00"); g.fillStyle = d; g.beginPath(); g.arc(ben.x, ben.y, r, 0, 7); g.fill(); }
    g.restore();
  }

  /* ensayo */
  const ensayo = () => { sim = performance.now(); humo.length = chispas.length = 0; scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); };
  $("nv-ensayo").addEventListener("click", ensayo, on);
  if (/[?&]ensayo\b/.test(location.search)) setTimeout(ensayo, 1200);

  /* textos del reloj */
  let conto = 0;
  function reloj(T: number) {
    const r = $("nv-reloj"), d = $("nv-grande"), z = (n: number) => String(n).padStart(2, "0"), s = Math.max(0, Math.ceil(-T));
    raiz!.classList.toggle("ensayo", sim !== null); raiz!.classList.toggle("vuela", T > -10.5 && T < 9); raiz!.classList.toggle("ya", T >= 0 && sim === null);
    r.hidden = s <= 10; $("nv-frase").hidden = $("nv-etapa").hidden = s <= 10 && T < 5; $("nv-titulo").style.opacity = T > 0 && T < 5 ? "0" : "1"; d.hidden = s > 10 || T >= 2.4; if (s <= 10) texto("nv-grande", T >= 0 ? "¡Despegue!" : String(s));
    texto("nv-d", String(Math.floor(s / 86400))); texto("nv-h", z(Math.floor(s / 3600) % 24)); texto("nv-m", z(Math.floor(s / 60) % 60)); texto("nv-s", z(s % 60));
    texto("nv-titulo", T >= 5 ? "¡Feliz 2027!" : "La Nave de los Deseos"); texto("nv-frase", T >= 5 ? "Cada carta ya es una estrella. Toca una para leerla." : "El 31 a medianoche despega con las cartas de todos.");
    const e = etapa(T); texto("nv-etapa", T >= 0 ? "" : ["Hoy: armando el cohete", "Hoy: cargando combustible", "Hoy: probando motores", "Hoy: listos para despegar"][e]);
  }
  const etapa = (T: number) => { if (sim !== null) return 3; const d = -T / 86400; return d > 4 ? 0 : d > 2 ? 1 : d > 1 ? 2 : 3; };

  /* cuadro */
  let antes = performance.now();
  function cuadro(ms: number) {
    raf = visible ? requestAnimationFrame(cuadro) : 0; const dt = Math.min(.05, (ms - antes) / 1000), t = ms / 1000; antes = ms;
    if (sim !== null && ahora() > 17) { sim = null; humo.length = chispas.length = 0; }
    const T = ahora(); if (ms - conto > 100 || T > -11 && T < 9) { conto = ms; reloj(T); }
    g.clearRect(0, 0, W, H); g.save(); const cx = W / 2, e = etapa(T);
    if (!quieto && T > -2.5 && T < 3.5) g.translate((Math.random() - .5) * 5 * lim((T + 2.5) / 2.5), (Math.random() - .5) * 4);
    const sube = T > 0 ? H * .055 * T * T + H * .02 * T : 0, base = suelo - sube, puerta = { x: cx, y: base - alto * .61 };

    if (T < 9) torre(g, cx, suelo, alto, e, T > -9 ? suave(lim((T + 4) / 2.5)) : 0, t);
    // humo
    const echa = (n: number, f: number) => { for (let i = 0; i < n; i++) humo.push({ x: cx + (Math.random() - .5) * alto * .2, y: suelo - 4, vx: (Math.random() - .5) * alto * f, vy: -Math.random() * 22 * f, r: 9 + Math.random() * 14, a: .62 }); };
    if (T > -3 && T < 4) echa(quieto ? 1 : Math.random() < .6 ? 2 : 1, 1.5); else if (T < -9 && e >= 2 && Math.random() < .12) humo.push({ x: cx + alto * .13, y: suelo - alto * .2, vx: 16 + Math.random() * 14, vy: -6, r: 3, a: .3 });
    if (T > 0 && base > -60 && T < 7) humo.push({ x: cx + (Math.random() - .5) * 16, y: Math.min(suelo, base + alto * .25), vx: (Math.random() - .5) * 30, vy: 20, r: 9 + Math.random() * 10, a: .55 });
    if (base > -alto * .5 && T < 9) cohete(g, cx, base, alto, T > -3 ? (T < 0 ? lim((T + 3) / 3) * .28 : .28 + lim(T / 1.6) * 1.25) : 0, e >= 3 ? 1 : 0, t);
    for (let i = humo.length - 1; i >= 0; i--) { const h = humo[i]; h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= .985; h.r += dt * 24; h.a -= dt * .26; if (h.a <= 0) { humo.splice(i, 1); continue; } g.globalAlpha = h.a; bocanada(g, h.x, h.y, h.r * 1.7); } g.globalAlpha = 1;

    // cartas: en el piso, subiendo a la nave o hechas estrella
    cartas.forEach((k, i) => {
      const p = pos[i], c = cielo[i], r = (az(k.id + 5) - .5) * .7;
      if (T < 0) {
        const ini = -9 + az(k.id + 40) * 4.2, q = suave(lim((T - ini) / 1.9)); if (q >= 1) return;
        let x = p.x + (puerta.x - p.x) * q, y = p.y + (puerta.y - p.y) * q - Math.sin(q * Math.PI) * H * .1, w = ancho * (1 - q * .65), gi = r * (1 - q) + q * 5;
        if (nueva && k.id === nueva.id) { const v = lim((ms - nueva.t) / 1900); if (v >= 1) nueva = null; else { const s = suave(v); x = cx + (p.x - cx) * s + Math.sin(v * 9) * 26 * (1 - v); y = H * .3 + (p.y - H * .3) * s; w = ancho * (2.6 - 1.6 * s); gi = Math.sin(v * 9) * .5 * (1 - v) + r * s; } }
        sobre(g, x, y, w, gi, k, tiembla === i && ms - tTiembla < 420 ? Math.sin(ms / 18) * .25 : 0);
      } else if (T > 4.4) {
        const q = lim((T - 4.4 - az(k.id + 60) * 2.2) / 1.7); if (!q) return; const s = 1 - (1 - q) ** 3;
        estrella(g, cx + (c.x - cx) * s, H * .02 + (c.y - H * .02) * s, (k.mia ? 7.5 : 5) * (.85 + Math.sin(t * 2 + k.id) * .15), COL[k.c], .4 + q * .6);
        if (k.mia && q >= 1) { g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.arc(c.x, c.y, 14, 0, 7); g.stroke(); }
      }
    });
    // pirotecnia
    if (T > 4.6 && T < 40 && !quieto && Math.random() < dt * 1.6) { const x = W * (.12 + Math.random() * .76), y = H * (.3 + Math.random() * .25), c = COL[Math.floor(Math.random() * 5)]; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, v = 60 + Math.random() * 80; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1, c }); } }
    for (let i = chispas.length - 1; i >= 0; i--) { const h = chispas[i]; h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= .975; h.vy = h.vy * .975 + 26 * dt; h.a -= dt * .65; if (h.a <= 0) { chispas.splice(i, 1); continue; } g.globalAlpha = h.a; g.fillStyle = h.c; g.beginPath(); g.arc(h.x, h.y, 2, 0, 7); g.fill(); }
    g.restore(); pintaBengala(ms, dt);
  }
  const ro = new ResizeObserver(mide); ro.observe(cv.parentElement!); mide(); trae();
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible && !raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } }); io.observe(cv);
  const it = setInterval(() => { if (!document.hidden && sim === null) trae(); }, 45000);
  raf = requestAnimationFrame(cuadro);
  cortar = () => { ac.abort(); ro.disconnect(); io.disconnect(); clearInterval(it); cancelAnimationFrame(raf); visible = false; cortar = () => {}; };
  document.addEventListener("astro:before-swap", () => cortar(), { once: true });
}
