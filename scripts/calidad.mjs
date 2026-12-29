// Control de calidad de los artículos publicados. Uso: npm run calidad
// Solo avisa (no detiene el despliegue). Reglas en AGENTS.md, "Calidad de los artículos (AdSense)".
import { readdirSync, readFileSync } from "node:fs";

const DIR = new URL("../src/content/posts/", import.meta.url);
const MIN = { lugar: 500, noticia: 350 };
const A_MEDIAS = /todav[ií]a no (grabo|he grabado|voy)|pr[oó]ximamente|muy pronto|voy a regresar a grabar|se me quedaron .* pendientes/i;
const VENCIDO = /^## (esta semana|hoy|este fin de semana)\b/im;

let publicados = 0, avisos = 0;
for (const archivo of readdirSync(DIR).filter(a => a.endsWith(".md")).sort()) {
  const texto = readFileSync(new URL(archivo, DIR), "utf8");
  const [, fm = "", cuerpo = ""] = texto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  if (/^draft: *true/m.test(fm)) continue;
  publicados++;
  const tipo = /^tipo: *noticia/m.test(fm) ? "noticia" : "lugar";
  const palabras = (cuerpo.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\]\([^)]*\)/g, "]").match(/[\p{L}\p{N}]+/gu) ?? []).length;
  const p = [];
  if (palabras < MIN[tipo]) p.push(`corto: ${palabras} palabras (guía ${MIN[tipo]})`);
  if (A_MEDIAS.test(cuerpo)) p.push("suena a que está a medias");
  if (VENCIDO.test(cuerpo)) p.push('tiene una sección "esta semana / hoy" que se vence');
  if (tipo === "noticia" && !/^fuentes:/m.test(fm)) p.push("noticia sin fuentes");
  if (!/\]\(\/posts\//.test(cuerpo)) p.push("sin enlaces a otros artículos");
  if (!/^portadaAlt:/m.test(fm)) p.push("portada sin texto alternativo");
  if (p.length) { avisos++; console.log(`• ${archivo.replace(".md", "")}\n    ${p.join("\n    ")}`); }
}
console.log(`\n${publicados} publicados, ${avisos} con avisos.`);
