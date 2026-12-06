import { env } from "cloudflare:workers";
// Utilidades del Senderismo Wrapped v2 (D1 binding "DB")
export const DB = (env as unknown as { DB: D1Database }).DB;
export const texto = (v: unknown, n = 80) => (typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, n) : "");
export const num = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
export const codigo = (n = 7) => {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b % abc.length]).join("");
};
export const json = (d: unknown, status = 200, cache = "no-store") =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", "cache-control": cache } });
