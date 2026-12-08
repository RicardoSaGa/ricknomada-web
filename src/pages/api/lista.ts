import type { APIRoute } from "astro";
import { hashIp } from "@/lib/db";
import { DB, texto, json } from "@/lib/wrapped";
export const prerender = false;

// POST: alta en la lista gratis "Lugares secretos del mes"
export const POST: APIRoute = async ({ request }) => {
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch { return json({ error: "Datos inválidos" }, 400); }
  if (texto(b.web, 50)) return json({ ok: true }); // trampa para bots
  const correo = texto(b.correo, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(correo)) return json({ error: "Revisa tu correo" }, 400);
  if (b.acepto !== true) return json({ error: "Falta aceptar el aviso de privacidad" }, 400);
  const ip = await hashIp(request.headers.get("cf-connecting-ip") ?? "");
  const hoy = (await DB.prepare("SELECT COUNT(*) n FROM lista WHERE ip_hash=? AND creado > datetime('now','-1 day')").bind(ip).first<{ n: number }>())?.n ?? 0;
  if (hoy >= 5) return json({ ok: true });
  await DB.prepare(
    "INSERT INTO lista (correo, nombre, ciudad, interes, origen, pagaria, ip_hash) VALUES (?,?,?,?,?,?,?) ON CONFLICT(correo) DO UPDATE SET baja=0, interes=COALESCE(NULLIF(excluded.interes,''), interes), pagaria=COALESCE(NULLIF(excluded.pagaria,''), pagaria)"
  ).bind(correo, texto(b.nombre, 60), texto(b.ciudad, 60), texto(b.interes, 120), texto(b.origen, 80), texto(b.pagaria, 20), ip).run();
  return json({ ok: true });
};
