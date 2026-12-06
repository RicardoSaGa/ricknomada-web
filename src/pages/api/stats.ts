import type { APIRoute } from "astro";
import { db } from "@/lib/db";
export const prerender = false;
export const GET: APIRoute = async () =>
  Response.json(await db.prepare("SELECT COUNT(*) total, ROUND(AVG(num_cerros),1) promedio, SUM(nubes) nubes, SUM(desnivel) desnivel FROM wrapped").first());
