import type { APIRoute } from "astro";
import { DB, texto, num, codigo, json } from "@/lib/wrapped";
export const prerender = false;

type Miembro = { nombre: string; datos: string };
async function resumen(c: string) {
  const g = await DB.prepare("SELECT nombre FROM grupos WHERE codigo=?").bind(c).first<{ nombre: string }>();
  if (!g) return null;
  const { results } = await DB.prepare("SELECT nombre, datos FROM grupo_miembros WHERE codigo=? ORDER BY actualizado DESC LIMIT 300").bind(c).all<Miembro>();
  const miembros = (results ?? []).map(m => ({ nombre: m.nombre, ...JSON.parse(m.datos) })) as { nombre: string; desnivel: number; n: number; cumbres: string[] }[];
  const unicas = new Set(miembros.flatMap(m => m.cumbres ?? []));
  return {
    codigo: c, nombre: g.nombre, miembros: miembros.map(({ nombre, desnivel, n }) => ({ nombre, desnivel, n })).sort((a, b) => b.desnivel - a.desnivel),
    desnivel: miembros.reduce((s, m) => s + (m.desnivel || 0), 0), cumbresUnicas: unicas.size,
  };
}

export const GET: APIRoute = async ({ url }) => {
  const r = await resumen(texto(url.searchParams.get("c"), 12).toLowerCase());
  return r ? json(r) : json({ error: "Ese código no existe" }, 404);
};

export const POST: APIRoute = async ({ request }) => {
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  if (b.accion === "crear") {
    const nombre = texto(b.nombre, 40) || "Mi club";
    const c = codigo(6);
    await DB.prepare("INSERT INTO grupos (codigo, nombre) VALUES (?,?)").bind(c, nombre).run();
    return json({ codigo: c, nombre });
  }
  const c = texto(b.codigo, 12).toLowerCase(), disp = texto(b.disp, 24);
  if (!c || !disp) return json({ error: "Faltan datos" }, 400);
  if (!(await DB.prepare("SELECT 1 FROM grupos WHERE codigo=?").bind(c).first())) return json({ error: "Ese código no existe" }, 404);
  const d = (b.datos ?? {}) as Record<string, unknown>;
  const datos = { desnivel: Math.round(num(d.desnivel, 0, 300000) ?? 0), n: Math.round(num(d.n, 0, 400) ?? 0),
    cumbres: (Array.isArray(d.cumbres) ? d.cumbres : []).map(x => texto(x, 40)).slice(0, 400) };
  await DB.prepare("INSERT INTO grupo_miembros (codigo, disp, nombre, datos) VALUES (?,?,?,?) ON CONFLICT(codigo, disp) DO UPDATE SET nombre=excluded.nombre, datos=excluded.datos, actualizado=datetime('now')")
    .bind(c, disp, texto(b.nombre, 30) || "Anónimo", JSON.stringify(datos)).run();
  return json(await resumen(c));
};
