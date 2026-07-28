# Xephyrus Blog

个人博客站点，基于 [Astro](https://astro.build/) 构建，部署于 [Netlify](https://xephyrus.netlify.app)。

## 功能

- Markdown / MDX 博客（Content Collections）
- 标签归档（`/tags`、`/tags/[tag]`）
- RSS（`/rss.xml`）与自动 Sitemap
- 浅色 / 深色 / 跟随系统主题
- 中文界面与日期格式

## 本地开发

```bash
pnpm install
pnpm dev
```

常用命令：

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 本地开发服务器（`0.0.0.0`） |
| `pnpm build` | 构建静态站点到 `dist/` |
| `pnpm preview` | 预览构建结果 |

## 目录结构

```
src/
  components/   # UI 组件（Header、PostCard、TagList…）
  content/blog/ # 博客文章（.md / .mdx）
  data/         # 站点静态数据（技能、时间线等）
  layouts/      # BaseLayout / BlogPost / Page
  lib/          # 内容查询辅助函数
  pages/        # 路由
  styles/       # 全局与页面样式
```

## 写文章

在 `src/content/blog/` 新建 Markdown 文件，frontmatter 示例：

```md
---
title: "标题"
pubDate: 2026-07-28
description: "一句话摘要"
author: "Xephyrus"
heroImage: "../../assets/blog.jpg"
category: "前端基础"
tags: ["astro", "博客"]
---

正文从这里开始。
```

`heroImage` 请使用 `src/assets/` 下的本地图片。

## 许可证

MIT © Xephyrus
