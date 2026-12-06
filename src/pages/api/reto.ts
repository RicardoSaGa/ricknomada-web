import type { APIRoute } from "astro";
import { DB, texto, json } from "@/lib/wrapped";
export const prerender = false;
export const GET: APIRoute = async ({ url }) => {
  const r = await DB.prepare("SELECT datos FROM retos WHERE id=?").bind(texto(url.searchParams.get("id"), 12)).first<{ datos: string }>();
  return r ? json(JSON.parse(r.datos), 200, "public, max-age=300") : json({ error: "No existe" }, 404);
};
