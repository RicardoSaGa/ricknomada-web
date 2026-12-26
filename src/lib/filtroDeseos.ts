// Reglas de las cartas. Se usan igual en el navegador (aviso rápido) y en el servidor (la que cuenta).
export const MAX_NOMBRE = 24, MAX_MENSAJE = 200;
export const limpiar = (v: unknown, n: number) =>
  typeof v !== "string" ? "" : v.normalize("NFKC").replace(/[\p{Cc}\p{Cf}\p{Co}<>]/gu, " ").replace(/\p{M}{3,}/gu, "").replace(/\s+/g, " ").trim().slice(0, n);
const plano = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[013457@$]/g, c => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" })[c]!).replace(/(.)\1{2,}/g, "$1");
const FEAS = /\b(put[oa]s?|putit[oa]s?|pinche?s?|ping[ao]s?|verg(a|as|ota)|ching(a|ar|ad[oa]s?|as|uen|ue|ate)|pendej[oa]s?|cul(o|er[oa]s?)|mames|mamad(a|as|or)|joto?s?|marica(s|on|ones)?|panoch[ao]s?|cabron(a|es)?|mierda|cog(er|erte|iendo)|porno?|xxx|onlyfans|fuck\w*|bitch|nigg\w*|dick|pussy)\b/;
export function revisar(texto: string): string | null {
  if (/https?:|www\.|\b[\w-]+\s?\.\s?(com|mx|net|org|info|xyz|top|shop|link|ru|io|me|ly|gg)\b/i.test(texto)) return "Sin enlaces, porfa.";
  if (/[^\s@]+@[^\s@]+/.test(texto) || /(^|\s)@\w{3,}/.test(texto)) return "No pongas correos ni cuentas de redes.";
  if (/(?:\d[\s().-]*){8,}/.test(texto)) return "No pongas teléfonos ni números de cuenta.";
  if (FEAS.test(plano(texto))) return "Hay una palabra que no podemos subir a la nave. Cámbiala, porfa.";
  return null;
}
// Si alguien la está pasando mal, el aviso sale en su pantalla (también en las secretas, que nunca llegan al servidor).
export const necesitaApoyo = (s: string) =>
  /(suicid|quitarme la vida|matarme|no quiero (seguir )?vivi|ya no quiero vivir|quiero morir|acabar con mi vida|hacerme dano)/.test(plano(s));
