# Xephyrus Blog — Design System

This site borrows the visual language of [getartcraft.com](https://getartcraft.com/):
warm paper, hairline rules, HUD micro-labels, oversized display type, and a
single electric-blue accent. The implementation is hand-written CSS with no
utility framework.

## Principles

1. **Paper first.** The background is a warm grey paper (`--bg`), not white.
   Content sits inside hairline frames instead of floating cards.
2. **One accent.** Blue is reserved for links, focus, progress, and the ruler
   position line. Everything else is ink, paper, or a hairline.
3. **Instrument panel.** Sections are numbered `01 / 02 / 03`, micro-labels are
   mono uppercase, and corner ticks / ruler ticks suggest a technical drawing.
4. **Motion is deliberate.** The hero field rotates and conveys slowly; every
   other transition is 220–500ms and only animates opacity/transform/clip-path.
5. **Glass is chrome-only.** The sticky header and the ruler rail are frosted;
   content surfaces stay paper-flat.

## Tokens

Defined in [`src/styles/tokens.css`](../src/styles/tokens.css).

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#f2f1ee` | `#121316` |
| `--bg-raised` | `#faf9f7` | `#101014` |
| `--bg-sunken` | `#e9e8e4` | `#060607` |
| `--ink` | `#101014` | `#f2f1ee` |
| `--ink-strong` | `#000` | `#fff` |
| `--muted` | `rgba(16,16,20,.64)` | `rgba(242,241,238,.62)` |
| `--faint` | `rgba(16,16,20,.60)` | `rgba(242,241,238,.56)` |
| `--line` | `rgba(16,16,20,.16)` | `rgba(242,241,238,.15)` |
| `--line-strong` | `rgba(16,16,20,.40)` | `rgba(242,241,238,.40)` |
| `--accent` | `#2d81ff` | `#2d81ff` |
| `--accent-ink` | `#1659c4` | `#74aaff` |
| `--invert-bg` | `#101014` | `#fff` |
| `--invert-fg` | `#f2f1ee` | `#0b0b0c` |

Layout tokens: `--nav-h: 48px`, `--rail-w: 60px`, `--frame: 1280px`,
`--gutter: clamp(20px, 4vw, 40px)`, `--section-pad: clamp(3.5rem, 7vw, 7rem)`.

**Contrast rule:** use `--muted` for readable secondary text, `--accent-ink` for
links, and `--faint` only for decorative micro-labels.

## Typography

| Role | Family | Notes |
|---|---|---|
| Wordmark | Allura subset (SIL OFL, base64-inlined) | 400, `~0.015em`, `clamp(2.35rem, 15.5cqw, 7.1rem)` (smaller ≤900/560); letters pad `0.22em` (~24px @1080p) so swashes survive `clip-path` |
| Display | Archivo Display (static subset) | 620/118% |
| Body | Inter Variable | 16px base, 1.65 line-height |
| HUD / buttons / ruler | Geist Mono | **12px minimum**, uppercase, `letter-spacing: .04–.12em` |
| Accent phrase | Instrument Serif Italic | used sparingly |
| Chinese | system CJK stack | `PingFang SC`, `Microsoft YaHei`, `Noto Sans SC` |

The wordmark is plain text: `XEPHYRUS` as eight letter spans. It uses a
glyph-subset of Allura (E/H/P/R/S/U/X/Y only, ~2KB woff2) inlined as base64
in `src/styles/wordmark-allura.css`, loaded site-wide via `BaseHead` for the
nav/footer brand and the hero wordmark.

Fonts are self-hosted in `public/fonts/` as small Latin subsets (SIL OFL):
Archivo Display (620/118%), Inter, Geist Mono, Instrument Serif Italic, and
Allura (OFL text only — binary is CSS-inlined). Display and Inter are preloaded
in `BaseHead.astro`. Chinese text uses system fonts for payload reasons.

Type scale: display `clamp(2.5rem, 6vw, 4.75rem)`, hero H1
`clamp(1.9rem, 3.1vw, 2.35rem)`, body `1rem`, lede `1.0625rem`.

## Layout

- Sticky 48px header with a 1px bottom rule, 60% paper background and
  `backdrop-filter: blur(8px)`.
- `.section-head__inner` is its own frosted surface: 60% paper +
  `backdrop-filter: blur(12px)`, in a 1280px inner frame; the outer
  `.section-head` is transparent so the inner blur is visible.
- `.page-frame` centers at 1280px with 1px side rules.
- `.section` + `.section-head` create sticky numbered chapter bars at
  `top: 48px`.
- `.section__body` uses `--section-pad` vertical rhythm.
- Hairline grids use `gap: 1px; background: var(--line)`.
- `.corner` / `.tick` add 9–11px construction marks (decorative, not text).
- Buttons are square, 48px high, 12px mono uppercase.
- Standalone links (hero meta, footer lists, section dock, text links) have a
  minimum 24×24px hit area.
- Cards use 1px frames and square image corners; hero tiles use
  `--radius-card: 18px`.

## Imagery

- Article covers are 2:1; use **1456×720** and never wider than 1600px.
- Store JPEG covers at quality ≈82 and keep each file **under 200KB**.
- Astro's image pipeline generates the responsive variants at build time, so
  the repository only needs the compressed source in `src/assets/`.
- Decorative UI images use the same rule: no multi-megabyte originals.

The ruler rail is fixed over the page edge without a body gutter. Its backdrop
is 55% paper + 9px blur + a nine-stop left-fading mask, so the left side is
nearly transparent and the right side is frosted. Content is meant to pass
underneath it.

Classes live in [`base.css`](../src/styles/base.css),
[`chrome.css`](../src/styles/chrome.css),
[`cards.css`](../src/styles/cards.css),
[`effects.css`](../src/styles/effects.css),
[`wordmark-allura.css`](../src/styles/wordmark-allura.css), plus page-level
[`home.css`](../src/styles/home.css), [`blog.css`](../src/styles/blog.css),
[`post.css`](../src/styles/post.css).

## Components

- `BaseLayout` — head, theme bootstrap, header, footer, ruler, reveal.
- `BrandMark` — 24px wing image with responsive `srcset`; used in header, menu
  and footer.
- `Header` — sticky nav + `<dialog>` mobile menu + light/dark toggle.
- `Footer` — 5-column hairline grid.
- `SectionHeader` — sticky `01 / LATEST` bar; emits `data-ruler-section`.
- `HeroSpiral` / `HeroWordmark` — tech-stack card field + Allura wordmark.
- `RulerScrollbar` — desktop ruler rail, progress line, cursor line, active
  section title and section dock.
- `PostCard`, `TagList`, `FormattedDate`.
- `Rainbow`, `GoldenSpiral` — retained interaction specimens.

## Theme

Theme preference is stored in `localStorage.theme` as `light` or `dark` only.
The inline head script writes `data-theme` before paint; the header button and
mobile menu toggle between the two. CSS only reads `:root[data-theme="dark"]`.

## Motion

- Duration: `120ms` fast, `220ms` normal, `500ms` reveal, `900ms` wordmark.
- Easing: `--ease-out-expo` for entrances, `--ease-hud` for ruler.
- Hero: 18 tech-stack tiles over 6 Archimedean arms (`r = b·θ`). ArtCraft-aligned
  defaults: `rMax 0.7`, birth `0.28`, density sizing (`cardHFrac 0.145` /
  `density 0.78`), `-50°/min` spin, `0.57` journeys/min, absolute `0.2` scrub /
  1000px, arm color pulses, pointer tug, 4s intro + burst, nebula blur → sharp,
  cards exit fully off-screen (no exit fade).
- Hovering a tile soft-holds the field (fast target / slow rest), pins and
  scales the tile to ~118%; releasing resumes the field.
- When the active section changes, the right-side section title rolls its
  letters out and the new label rolls in with a 32ms stagger.
- Tiles use the Inter/system stack at 12–14px; mobile cards are 68–82px so long
  labels such as `TypeScript` do not clip.
- `prefers-reduced-motion: reduce` disables the hero loop, reveal transitions,
  wordmark animation, ruler odometer and dock letter motion.

## Accessibility

- Skip link to `#main-content`.
- Visible 2px focus ring on all interactive elements.
- Light/dark button updates its `aria-label`/`title`.
- Mobile menu uses native `<dialog>` and Escape handling.
- Native scrollbars are hidden globally; the custom ruler is the scroll
  affordance at ≥768px with a fine pointer. On shorter/coarse-pointer screens
  the page still scrolls by touch/wheel.
- Ruler is a `role="scrollbar"` with `aria-valuenow`/`aria-valuetext`, arrow,
  PageUp/PageDown, Home/End support. The 0% progress line is hidden; the real
  100% row is aligned at the bottom.
- Hero tiles are decorative (`aria-hidden`); the page has a real `<h1>`.
- All essential text meets WCAG AA contrast and the 12px minimum.

## Source of the visual language

Inspected from [getartcraft.com](https://getartcraft.com/) in November 2026:
tokens, computed type, DOM structure, hero spiral parameters, ruler glass and
interaction were measured in Chrome. No ArtCraft brand assets or copy are used.
The Rainbow ring is adapted from
[CodePen: Rainbow ring SVG](https://codepen.io/supah/pen/gRRxOz) by Fabio
Ottaviani (@supah); the site renders the same geometry on a single canvas
instead of 200 SVG nodes + GSAP.
