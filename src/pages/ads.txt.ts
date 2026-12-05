import type { APIRoute } from "astro";
import { monetizacion } from "@/monetizacion";
import { PUBLIC_ADSENSE_CLIENT } from "astro:env/client";

// AdSense pide este archivo en ricknomada.com/ads.txt
export const GET: APIRoute = () => {
  const client = (monetizacion.adsenseClient || PUBLIC_ADSENSE_CLIENT || "").replace("ca-", "");
  const body = client ? `google.com, ${client}, DIRECT, f08c47fec0942fa0\n` : "# Falta configurar el ID de AdSense en src/monetizacion.ts\n";
  return new Response(body, { headers: { "Content-Type": "text/plain" } });
};
