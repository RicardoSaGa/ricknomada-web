# ricknomada.com

Base: tema AstroPaper (MIT) para Astro, rediseñado por completo para RickNómada.

## Correrlo en tu compu
Necesitas Node.js 22.23.4 o más nuevo.
```
npm install
npm run dev        → http://localhost:4321  (modo edición, se actualiza al guardar)
```
Para probarlo como quedará en el VPS:
```
npm run build
npm start          → http://localhost:4321
```

## Dónde se cambia cada cosa
| Qué | Archivo |
|---|---|
| AdSense, botón de café, WhatsApp, links de afiliado | `src/monetizacion.ts` |
| Artículos (uno por lugar) | `src/content/posts/*.md` |
| Fotos de los artículos | `src/assets/rutas/<lugar>/` |
| Quién soy, contacto, privacidad | `src/content/pages/*.md` |
| Colores y fuentes | `src/styles/theme.css` |
| Inicio | `src/pages/index.astro` |
| Paquetes para negocios | `src/pages/anunciate.astro` |
| Cerros del Wrapped | `public/wrapped/cerros-nl.json` (`npm run cerros` trae todos los de NL) |

## Escribir un artículo nuevo
Copia uno de `src/content/posts/`, cambia el nombre del archivo (será la URL) y llena los datos de arriba:
`portada`, `municipio`, `comoLlegar`, `costo`, `horario`, `tiempo`, `dificultad`, `mapa`, `video` (id de YouTube), `galeria` y `cerca` (negocios; con `patrocinado: true` si te pagan).
Temas que ya usa la portada: cerros, cascadas, miradores, madrugada, gratis, viajes.

## Activar AdSense
1. Pega tu `ca-pub-...` en `adsenseClient` de `src/monetizacion.ts`.
2. `ricknomada.com/ads.txt` se genera solo.
3. Cuando AdSense apruebe, crea bloques de anuncios y pega sus IDs en `slots`. Mientras, funcionan los anuncios automáticos.

## Pasarlo al VPS
- `npm run build`, luego `npm start` con pm2, detrás de Nginx con HTTPS.
- Variable `WRAPPED_SAL` con un texto secreto. El ranking se guarda en `data/wrapped.db`.

## Publicar en Cloudflare
Doble clic en **PUBLICAR.bat**. La primera vez te pide autorizar Cloudflare en Chrome (Allow).
Queda en https://ricknomada.<tu-subdominio>.workers.dev y, cuando conectes el dominio, en ricknomada.com.
El ranking del Wrapped vive en la base D1 "ricknomada".
