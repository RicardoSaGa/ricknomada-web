import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { hashIp } from "@/lib/db";
import { DB, json } from "@/lib/wrapped";
import { limpiar, revisar, MAX_MENSAJE, MAX_NOMBRE } from "@/lib/filtroDeseos";
export const prerender = false;

const CIERRE = Date.parse("2027-01-01T00:00:00-06:00");
const POR_IP = 12, POR_DIA = 1500; // varias personas comparten IP en casa o con datos del celular
type Fila = { id: number; secreto: number; tipo: string; color: number; nombre: string | null; mensaje: string | null; estado: string };

const leer = async (request: Request, max: number) => {
  const o = request.headers.get("origin");
  if (o && o !== new URL(request.url).origin) return null;
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return null;
  const t = await request.text();
  if (t.length > max) return null;
  try { const b = JSON.parse(t); return b && typeof b === "object" ? (b as Record<string, unknown>) : null; } catch { return null; }
};

// Lista pública: de las que están en revisión solo se sabe que existen
export const GET: APIRoute = async ({ request }) => {
  const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  const llave = new Request(new URL("/api/deseos", request.url));
  const hit = await cache?.match(llave);
  if (hit) return hit;
  const total = (await DB.prepare("SELECT COUNT(*) n FROM deseos WHERE estado!='oculto'").first<{ n: number }>())?.n ?? 0;
  const { results } = await DB.prepare("SELECT id, secreto, tipo, color, nombre, mensaje, estado FROM deseos WHERE estado!='oculto' ORDER BY id DESC LIMIT 400").all<Fila>();
  const deseos = results.map(r => ({
    id: r.id, c: r.color, t: r.tipo, e: r.secreto ? "s" : r.estado === "aprobado" ? "a" : "r",
    ...(!r.secreto && r.estado === "aprobado" ? { n: r.nombre, m: r.mensaje } : {}),
  }));
  const res = json({ total, deseos }, 200, "public, max-age=10");
  await cache?.put(llave, res.clone());
  return res;
};

export const POST: APIRoute = async ({ request }) => {
  const b = await leer(request, 6000);
  if (!b) return json({ error: "No se pudo leer tu carta." }, 400);
  if (limpiar(b.web, 50)) return json({ ok: true, id: 0 }); // trampa para bots
  if (Date.now() >= CIERRE) return json({ error: "La nave ya despegó. ¡Nos vemos el próximo año!" }, 403);
  const secreto = b.secreto === true;
  const tipo = b.tipo === "gracias" ? "gracias" : "deseo";
  const color = Math.min(4, Math.max(0, Math.trunc(Number(b.color)) || 0));
  // De una secreta se ignora cualquier texto que llegue
  const nombre = secreto ? null : limpiar(b.nombre, MAX_NOMBRE), mensaje = secreto ? null : limpiar(b.mensaje, MAX_MENSAJE);
  if (!secreto) {
    if (!nombre || !mensaje || mensaje.length < 3) return json({ error: "Falta tu nombre o tu mensaje." }, 400);
    const mal = revisar(nombre) ?? revisar(mensaje);
    if (mal) return json({ error: mal }, 400);
  }
  // Turnstile: sin llave configurada no se acepta nada
  const clave = (env as unknown as { TURNSTILE_SECRET?: string }).TURNSTILE_SECRET;
  const ipReal = request.headers.get("cf-connecting-ip") ?? "";
  const ficha = typeof b.ficha === "string" ? b.ficha.slice(0, 2048) : "";
  if (!clave || !ficha) return json({ error: "Falta la verificación. Intenta otra vez." }, 403);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secret: clave, response: ficha, remoteip: ipReal }) });
    if (!((await r.json()) as { success?: boolean }).success) return json({ error: "No pasó la verificación. Intenta otra vez." }, 403);
  } catch { return json({ error: "No se pudo verificar. Intenta en un momento." }, 503); }

  const ip = await hashIp(ipReal);
  const cuenta = await DB.prepare("SELECT COUNT(*) total, COALESCE(SUM(ip_hash=?),0) mias, COALESCE(SUM(mensaje IS NOT NULL AND mensaje=?),0) iguales FROM deseos WHERE creado > datetime('now','-1 day')").bind(ip, mensaje ?? "").first<{ total: number; mias: number; iguales: number }>();
  if ((cuenta?.mias ?? 0) >= POR_IP) return json({ error: "Ya salieron muchas cartas desde tu conexión hoy. Intenta mañana." }, 429);
  if ((cuenta?.total ?? 0) >= POR_DIA) return json({ error: "La nave se llenó por hoy. Intenta mañana." }, 429);
  if ((cuenta?.iguales ?? 0) >= 3) return json({ error: "Ese mensaje ya llegó varias veces. Escríbelo con tus palabras." }, 429);
  const fila = await DB.prepare("INSERT INTO deseos (secreto, tipo, color, nombre, mensaje, permiso_video, estado, ip_hash) VALUES (?,?,?,?,?,?,?,?) RETURNING id")
    .bind(secreto ? 1 : 0, tipo, color, nombre, mensaje, !secreto && b.permiso === true ? 1 : 0, secreto ? "aprobado" : "pendiente", ip).first<{ id: number }>();
  return json({ ok: true, id: fila?.id ?? 0 });
};

// Reportar: con 3 reportes de conexiones distintas la carta regresa a revisión
export const PUT: APIRoute = async ({ request }) => {
  const b = await leer(request, 200);
  const id = Math.trunc(Number(b?.reportar));
  if (!b || !(id > 0)) return json({ error: "Datos inválidos" }, 400);
  const ip = await hashIp(request.headers.get("cf-connecting-ip") ?? "");
  const hoy = (await DB.prepare("SELECT COUNT(*) n FROM deseos_reportes WHERE ip_hash=? AND creado > datetime('now','-1 day')").bind(ip).first<{ n: number }>())?.n ?? 0;
  if (hoy < 10) {
    await DB.prepare("INSERT OR IGNORE INTO deseos_reportes (deseo, ip_hash) SELECT id, ? FROM deseos WHERE id=? AND secreto=0 AND estado='aprobado'").bind(ip, id).run();
    await DB.prepare("UPDATE deseos SET estado='pendiente' WHERE id=? AND secreto=0 AND estado='aprobado' AND (SELECT COUNT(*) FROM deseos_reportes WHERE deseo=?)>=3").bind(id, id).run();
  }
  return json({ ok: true });
};
