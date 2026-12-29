/**
 * Temas del sitio. Los que están en `temas` tienen introducción propia y se indexan en Google;
 * las demás etiquetas sirven para navegar, pero llevan noindex para no crear páginas repetidas.
 */
type Tema = { corto: string; titulo: string; descripcion: string; intro: string };

export const temas: Record<string, Tema> = {
  cerros: {
    corto: "Cerros",
    titulo: "Cerros y cumbres cerca de Monterrey",
    descripcion: "Los cerros que he subido en Nuevo León: por dónde se entra, cuánto se tarda y qué tan pesado es cada uno.",
    intro: `<p>Aquí están los cerros que he subido yo, desde el que haces en media hora con puros escalones (<a href="/posts/loma-larga-mirador-cristal/">Loma Larga</a>) hasta el que te deja las piernas temblando (<a href="/posts/cerro-de-la-silla-pico-antenas/">Pico Antenas del Cerro de la Silla</a>). En cada guía te digo por dónde entré, cuánto me tomó y en qué parte hay que ir con cuidado.</p><p>Tres cosas valen para todos: sal temprano, avísale a alguien a cuál vas y lleva más agua de la que crees. Si quieres compararlos en una tabla, está en <a href="/posts/cerros-para-subir-en-invierno-monterrey/">4 cerros para subir en invierno</a>.</p>`,
  },
  cascadas: {
    corto: "Cascadas y charcos",
    titulo: "Cascadas, ríos y charcos de Nuevo León",
    descripcion: "Dónde hay agua cerca de Monterrey: qué camino aguanta tu carro, cuánto se camina y cuánto cobran.",
    intro: `<p>En Nuevo León el agua va y viene. La Huasteca pasa meses seca y de repente el río cruza la carretera; Chipitín tenía la poza llena cuando fui, pero hay que llegar en 4x4 o en moto. Por eso cada guía dice <strong>cuándo fui</strong> y cómo estaba ese día.</p><p>Si solo tienes medio día o vas con niños, mira primero la comparación de <a href="/posts/cascadas-cerca-de-monterrey/">cascadas y charcos cerca de Monterrey</a>. Y si hay aviso de lluvia fuerte, deja el plan para otro fin: las crecidas bajan por los mismos cañones donde uno se mete a nadar.</p>`,
  },
  miradores: {
    corto: "Miradores",
    titulo: "Miradores para ver Monterrey desde arriba",
    descripcion: "Dónde ver la ciudad y la sierra desde lo alto: los que son gratis, los que se suben a pie y a cuáles llegas en carro.",
    intro: `<p>Monterrey se entiende mejor desde arriba. En esta lista hay miradores de ciudad, como el de piso de cristal de la <a href="/posts/loma-larga-mirador-cristal/">Loma Larga</a>, y otros de sierra, como la cortina de la <a href="/posts/presa-rompepicos-la-huasteca/">Presa Rompepicos</a>, donde lo que ves es el cañón completo.</p><p>Para fotos, la última hora de sol es la buena. Para cama de nubes, la mañana después de un frente frío: ahí te explico <a href="/posts/temporada-frentes-frios-cama-de-nubes-2026/">qué señales reviso antes de salir</a>.</p>`,
  },
  gratis: {
    corto: "Planes gratis",
    titulo: "Planes gratis en Monterrey y Nuevo León",
    descripcion: "Lugares y eventos donde la entrada no cuesta, con lo que sí vas a gastar: estacionamiento, comida y gasolina.",
    intro: `<p>"Gratis" casi nunca quiere decir cero pesos: la entrada no cuesta, pero está el estacionamiento, la gasolina y el elote. En estas guías te digo qué es gratis de verdad y en qué se te va el dinero.</p><p>Si quieres agua caliente sin pagar entrada, está <a href="/posts/el-banito-aguas-termales-santiago/">El Bañito</a>, en Santiago. Si quieres vista, la <a href="/posts/loma-larga-mirador-cristal/">Loma Larga</a>. Los precios y las reglas cambian, así que fíjate en la fecha de cada artículo.</p>`,
  },
  "la-huasteca": {
    corto: "La Huasteca",
    titulo: "La Huasteca, Santa Catarina: qué hacer y cómo está",
    descripcion: "Guías del cañón de La Huasteca: el agua, La Rayita, la Presa Rompepicos y dónde desayunar con vista a las paredes.",
    intro: `<p>He ido a La Huasteca en moto, de día y de noche, con el cañón seco y con el río corriendo encima de la carretera. Es una sola entrada y un solo camino, pero cabe un día entero: <a href="/posts/huasteca-cafe-canon-rompepicos/">este es el plan que hice yo</a>, de desayuno a presa.</p><p>Antes de ir revisa si hay lluvias. En octubre de 2026 el municipio cerró el paso a visitantes por la crecida del río, y no es exageración: el agua baja justo por donde pasan los carros.</p>`,
  },
  santiago: {
    corto: "Santiago",
    titulo: "Santiago, Nuevo León: cascadas, presa y pueblo",
    descripcion: "Qué hacer en Santiago: La Boca en kayak, las termales de El Bañito, la cascada Chipitín y la plaza en Navidad.",
    intro: `<p>Para mi gusto, Santiago es el municipio con los mejores lugares de naturaleza de Nuevo León. Tiene de todo: la <a href="/posts/presa-la-boca-kayak-el-flotante/">Presa La Boca</a> a menos de una hora de Monterrey, aguas termales gratis en <a href="/posts/el-banito-aguas-termales-santiago/">El Bañito</a> y, sierra adentro, <a href="/posts/cascada-chipitin/">El Chipitín</a>.</p><p>Ojo con las distancias: el pueblo y la presa se hacen en cualquier carro, pero Chipitín está en Potrero Redondo y pide 4x4 y el día completo. No los juntes en la misma salida.</p>`,
  },
  presas: {
    corto: "Presas",
    titulo: "Presas de Nuevo León: cómo están y cuáles visitar",
    descripcion: "La Boca, Rompepicos, Cerro Prieto y El Cuchillo: cuánta agua tienen y qué se puede hacer en las que he visitado.",
    intro: `<p>Hay presas para guardar agua y presas para frenarla. <a href="/posts/presa-la-boca-kayak-el-flotante/">La Boca</a> es de las primeras: se rema, se come y se pasea por el malecón. La <a href="/posts/presa-rompepicos-la-huasteca/">Rompepicos</a> es de las segundas, y por eso casi siempre la vas a ver seca.</p><p>Los niveles los saco de los reportes de Conagua y les pongo la fecha del corte: aquí está <a href="/posts/nivel-presas-nuevo-leon-diciembre-2026/">el de diciembre de 2026</a>.</p>`,
  },
  navidad: {
    corto: "Navidad",
    titulo: "Navidad en Monterrey: luces, pistas de hielo y nieve",
    descripcion: "Los eventos navideños de 2026 que fui a ver en Monterrey, San Pedro, Apodaca y Santiago, con fechas de cierre.",
    intro: `<p>En diciembre de 2026 anduve de plaza en plaza: Macro Navidad y Regia Navidad, el show sobre hielo de Apodaca, los pinos de San Pedro y la plaza de Santiago. La lista completa con fechas está en <a href="/posts/navidad-monterrey-2026-luces-pistas-de-hielo/">Navidad 2026 en Monterrey</a>.</p><p>Varios terminan entre el 6 y el 15 de enero de 2027. Después de eso estas páginas se quedan como referencia para la siguiente temporada: te sirven para saber cómo se ponen de gente y dónde estacionarte.</p>`,
  },
};

const nombres: Record<string, string> = {
  agua: "Agua", "aguas-termales": "Aguas termales", allende: "Allende", apodaca: "Apodaca", "cerro-de-la-silla": "Cerro de la Silla",
  dron: "Tomas con dron", "doctor-gonzalez": "Doctor González", guadalupe: "Guadalupe", juarez: "Juárez", kayak: "Kayak", madrugada: "Amaneceres y madrugada", monterrey: "Monterrey",
  moto: "Rutas en moto", noticias: "Noticias", planes: "Planes de un día", "san-pedro": "San Pedro", "santa-catarina": "Santa Catarina",
  tips: "Consejos de viaje", viajes: "Viajes", pueblos: "Pueblos", chipinque: "Chipinque", parques: "Parques",
};

/** Nombre para mostrar de una etiqueta: el del tema, el de la tabla o la etiqueta con mayúscula inicial. */
export function nombreTema(slug: string, original: string) {
  if (temas[slug]) return temas[slug].corto;
  if (nombres[slug]) return nombres[slug];
  const s = original.replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
