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
