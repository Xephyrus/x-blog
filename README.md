# Xephyrus Blog

个人博客，基于 [Astro](https://astro.build/) 构建，托管于 Netlify。
视觉语言参考 [ArtCraft](https://getartcraft.com/) 的纸张 / HUD / 瑞士编辑排版，
并保留了首屏旋转卡片场与右侧标尺滚动条两个标志性效果。

## 技术栈

- **Astro 7**（静态输出、内容集合、MDX、Shiki 双主题）
- **pnpm 12.23.0**（`packageManager` 固定）
- Node.js `>=22.23.4`
- 手写 CSS（无 Tailwind / Bootstrap）、原生 TypeScript effect 模块
- 自托管 Archivo / Inter / Geist Mono / Instrument Serif（SIL OFL）
- 无 GSAP / Lenis / 第三方动画库

## 功能

- Markdown / MDX 博客（Content Collections）
- 标签归档（`/tags`、`/tags/[tag]`）
- RSS（`/rss.xml`）与自动 Sitemap
- 浅色 / 深色 / 跟随系统三态主题
- 中文界面与日期格式
- 首屏螺旋旋转卡片场（可暂停、滚动 scrub、减少动态静态化）
- 右侧标尺滚动条（静止局部刻度 / 悬停全文档概览 / 点击拖拽 / 键盘 / 章节 Dock）
- 404 页面、代码块复制、Voice 与黄金回旋展示
- 全站文字最小 12px（中文渲染下限），标尺 / HUD / 按钮统一遵守

## 本地开发

```bash
pnpm install
pnpm dev
```

> 首次使用请确认 `pnpm --version` 为 `12.23.0` 或更高。`package.json` 已设置
> `packageManager`，pnpm 会自动切换。

常用命令：

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 本地开发服务器（`0.0.0.0`） |
| `pnpm build` | 构建静态站点到 `dist/` |
| `pnpm preview` | 预览构建结果 |
| `pnpm check` | `astro check` 类型检查 |

## 目录结构

```
src/
  components/   # Header / Footer / PostCard / HeroSpiral / RulerScrollbar…
  content/blog/ # 博客文章（.md / .mdx）
  data/         # 站点静态数据（技能、时间线等）
  effects/      # 可复用的螺旋动画、标尺滚动条、reveal 模块
  layouts/      # BaseLayout / BlogPost / Page
  lib/          # 内容查询辅助函数
  pages/        # 路由
  styles/       # tokens / base / chrome / cards / effects / 页面样式
docs/
  design-system.md  # 颜色、字体、布局、组件、动效规范
  effects.md        # 两个效果的 API、DOM 契约与复用说明
public/fonts/       # 自托管字体与 OFL 许可证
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

`heroImage` 请使用 `src/assets/` 下的本地图片。首屏卡片会自动取最新文章封面。

## 设计文档

- [设计系统](docs/design-system.md)
- [可复用效果](docs/effects.md)

## 部署

仓库根目录的 `netlify.toml` 固定了构建命令、发布目录、Node 24 与
pnpm 12.23.0。推送到默认分支即可由 Netlify 自动构建。

## 许可证

代码 MIT © Xephyrus。字体为各自 SIL Open Font License，许可证文本位于
`public/fonts/OFL-*.txt`。视觉参考 ArtCraft，不包含其品牌素材。
