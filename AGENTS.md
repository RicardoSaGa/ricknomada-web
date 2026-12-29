# Agente web de RickNómada

## Media kit y Anúnciate

Este flujo aplica a colaboraciones publicadas, cortes de métricas y cambios de oferta. La rama principal vigente es la referencia para empezar. Conserva cualquier cambio local pendiente y revisa el historial antes de actualizar.

1. Verifica el dato en la publicación o el reporte original. Registra en el espacio privado del proyecto la fuente, fecha, periodo y cambio. Los prospectos, mensajes, costos, tarifas y acuerdos privados quedan fuera de este repositorio público.
2. Actualiza los datos en su origen según la tabla. Cambia la fecha editorial `actualizado` solo al hacer una modificación real. Respeta las fechas de las métricas anteriores.
3. Ejecuta desde la raíz `node mediakit/crear.mjs` y luego `node mediakit/crear.mjs --check`. No edites a mano el HTML generado ni `anunciate.cifras`. El generador usa Node sin dependencias y funciona también con un checkout parcial si están las fotos.
4. Revisa el diff, los enlaces y el resultado en móvil y escritorio. Si cambiaste Astro, verifica también la compilación del sitio. Entrega una sola revisión reversible con fuentes y salidas. Respeta las autorizaciones de publicación del encargo. Comprueba el despliegue y las dos URL antes de marcarlo publicado. Registra la revisión y cualquier pendiente en el espacio privado.

| Cambio | Fuente única | Cómo actualizar |
|---|---|---|
| Nueva experiencia publicada | `mediakit/datos.json → casos` | Busca por identificador y enlace. Actualiza la fila existente o añade una con ID estable, enlace al minuto exacto, municipio, categoría, historia breve, foto propia y texto alternativo. Guarda la foto en `public/mediakit/img/`. Los tres primeros casos se muestran en portada y el resto se archiva automáticamente. Reordena según relevancia. |
| Cifras y comunidad | `mediakit/datos.json → redes` | Usa números enteros, fuente, fechas ISO del intervalo y del conteo de seguidores. Revisa el concepto y el desglose con cada cambio. Separa orgánico y anuncios. No sumes espectadores entre redes ni atribuyas publicaciones anteriores a un patrocinio. |
| Resultados por pieza | `mediakit/datos.json → videos, foto` | Actualiza por URL. Los videos del listado miden TikTok en Metricool. La foto de Dream Lagoons es independiente de Olivo House. Usa la fecha de corte de cada pieza. |
| Oferta de lugares | `src/data/sitio.json → anunciate.paquetes` | Ambas páginas leen los mismos planes. Mantén el campo de precio vacío. Revisa que quede claro qué se suma y qué es un plan mensual independiente. La producción sin publicación se cotiza por separado. |
| Oferta de productos | `mediakit/datos.json → productos` | Conserva los entregables salvo cambio comercial autorizado. La descripción resume lo que se ve en móvil. |
| Contacto | `src/data/sitio.json → monetizacion.whatsapp` | Valida los mensajes de cada plan, incluida la diferencia entre Protagonista de lugar y de producto. |

## Revisión antes de entregar

- Mantén el orden de portada, métricas, portafolio, planes y contacto. No abras nuevas secciones por cada negocio. Cambios de diseño van en `mediakit/estilo.css` y `mediakit/crear.mjs`.
- Prueba `/mediakit/`, `#colaboraciones`, `#lugares`, `#productos`, `#paquetes`, `#contacto` y `/anunciate/`. Comprueba pestañas, detalle móvil, fotos, videos, enlaces de WhatsApp sin enviar y navegación sin JavaScript. Verifica que se mantenga `noindex, nofollow`.
- Evita promesas de resultados, importes públicos, recorridos virtuales y fotos de gestos exagerados. Identifica las colaboraciones y separa permisos de uso orgánico, pauta, originales y exclusividad.
- Para un corte de datos, compara que los dos catálogos de planes sigan intactos. Para una nueva colaboración, comprueba que las métricas y demás casos sigan iguales. Si el cambio no generó diferencias, no redespliegues.

## Calidad de los artículos (AdSense)

AdSense rechazó el sitio el 25 dic 2026 por **contenido de bajo valor**. El 29 dic se corrigió lo que lo causaba. Para no regresar ahí:

1. Corre `npm run calidad` antes de cada push. Revisa los artículos publicados y marca los cortos, los que parecen a medias, los datos vencidos y las notas sin fuentes.
2. Un artículo de lugar se publica cuando contesta: cómo llegar y en qué vehículo, cuánto cuesta, cuánto se tarda, qué tan pesado es, qué llevar, qué salió mal y a quién no se lo recomienda. Guía: 500 palabras propias o más. Si no hay material para eso, se queda en borrador; no se rellena.
3. Nada de "todavía no grabo", "próximamente" ni secciones vacías. Lo que Ricardo no vivió lleva fuente. Si su dato y una fuente no coinciden, van los dos.
4. Los datos de campo salen de sus videos (las transcripciones), de los documentos del proyecto y de él. No se inventan escenas, horas ni opiniones suyas.
5. El script de anuncios solo carga en la portada y en los artículos (`anuncios` en `Layout.astro`). No lo agregues a páginas legales, de búsqueda, de etiquetas, de error, `/secretos/`, `/deseos/` ni `/anunciate/`.
6. Solo se indexan las etiquetas con introducción propia en `src/data/temas.ts`. Para sumar un tema, escribe su introducción; no quites el `noindex` de las demás.
7. Al cambiar un artículo, conserva `pubDatetime` y pon `modDatetime`: es la fecha que ve el lector y la que sale en el sitemap.
