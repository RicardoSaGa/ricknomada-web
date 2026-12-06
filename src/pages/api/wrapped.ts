import type { APIRoute } from "astro";
import { hashIp } from "@/lib/db";
import { DB, texto, num, codigo, json } from "@/lib/wrapped";

export const prerender = false;
type N = { n: number };

// Guarda el Wrapped (sin datos personales) y regresa el ranking real + un link de reto.
export const POST: APIRoute = async ({ request }) => {
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  const cumbres = [...new Set((Array.isArray(b.cumbres) ? b.cumbres : []).map(x => texto(x, 40)).filter(Boolean))].slice(0, 400);
  if (!cumbres.length) return json({ error: "Elige al menos una cumbre" }, 400);
  const desnivel = Math.round(num(b.desnivel, 0, 300000) ?? 0);
  const km = num(b.km, 0, 20000);
  const nubes = Math.round(num(b.nubes, 0, 400) ?? 0);
  const fuente = texto(b.fuente, 30);
  const disp = texto(b.disp, 24);
  const apodo = texto(b.apodo, 60);
  const ip = await hashIp(request.headers.get("cf-connecting-ip") ?? "");

  const previo = disp ? await DB.prepare("SELECT id FROM wrapped WHERE disp=? ORDER BY id DESC LIMIT 1").bind(disp).first<{ id: number }>() : null;
  if (previo) {
    await DB.prepare("UPDATE wrapped SET num_cerros=?, metros=?, desnivel=?, km=?, nubes=?, cerros=?, fuente=?, apodo=? WHERE id=?")
      .bind(cumbres.length, desnivel, desnivel, km, nubes, JSON.stringify(cumbres), fuente, apodo, previo.id).run();
  } else {
    const hoy = (await DB.prepare("SELECT COUNT(*) n FROM wrapped WHERE ip_hash=? AND creado > datetime('now','-1 day')").bind(ip).first<N>())?.n ?? 0;
    if (hoy < 8) await DB.prepare("INSERT INTO wrapped (ip_hash,num_cerros,metros,desnivel,km,nubes,cerros,fuente,disp,apodo) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .bind(ip, cumbres.length, desnivel, desnivel, km, nubes, JSON.stringify(cumbres), fuente, disp, apodo).run();
  }

  const total = (await DB.prepare("SELECT COUNT(*) n FROM wrapped WHERE desnivel IS NOT NULL").first<N>())?.n ?? 0;
  const menos = (await DB.prepare("SELECT COUNT(*) n FROM wrapped WHERE desnivel IS NOT NULL AND desnivel < ?").bind(desnivel).first<N>())?.n ?? 0;
  const top = total ? Math.max(1, Math.round((100 * (total - menos)) / total)) : 100;
  // Cuántos de la comunidad subieron tus cumbres (solo se muestra con muestra suficiente)
  const porCumbre: Record<string, number> = {};
  if (total >= 30) for (const id of cumbres.slice(0, 5))
    porCumbre[id] = (await DB.prepare("SELECT COUNT(*) n FROM wrapped WHERE desnivel IS NOT NULL AND cerros LIKE ?").bind(`%"${id}"%`).first<N>())?.n ?? 0;

  // Link de reto para un amigo
  let reto: string | null = null;
  const r = b.reto as Record<string, unknown> | undefined;
  if (r && typeof r === "object") {
    reto = codigo();
    const datos = { alias: texto(r.alias, 30), apodo, n: cumbres.length, desnivel, km, alta: texto(r.alta, 60), altaM: num(r.altaM, 0, 6000) };
    await DB.prepare("INSERT INTO retos (id, datos) VALUES (?,?)").bind(reto, JSON.stringify(datos)).run();
  }
  return json({ total, top, porCumbre, reto });
};
