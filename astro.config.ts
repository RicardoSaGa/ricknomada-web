import {
  defineConfig,
  envField,
  svgoOptimizer,
} from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import rehypeCallouts from "rehype-callouts";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import { rehypeTableWrapper } from "./src/utils/rehypeTableWrapper";
import {
  inlineTocDeprecation,
  rehypeInlineToc,
} from "./src/utils/rehypeInlineToc";
import config from "./astro-paper.config";
import cloudflare from "@astrojs/cloudflare";
import { existsSync, readFileSync } from "node:fs";
import { temas } from "./src/data/temas";

/** Última fecha del artículo (modDatetime o, si no hay, pubDatetime) para el sitemap. */
function fechaArticulo(slug: string) {
  const ruta = new URL(`./src/content/posts/${slug}.md`, import.meta.url);
  if (!existsSync(ruta)) return undefined;
  const texto = readFileSync(ruta, "utf8");
  const valor = /^modDatetime: *(\S+)/m.exec(texto)?.[1] ?? /^pubDatetime: *(\S+)/m.exec(texto)?.[1];
  const fecha = valor ? new Date(valor) : undefined;
  return fecha && !Number.isNaN(fecha.getTime()) ? fecha.toISOString() : undefined;
}

export default defineConfig({
  site: config.site.url,
  // Páginas estáticas + /api/* en un Worker de Cloudflare (ranking del Wrapped en D1)
  adapter: cloudflare({ imageService: "compile" }),
  image: { responsiveStyles: true },
  integrations: [
    mdx(),
    sitemap({
      // Fuera del sitemap: panel, búsqueda, archivo, lista por correo, páginas 2, 3… del listado,
      // la nave de Año Nuevo (temporal) y las etiquetas que no son tema principal.
      filter: page => {
        const ruta = new URL(page).pathname;
        if (/^\/(panel|search|archives|santa|secretos|deseos|basilica|santiago)(\/|$)/.test(ruta)) return false;
        if (/^\/posts\/\d+\/?$/.test(ruta)) return false;
        const tema = ruta.match(/^\/tags\/([^/]+)\/?$/);
        if (/^\/tags(\/|$)/.test(ruta)) return !!tema && tema[1] in temas;
        return true;
      },
      serialize: item => {
        const slug = new URL(item.url).pathname.match(/^\/posts\/([^/]+)\/$/)?.[1];
        const fecha = slug && fechaArticulo(slug);
        return fecha ? { ...item, lastmod: fecha } : item;
      },
    }),
    inlineTocDeprecation(),
  ],
  i18n: {
    locales: ["es"],
    defaultLocale: "es",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  markdown: {
    // Deprecated: the theme no longer uses remark-toc or remark-collapse. They
    // stay in package.json so a customised config importing them still builds,
    // and are removed in v8.
    processor: unified({
      rehypePlugins: [
        rehypeHeadingIds,
        rehypeInlineToc,
        rehypeCallouts,
        rehypeTableWrapper,
      ],
    }),
    shikiConfig: {
      themes: { light: "min-light", dark: "night-owl" },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  env: {
    schema: {
      PUBLIC_ADSENSE_CLIENT: envField.string({ access: "public", context: "client", optional: true }),
      PUBLIC_GA_ID: envField.string({ access: "public", context: "client", optional: true }),
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
    },
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
});
