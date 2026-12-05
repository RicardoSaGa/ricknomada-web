import { env } from "cloudflare:workers";

// Ranking del Senderismo Wrapped en Cloudflare D1 (binding "DB" en wrangler.jsonc)
type D1 = {
  prepare(q: string): { bind(...v: unknown[]): { first<T>(): Promise<T | null>; run(): Promise<unknown> }; first<T>(): Promise<T | null> };
};
export const db = (env as unknown as { DB: D1 }).DB;

const SAL = (env as unknown as { WRAPPED_SAL?: string }).WRAPPED_SAL || "ricknomada-wrapped";
export async function hashIp(ip: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(SAL + ip));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

export type Cerro = { id: string; nombre: string; altura: number | null };
export async function cerros(origin: string): Promise<Cerro[]> {
  // Se lee de los archivos estáticos con el binding ASSETS (un Worker no puede pedirse a sí mismo por URL)
  const assets = (env as unknown as { ASSETS: { fetch(u: string): Promise<Response> } }).ASSETS;
  const r = await assets.fetch(new URL("/wrapped/cerros-nl.json", origin).toString());
  return ((await r.json()) as { cerros: Cerro[] }).cerros;
}
