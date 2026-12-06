import type { APIRoute } from "astro";
import { hashIp } from "@/lib/db";
import { DB, texto, num, json } from "@/lib/wrapped";
export const prerender = false;

// GET: cumbres propuestas por usuarios que ya aprobó el admin (se suman al catálogo)
export const GET: APIRoute = async () => {
  const { results } = await DB.prepare("SELECT id, nombre, cerro, estado_mx, lat, lon, altura, base FROM sugerencias WHERE estado='aprobada' ORDER BY id").all();
  return json({ cumbres: results ?? [] }, 200, "public, max-age=300");
};

// POST: propuesta nueva (el usuario la usa al instante; aquí queda pendiente de validar)
export const POST: APIRoute = async ({ request }) => {
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  const nombre = texto(b.nombre, 60), lat = num(b.lat, 14, 33), lon = num(b.lon, -118, -86);
  if (!nombre || lat === null || lon === null) return json({ error: "Falta nombre o punto en el mapa" }, 400);
  const ip = await hashIp(request.headers.get("cf-connecting-ip") ?? "");
  const hoy = (await DB.prepare("SELECT COUNT(*) n FROM sugerencias WHERE ip_hash=? AND creado > datetime('now','-1 day')").bind(ip).first<{ n: number }>())?.n ?? 0;
  if (hoy >= 15) return json({ ok: true });
  await DB.prepare("INSERT INTO sugerencias (nombre, cerro, estado_mx, lat, lon, altura, base, notas, disp, ip_hash) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .bind(nombre, texto(b.cerro, 60), texto(b.estado, 40), lat, lon, num(b.altura, 0, 5700), num(b.base, 0, 5700), texto(b.notas, 300), texto(b.disp, 24), ip).run();
  return json({ ok: true });
};
