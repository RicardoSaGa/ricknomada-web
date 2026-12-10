import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";

export const BLOG_PATH = "src/content/posts";

const posts = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${BLOG_PATH}` }),
  schema: ({ image }) =>
    z.object({
      author: z.string().default(config.site.author),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string(),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string()).default(["others"]),
      ogImage: image().or(z.string()).optional(),
      description: z.string(),
      canonicalURL: z.string().optional(),
      hideEditPost: z.boolean().optional(),
      hideToc: z.boolean().optional(),
      // An empty value means "not set", so the site timezone applies.
      // RickNómada
      nieve: z.boolean().optional(),
      tipo: z.enum(["lugar", "noticia"]).default("lugar"),
      fuentes: z.array(z.object({ nombre: z.string(), url: z.string() })).default([]),
      credito: z.object({ autor: z.string(), licencia: z.string(), url: z.string().optional() }).optional(),
      portada: image().optional(),
      portadaAlt: z.string().optional(),
      galeria: z.array(z.object({ src: image(), alt: z.string() })).default([]),
      municipio: z.string().optional(),
      comoLlegar: z.string().optional(),
      costo: z.string().optional(),
      horario: z.string().optional(),
      tiempo: z.string().optional(),
      dificultad: z.string().optional(),
      mapa: z.string().optional(),
      video: z.object({ id: z.string(), titulo: z.string() }).optional(),
      // Calificación RickNómada (tarjeta de los videos, desde 9 dic 2026)
      calificacion: z
        .object({
          n: z.string(),
          factores: z.array(z.object({ icono: z.string(), nombre: z.string(), calif: z.number().min(0).max(10), nota: z.string().optional() })),
          veredicto: z.string(),
          tips: z.array(z.string()).default([]),
          fecha: z.string().optional(),
        })
        .optional(),
      cerca: z
        .array(z.object({ nombre: z.string(), tipo: z.string(), nota: z.string().optional(), url: z.string().optional(), patrocinado: z.boolean().optional() }))
        .default([]),
      timezone: z
        .string()
        .optional()
        .transform(tz => tz || undefined),
    }),
});

const pages = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    ogImage: z.string().optional(),
    canonicalURL: z.string().optional(),
  }),
});

export const collections = { posts, pages };
