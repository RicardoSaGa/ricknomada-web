import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

// Estadísticas propias: vistas y clics. No guarda IP ni datos personales.
export const prerender = false;
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime/i;
const corta = (v: unknown, n = 160) => (typeof v === "string" ? v.slice(0, n) : null);

export const POST: APIRoute = async ({ request }) => {
  const ua = request.headers.get("user-agent") ?? "";
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(await request.text()); } catch { return new Response(null, { status: 400 }); }
  const tipo = b.t === "clic" ? "clic" : "vista";
  const cf = (request as unknown as { cf?: Record<string, string> }).cf ?? {};
  let ref: string | null = null;
  try { const r = corta(b.r, 400); if (r) { const h = new URL(r).hostname.replace(/^www\./, ""); ref = h.endsWith("ricknomada.com") ? null : h; } } catch { /* sin referencia */ }
  const disp = /tablet|ipad/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "celular" : "computadora";
  const db = (env as unknown as { DB: D1Database }).DB;
  await db.prepare(`INSERT INTO eventos (tipo,ruta,etiqueta,destino,pais,region,ciudad,disp,ref,utm_source,utm_campaign,visitante) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(tipo, corta(b.p, 200), corta(b.l, 80), corta(b.d, 120), cf.country ?? null, cf.region ?? null, cf.city ?? null, disp, ref, corta(b.us, 60), corta(b.uc, 80), corta(b.v, 16))
    .run();
  return new Response(null, { status: 204 });
};
