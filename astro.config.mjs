// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: "https://xephyrus.netlify.app",
  integrations: [mdx(), sitemap()],
  server: {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  },
  markdown: {
    shikiConfig: {
      theme: "vitesse-light",
    },
  },
});
