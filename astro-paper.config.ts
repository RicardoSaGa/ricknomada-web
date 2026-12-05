import { defineAstroPaperConfig } from "./src/types/config";

export default defineAstroPaperConfig({
  site: {
    url: "https://ricknomada.com/",
    title: "RickNómada",
    description:
      "Lugares de Nuevo León que vale la pena visitar: cómo llegar, cuánto cuesta y qué hay. Rutas, cerros, cascadas y miradores grabados con dron.",
    author: "Ricardo · RickNómada",
    profile: "https://www.youtube.com/@ricknomada",
    ogImage: "default-og.jpg",
    lang: "es",
    timezone: "America/Monterrey",
    dir: "ltr",
  },
  posts: {
    perPage: 12,
    perIndex: 6,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: false,
    showArchives: false,
    showBackButton: false,
    editPost: { enabled: false },
    search: "pagefind",
    toc: false,
  },
  socials: [
    { name: "youtube", url: "https://www.youtube.com/@ricknomada" },
    { name: "facebook", url: "https://www.facebook.com/ricknomadamx" },
    { name: "tiktok", url: "https://www.tiktok.com/@ricknomada" },
    { name: "instagram", url: "https://www.instagram.com/ricknomada/" },
  ],
  shareLinks: [
    { name: "whatsapp", url: "https://wa.me/?text=" },
    { name: "facebook", url: "https://www.facebook.com/sharer.php?u=" },
    { name: "x", url: "https://x.com/intent/post?url=" },
  ],
});
