---
title: "为什么我用 Astro 搭个人博客"
pubDate: 2026-07-28
description: "从内容优先、性能与维护成本出发，聊聊个人站选型 Astro 的理由。"
author: "Xephyrus"
heroImage: "../../assets/Gemini_Generated_Image_Astro.jpg"
category: "工程实践"
tags: ["astro", "博客", "静态站点"]
---

个人博客几乎是每个前端都会想做一次的小项目。可选方案很多：Next.js、Nuxt、Hexo、Hugo、Astro……我最终选了 Astro，核心原因就三个：**内容优先、默认够快、结构够简单**。

## 内容优先，而不是框架优先

博客的本质是文章，不是 SPA。Astro 的 Content Collections 用 Zod 约束 frontmatter，Markdown / MDX 直接进仓库，构建时生成静态页。对个人站来说，这意味着：

1. 写文章就是改文件、提交、部署
2. 类型安全的元数据（标题、日期、标签）不容易写错
3. 不需要为了发一篇笔记去维护一整套 Node API

## 默认性能友好

Astro 默认「零 JS」输出：页面是静态 HTML，组件只在真正需要交互时才 hydrate。主题切换、导航折叠这类小交互用少量客户端脚本即可，不会把整站 React 运行时塞给访客。

对 SEO 和首屏体验也很友好——搜索引擎拿到的就是完整 HTML。

## 维护成本可控

个人项目最怕「过度工程」：加了 CMS、数据库、SSR 边缘函数，结果几个月不写文章，依赖一升级全站红。Astro 的静态输出 + Netlify 部署，工作流基本是：

```bash
pnpm install
pnpm dev      # 本地预览
pnpm build    # 生成 dist
```

依赖面相对干净，升级也更敢做。

## 也有取舍

- 强交互、强个性化的「应用型」站点，Astro 未必是最优解
- 复杂评论、用户系统往往还要接第三方
- 生态组件不如 React/Vue 社区那么「开箱即用」

但对「写文章 + 偶尔加点动画」的个人博客，Astro 的甜点区刚刚好。

## 小结

如果你也在纠结个人站选型，不妨先问自己：主要是**读内容**，还是**用产品**？前者优先考虑静态生成与内容工作流；后者再认真评估全栈框架。

本站源码：[github.com/Xephyrus/x-blog](https://github.com/Xephyrus/x-blog)。
