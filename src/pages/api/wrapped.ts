import type { APIRoute } from "astro";
import { db, hashIp, cerros } from "@/lib/db";

export const prerender = false;
type N = { n: number };

export const POST: APIRoute = async ({ request, url }) => {
  let body: { cerros?: string[]; nubes?: string[] } = {};
  try { body = await request.json(); } catch { return new Response("JSON inválido", { status: 400 }); }
  const lista = await cerros(url.origin);
  const porId = new Map(lista.map(c => [c.id, c]));
  const ids = [...new Set((body.cerros ?? []).filter(id => porId.has(id)))].slice(0, 300);
  const nubes = [...new Set((body.nubes ?? []).filter(id => ids.includes(id)))];
  if (!ids.length) return Response.json({ error: "Elige al menos un cerro" }, { status: 400 });

  const metros = ids.reduce((s, id) => s + (porId.get(id)?.altura ?? 0), 0);
  const ip = await hashIp(request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "");
  const hoy = (await db.prepare(`SELECT COUNT(*) n FROM wrapped WHERE ip_hash=? AND creado > datetime('now','-1 day')`).bind(ip).first<N>())?.n ?? 0;
  if (hoy < 5) await db.prepare(`INSERT INTO wrapped (ip_hash,num_cerros,metros,nubes,cerros) VALUES (?,?,?,?,?)`).bind(ip, ids.length, metros, nubes.length, JSON.stringify(ids)).run();

  const total = (await db.prepare("SELECT COUNT(*) n FROM wrapped").first<N>())?.n ?? 0;
  const menos = (await db.prepare("SELECT COUNT(*) n FROM wrapped WHERE num_cerros < ?").bind(ids.length).first<N>())?.n ?? 0;
  const top = total ? Math.max(1, Math.round((100 * (total - menos)) / total)) : 100;
  return Response.json({ total, top });
};
