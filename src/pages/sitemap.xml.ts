import type { APIRoute } from "astro";
import { getAllPosts, getAllTags } from "../lib/posts";

export const prerender = true;

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL("https://xephyrus.netlify.app");
  const posts = await getAllPosts();
  const tags = await getAllTags();
  const latest = posts[0]?.data.updatedDate ?? posts[0]?.data.pubDate;

  type Entry = {
    loc: string;
    lastmod?: string;
    changefreq: "daily" | "weekly" | "monthly";
    priority: string;
  };

  const entries: Entry[] = [
    {
      loc: new URL("/", base).href,
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "daily",
      priority: "1.0",
    },
    {
      loc: new URL("/blog/", base).href,
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "weekly",
      priority: "0.9",
    },
    {
      loc: new URL("/about/", base).href,
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.7",
    },
    {
      loc: new URL("/tags/", base).href,
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "weekly",
      priority: "0.6",
    },
    {
      loc: new URL("/sitemap/", base).href,
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.3",
    },
  ];

  for (const post of posts) {
    entries.push({
      loc: new URL(`/blog/${post.id}/`, base).href,
      lastmod: isoDate(post.data.updatedDate ?? post.data.pubDate),
      changefreq: "monthly",
      priority: "0.8",
    });
  }

  for (const [tag] of tags) {
    entries.push({
      loc: new URL(`/tags/${encodeURIComponent(tag)}/`, base).href,
      lastmod: latest ? isoDate(latest) : undefined,
      changefreq: "monthly",
      priority: "0.5",
    });
  }

  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>${
      entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""
    }
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
