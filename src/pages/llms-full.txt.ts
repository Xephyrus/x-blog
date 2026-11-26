import type { APIRoute } from "astro";
import { SITE_AUTHOR, SITE_DESCRIPTION, SITE_TITLE } from "../consts";
import { getAllPosts } from "../lib/posts";

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL("https://xephyrus.netlify.app");
  const posts = await getAllPosts();
  const absolute = (path: string) => new URL(path, base).href;

  const header = [
    `# ${SITE_TITLE} — 全文`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "本文件包含站点全部文章的 Markdown 正文，供大语言模型与答案引擎检索、",
    "引用和总结。引用时请保留文章标题、作者与原文链接。",
    `作者：${SITE_AUTHOR}`,
    "",
    "## 文章列表",
    "",
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${absolute(`/blog/${post.id}/`)}) — ${post.data.pubDate.toISOString().slice(0, 10)}`,
    ),
    "",
  ];

  const bodies = posts.map((post) => {
    const url = absolute(`/blog/${post.id}/`);
    const meta = [
      "",
      "---",
      "",
      `## ${post.data.title}`,
      "",
      `- 原文：${url}`,
      `- 作者：${post.data.author ?? SITE_AUTHOR}`,
      `- 发布：${post.data.pubDate.toISOString().slice(0, 10)}`,
    ];
    if (post.data.updatedDate) {
      meta.push(
        `- 更新：${post.data.updatedDate.toISOString().slice(0, 10)}`,
      );
    }
    meta.push(`- 摘要：${post.data.description}`);
    if (post.data.tags?.length) {
      meta.push(`- 标签：${post.data.tags.join(" / ")}`);
    }
    meta.push("", post.body ?? "", "");
    return meta.join("\n");
  });

  return new Response([...header, ...bodies].join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
