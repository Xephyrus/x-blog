// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: "https://xephyrus.netlify.app",
  // Astro 7 defaults to JSX whitespace handling; keep the v6 HTML behaviour so
  // Chinese inline text keeps its spaces.
  compressHTML: true,
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      themes: {
        light: "vitesse-light",
        dark: "vitesse-dark",
      },
      defaultColor: false,
    },
  },
});
