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
4. **Motion is slow.** The hero spiral drifts; everything else is 220–500ms and
   only animates opacity/transform/clip-path.
5. **No glass.** The old glassmorphism cards are gone. The only soft edges are
   the hero's rounded image cards and the Voice specimen.

## Tokens

Defined in [`src/styles/tokens.css`](../src/styles/tokens.css).

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#f2f1ee` | `#121316` |
| `--bg-raised` | `#faf9f7` | `#101014` |
| `--bg-sunken` | `#e9e8e4` | `#060607` |
| `--ink` | `#101014` | `#f2f1ee` |
| `--ink-strong` | `#000` | `#fff` |
| `--muted` | `rgba(16,16,20,.62)` | `rgba(242,241,238,.60)` |
| `--faint` | `rgba(16,16,20,.42)` | `rgba(242,241,238,.38)` |
| `--line` | `rgba(16,16,20,.16)` | `rgba(242,241,238,.15)` |
| `--line-strong` | `rgba(16,16,20,.40)` | `rgba(242,241,238,.40)` |
| `--accent` | `#2d81ff` | `#2d81ff` |
| `--accent-ink` | `#1659c4` | `#74aaff` |
| `--invert-bg` | `#101014` | `#fff` |
| `--invert-fg` | `#f2f1ee` | `#0b0b0c` |
| `--scanline` | `rgba(16,16,20,.03)` | `rgba(255,255,255,.024)` |

Layout tokens: `--nav-h: 48px`, `--rail-w: 60px`, `--frame: 1280px`,
`--gutter: clamp(20px, 4vw, 40px)`, `--section-pad: clamp(3.5rem, 7vw, 7rem)`.

**Contrast rule:** use `--muted` for readable secondary text, `--accent-ink` for
links, and `--faint` only for decorative micro-labels.

## Typography

| Role | Family | Notes |
|---|---|---|
| Wordmark / display | Archivo (static subsets) | Wordmark 750/125%, Display 620/118% |
| Body | Inter Variable | 16px base, 1.65 line-height |
| HUD / buttons / ruler | Geist Mono | **12px minimum**, uppercase, `letter-spacing: .04–.12em` |
| Accent phrase | Instrument Serif Italic | used sparingly |
| Chinese | system CJK stack | `PingFang SC`, `Microsoft YaHei`, `Noto Sans SC` |

Fonts are self-hosted in `public/fonts/` as small Latin subsets (SIL OFL):
Archivo Wordmark (750/125%), Archivo Display (620/118%), Inter, Geist Mono and
Instrument Serif Italic. Wordmark, Display and Inter are preloaded in
`BaseHead.astro`. Chinese text deliberately uses system fonts for payload and
rendering reasons.

Type scale: display `clamp(2.5rem, 6vw, 4.75rem)`, hero H1
`clamp(1.9rem, 3.1vw, 2.35rem)`, body `1rem`, lede `1.0625rem`.

## Layout

- Sticky 48px header with a 1px bottom rule and 96% paper background (no live
  blur, so the moving hero field does not force a re-blur).
- `.page-frame` centers at 1280px with 1px side rules.
- `.section` + `.section-head` create sticky numbered chapter bars at
  `top: 48px`.
- `.section__body` uses `--section-pad` vertical rhythm.
- Hairline grids use `gap: 1px; background: var(--line)`.
- `.corner` / `.tick` add 9–11px construction marks.
- Buttons are square, 48px high, 12px mono uppercase.
- Cards use 1px frames and square image corners; only hero cards use
  `--radius-card: 18px`.

Classes live in [`base.css`](../src/styles/base.css),
[`chrome.css`](../src/styles/chrome.css),
[`cards.css`](../src/styles/cards.css),
[`effects.css`](../src/styles/effects.css), plus page-level
[`home.css`](../src/styles/home.css), [`blog.css`](../src/styles/blog.css),
[`post.css`](../src/styles/post.css).

## Components

- `BaseLayout` — head, theme bootstrap, header, footer, ruler, reveal.
- `Header` — sticky nav + `<dialog>` mobile menu + 3-state theme.
- `Footer` — 5-column hairline grid.
- `SectionHeader` — sticky `01 / LATEST` bar; emits `data-ruler-section`.
- `HeroSpiral` / `HeroWordmark` — first-screen effect.
- `RulerScrollbar` — desktop ruler rail and section dock.
- `PostCard`, `TagList`, `FormattedDate`.
- `Voice`, `GoldenSpiral` — retained interaction specimens.

## Theme

Theme preference is stored in `localStorage.theme` as `light`, `dark`, or `auto`.
The inline head script resolves `auto` to an explicit `data-theme` before paint.
The header button cycles the three states; the mobile menu exposes them as a
segmented control. CSS only reads `:root[data-theme="dark"]`.

## Motion

- Duration: `120ms` fast, `220ms` normal, `500ms` reveal, `900ms` wordmark.
- Easing: `--ease-out-expo` for entrances, `--ease-hud` for ruler.
- Hero: 12 cards, 6 arms, −180°/min rigid group orbit, 0.12 journeys/min radial
  conveyor, 0.2 journey / 1000px scroll scrub, 1.4s intro.
- `prefers-reduced-motion: reduce` disables the hero loop, reveal transitions,
  wordmark animation, ruler odometer, and dock letter motion.

## Accessibility

- Skip link to `#main-content`.
- Visible 2px focus ring on all interactive elements.
- Theme button has an updated `aria-label`/`title`.
- Mobile menu uses native `<dialog>` and Escape handling.
- Ruler is a `role="scrollbar"` with `aria-valuenow`/`aria-valuetext`, arrow,
  PageUp/PageDown, Home/End support.
- Hero cards are decorative (`aria-hidden`); the wordmark has an accessible
  `role="img"` label and the page has a real `<h1>`.
- All essential text meets WCAG AA contrast.

## Source of the visual language

Inspected from [getartcraft.com](https://getartcraft.com/) in November 2026:
tokens, computed type, DOM structure, hero spiral parameters and ruler
interaction were measured in Chrome. No ArtCraft brand assets or copy are used.
