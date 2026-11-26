# Xephyrus Blog

个人博客，基于 [Astro](https://astro.build/) 构建，托管于 Netlify。
视觉语言参考 [ArtCraft](https://getartcraft.com/) 的纸张 / HUD / 瑞士编辑排版，
并保留了首屏科技栈卡片场与右侧标尺滚动条两个标志性效果。

## 技术栈

- **Astro 7**（静态输出、内容集合、MDX、Shiki 双主题）
- **pnpm 12.23.0**（`packageManager` 固定）
- Node.js `>=22.23.4`
- 手写 CSS（无 Tailwind / Bootstrap）、原生 TypeScript effect 模块
- 自托管 Archivo Display / Inter / Geist Mono / Instrument Serif（SIL OFL）
- 首屏字标使用 `PingFang SC`，回退系统字体
- 无 GSAP / Lenis / 第三方动画库

## 功能

- Markdown / MDX 博客（Content Collections）
- 标签归档（`/tags`、`/tags/[tag]`）
- RSS（`/rss.xml`）与自动 Sitemap
- 浅色 / 深色双主题
- 中文界面与日期格式
- 首屏 18 个技术栈彩色卡片沿六条螺旋臂运行；离中心较远、中心留出字标区域
- hover 任意卡片时整场冻结，并从中心放大到 120%；移开后恢复
- 纯文本 `XEPHYRUS` 字标，优先苹方、回退系统字体
- 右侧 60px 标尺滚动条：磨砂玻璃、蓝线进度、十字光标黑线、章节 Dock
- 原生滚动条全站隐藏，页面内容从标尺下方经过
- 全站文字最小 12px，独立链接点击区域 ≥24×24px
- 404 页面、代码块复制、Voice 与黄金回旋展示
- favicon 全套由 `交错之翼.png` 生成，包含 favicons / favicon_io 两套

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
scripts/
  make_favicons.py      # 从翅膀源图生成整套 favicon
  assets/wing-source.png
src/
  assets/               # 文章配图、wing-mark.png
  components/           # Header / Footer / HeroSpiral / RulerScrollbar…
  content/blog/         # 博客文章（.md / .mdx）
  data/                 # 站点静态数据（技能、时间线等）
  effects/              # 螺旋动画、标尺滚动条、reveal 模块
  layouts/              # BaseLayout / BlogPost / Page
  lib/                  # 内容查询辅助函数
  pages/                # 路由
  styles/               # tokens / base / chrome / cards / effects / 页面样式
docs/
  design-system.md      # 颜色、字体、布局、组件、动效规范
  effects.md            # 两个效果的 API、DOM 契约与复用说明
public/
  favicons/             # 浏览器 / Apple / Android / Windows 图标与 manifest
  favicon_io/           # favicon.io 兼容的一整套图标
  fonts/                # 自托管字体与 OFL 许可证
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

`heroImage` 是文章卡片与详情页封面，使用 `src/assets/` 下的本地图片。
首屏卡片现在是技术栈色块，不再读取文章封面。

## 重新生成 favicon

需要 Python 与 Pillow：

```bash
python scripts/make_favicons.py
```

脚本会从 `scripts/assets/wing-source.png` 生成：

- `public/favicons/`：16–512 PNG、Apple、Android、MS、`favicon.ico`、manifest、browserconfig
- `public/favicon_io/`：favicon.io 兼容套装
- `public/favicon.ico`、`public/favicon.svg`

## 设计文档

- [设计系统](docs/design-system.md)
- [可复用效果](docs/effects.md)

## 部署

仓库根目录的 `netlify.toml` 固定了构建命令、发布目录、Node 24 与
pnpm 12.23.0。推送到 `master` 即可由 Netlify 自动构建。

## 许可证

代码 MIT © Xephyrus。字体为各自 SIL Open Font License，许可证文本位于
`public/fonts/OFL-*.txt`。视觉参考 ArtCraft，不包含其品牌素材。
Voice 交互原型改编自 [uiverse.io/marcelodolza/white-cheetah-77](https://uiverse.io/marcelodolza/white-cheetah-77)（MIT）。
