import type { APIRoute } from "astro";
import { SITE_DESCRIPTION, SITE_TITLE } from "../consts";
import { getAllPosts } from "../lib/posts";

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL("https://xephyrus.netlify.app");
  const posts = await getAllPosts();
  const absolute = (path: string) => new URL(path, base).href;

  const lines = [
    `# ${SITE_TITLE}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Xephyrus 的个人博客，记录前端技术、工程实践与日常思考。内容以中文为主，",
    "覆盖 TypeScript、CSS、Astro、工程化与学习笔记。",
    "",
    "## 页面",
    "",
    `- [首页](${absolute("/")}): 站点入口、最新文章与技术栈索引`,
    `- [博客归档](${absolute("/blog/")}): 全部文章，按发布时间倒序`,
    `- [标签索引](${absolute("/tags/")}): 按主题浏览文章`,
    `- [关于](${absolute("/about/")}): 作者介绍、成长轨迹与技术栈`,
    `- [站点地图](${absolute("/sitemap/")}): 页面、章节、文章与标签索引`,
    "",
    "## 文章",
    "",
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${absolute(`/blog/${post.id}/`)}): ${post.data.description}`,
    ),
    "",
    "## 订阅与索引",
    "",
    `- [RSS](${absolute("/rss.xml")})`,
    `- [Sitemap](${absolute("/sitemap.xml")})`,
    `- [LLM 全文](${absolute("/llms-full.txt")})`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
