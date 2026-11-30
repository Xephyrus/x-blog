# Xephyrus Blog

个人博客，基于 [Astro](https://astro.build/) 构建，托管于 Netlify。
视觉语言参考 [ArtCraft](https://getartcraft.com/) 的纸张 / HUD / 瑞士编辑排版，
并保留了首屏科技栈卡片场与右侧标尺滚动条两个标志性效果。

## 技术栈

- **Astro 7**（静态输出、内容集合、MDX、Shiki 双主题）
- **pnpm 12.23.0**（`packageManager` 固定）
- Node.js `>=22.23.4`
- 手写 CSS（无 Tailwind / Bootstrap）、全量 TypeScript effect 模块
- Astro 配置、RSS 端点与 effect 模块全部为 `.ts`；`tsconfig` 启用 strict、`noUncheckedIndexedAccess`、未使用变量检查
- 自托管 Archivo Display / Inter / Geist Mono / Instrument Serif（SIL OFL）
- 首屏字标使用 Allura 子集（woff2 内联，OFL）
- 无 GSAP / Lenis / 第三方动画库

## 功能

- Markdown / MDX 博客（Content Collections）
- 标签归档（`/tags`、`/tags/[tag]`）
- RSS（`/rss.xml`）与自定义 XML Sitemap（`/sitemap.xml`）+ 可视化索引 `/sitemap/`
- 浅色 / 深色双主题
- 中文界面与日期格式
- 首屏 18 个技术栈彩色卡片沿六条阿基米德螺旋臂运行；中心留出字标区域
- hover 任意卡片时柔和驻留整场，并将卡片放大到约 118%；移开后恢复
- `XEPHYRUS` 字标使用 Allura 手写体子集，字形与导航品牌一致
- 右侧 60px 标尺滚动条：磨砂玻璃、蓝线进度、十字光标黑线、当前章节大标题与章节 Dock
- 原生滚动条全站隐藏，页面内容从标尺下方经过
- 全站文字最小 12px，独立链接点击区域 ≥24×24px
- 404 页面、代码块复制、Voice 与黄金回旋展示
- favicon 全套由 `scripts/assets/wing-source.png` 生成，统一放在 `public/favicons/`
- GEO / AI 检索支持：`llms.txt`、`llms-full.txt`、JSON-LD 结构化数据、AI 爬虫 robots 规则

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
  styles/               # tokens / base / chrome / cards / effects / wordmark / 页面样式
docs/
  design-system.md      # 颜色、字体、布局、组件、动效规范
  effects.md            # 两个效果的 API、DOM 契约与复用说明
public/
  favicons/             # 浏览器 / Apple / Android / Windows 图标与 manifest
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

封面建议：**1456×720（2:1）**，宽度不超过 1600px，JPEG 质量约 **82**，单张控制在 **200KB 以内**。构建时 Astro 会按实际显示尺寸生成响应式图片，不需要在仓库里保留几 MB 的原图。

## 重新生成 favicon

需要 Python 与 Pillow：

```bash
python scripts/make_favicons.py
```

脚本会从 `scripts/assets/wing-source.png` 生成：

- `public/favicons/`：16–512 PNG、Apple、Android、MS、manifest、browserconfig
- `public/favicon.ico`、`public/favicon.svg`

## 性能

- 首屏卡片只写 `transform / opacity / filter`，必要时调整尺寸；离屏自动冻结；Canvas DPR 上限 1.5
- 滚动按 `scrub` 推进整体相位（0.2 journey / 1000px），滚动时清除指针 hover，避免方块被静止光标反复拉扯
- 顶栏毛玻璃使用 `blur(8px)` + 60% 纸色；章节头内层使用 `blur(12px)` + 60% 纸色
- 尺子保持 9px blur，并用 `contain: paint` 隔离实时模糊
- 尺子章节高亮缓存文档位置，滚动时不再逐帧读取布局
- Voice 保留 50 条放射线，移除卡片/底栏的实时 backdrop blur，避免进入该区域时掉帧
- 章节锚点使用父级 `.section` 的静态位置，配合 `scroll-margin-top: 48px`，从下往上跳转也准确

## GEO / AI 检索

站点为生成式引擎（ChatGPT / Claude / Perplexity / Google AI Overviews 等）提供：

- `/llms.txt`：站点说明、页面索引、全部文章标题 / 链接 / 摘要
- `/llms-full.txt`：全部文章的 Markdown 正文，便于答案引擎引用
- JSON-LD：`Person`、`WebSite`、`Blog`、`BlogPosting`、`BreadcrumbList`
- `robots.txt`：显式允许主流 AI 爬虫，并声明 Sitemap
- `/sitemap.xml`：自定义 XML Sitemap，包含 `lastmod` / `changefreq` / `priority`
- `/sitemap/`：同数据的可视化索引，页面、章节、文章与标签均可点击
- 文章页 `og:type=article`、发布时间、更新时间、作者、分类与标签
- RSS / Sitemap / canonical 保持完整

`llms.txt` 与 `llms-full.txt` 由 `src/pages/*.ts` 在构建时根据文章集合自动生成，
新增文章后无需手工维护。

## 设计文档

- [设计系统](docs/design-system.md)
- [可复用效果](docs/effects.md)

## 部署

仓库根目录的 `netlify.toml` 固定了构建命令、发布目录、Node 24 与
pnpm 12.23.0。推送到 `master` 即可由 Netlify 自动构建。

## 许可证

代码 MIT © Xephyrus。字体为各自 SIL Open Font License，许可证文本位于
`public/fonts/OFL-*.txt`（首屏字标 Allura 子集以 base64 内联）。视觉参考
ArtCraft，不包含其品牌素材。
Voice 交互原型改编自 [uiverse.io/marcelodolza/white-cheetah-77](https://uiverse.io/marcelodolza/white-cheetah-77)（MIT）。

