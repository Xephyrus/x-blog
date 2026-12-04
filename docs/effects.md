# Reusable Effects

The signature effects are isolated in [`src/effects/`](../src/effects). They are
plain TypeScript with no framework, no GSAP, no Lenis, and no build-time magic.
Copy the TS file and the matching CSS block into another project and call the
mount function from any client entry point.

- [`hero-spiral.ts`](../src/effects/hero-spiral.ts) — rotating card field.
- [`rainbow.ts`](../src/effects/rainbow.ts) — 200-chord rainbow ring.
- [`ruler-scrollbar.ts`](../src/effects/ruler-scrollbar.ts) — ruler scrollbar.
- [`reveal.ts`](../src/effects/reveal.ts) — tiny IntersectionObserver reveal.

The Astro wrappers (`HeroSpiral.astro`, `Rainbow.astro`,
`RulerScrollbar.astro`) only render the DOM contract and call the mount
function. They can be replaced with any markup that matches the contracts
below.

---

## Hero spiral

Recreates the ArtCraft homepage galaxy field in Canvas 2D + DOM (no Three.js).
Defaults match ArtCraft's public `galaxyLayout` / `galaxyMotion` / `galaxyLook`
tunables measured from [getartcraft.com](https://getartcraft.com/) (Nov 2026).

### Contract

```html
<section data-hero-spiral>
  <canvas data-spiral-underlay aria-hidden="true"></canvas>
  <div class="hero__cards" aria-hidden="true">
    <div class="spiral-card spiral-card--tile" data-spiral-card data-tone="tech">
      TypeScript
    </div>
  </div>
  <div class="hero__scrim" aria-hidden="true"></div>
  <div class="hero__content"><!-- wordmark, h1, CTAs --></div>
</section>
```

- `[data-hero-spiral]` must be `position: relative` and have a real height
  (`min-height: calc(100svh - 48px)` on this site).
- Every card needs `position:absolute; top:0; left:0; width/height` set by CSS.
  The module writes `transform`, `opacity`, `filter`, `z-index`, `display`,
  and may resize `width`/`height` for the innerCap ramp.
- Cards are decorative. Do not put focusable controls inside them; the example
  uses `aria-hidden="true"` on the cards wrapper.
- The scrim layer sits above cards and below content.

### API

```ts
import { mountHeroSpiral } from "./effects/hero-spiral";

const spiral = mountHeroSpiral(document.querySelector("[data-hero-spiral]"), {
  arms: 6,
  turns: 1.05,
  rMax: 0.7,             // × half-diagonal (ArtCraft rMaxFrac)
  birth: 0.28,           // birthFrac · θMax (outside the wordmark island)
  cardHFrac: 0.145,      // max card height × viewport (lower than ArtCraft's 0.25 — we run 18 tiles, not 64)
  density: 0.78,         // fill fraction of nearest gap
  spinDegPerMin: -50,
  journeysPerMin: 0.57,
  scrub: 0.2,
  armJitter: 0.76,
  blurMax: 0.12,
  blurEnd: 0.18,
  fadeBand: 0.15,
  innerCap: 0.45,
  introDuration: 4,
  burstX: 3,
  burstDur: 2.5,
  tugPx: 8,
  pulseCount: 3,
  mobileArms: 3,
  mobileCardLimit: 14,
});

spiral.pause();
spiral.resume();
spiral.replay();
spiral.destroy();
```

| Option | Default | Meaning |
|---|---|---|
| `arms` | `6` | Spiral arms on desktop |
| `mobileArms` | `3` | Arms below 720px |
| `turns` | `1.05` | Revolutions from origin to track edge |
| `rMax` | `0.7` | Track pitch × half-diagonal |
| `birth` | `0.28` | Birth as a fraction of θMax (outside copy island) |
| `hoverMinU` | `0.2` | Journey fraction before hover / freeze is allowed |
| `cardHFrac` | `0.145` | Card height ceiling × viewport height |
| `density` | `0.78` | Fraction of nearest-neighbor gap filled |
| `spinDegPerMin` | `-50` | Global field rotation |
| `journeysPerMin` | `0.57` | Conveyor speed (birth → exit / min) |
| `scrub` | `0.2` | Absolute journeys per 1000px scrollY |
| `armJitter` | `0.76` | Per-arm conveyor desync |
| `blurMax` / `blurEnd` | `0.12` / `0.18` | Nebula blur → sharp |
| `fadeBand` | `0.15` | Birth opacity band (no exit fade) |
| `innerCap` | `0.45` | Newborn size as fraction of full card |
| `tugPx` / `fieldPx` | `8` / `320` | Cursor pull inside the pointer field |
| `pulseCount` / `pulseSpeed` | `3` / `0.19` | Colored comets along each arm |
| `wobblePx` / `wobbleHz` | `6` / `0.25` | Idle drift |
| `introDuration` | `4` | Reveal wave duration |
| `burstX` / `burstDur` | `3` / `2.5` | Intro speed burst |
| `mobileCardLimit` | `14` | Visible cards on mobile |
| `circFrac` | `0.56` | Construction circle × trackR |
| `ticksPerArm` | `16` | Outer-half tick marks |

### Behaviour

- True Archimedean spiral: `r = b · θ` with `b = rMax / θMax`,
  `θMax = turns · 2π`, `θBirth = birth · θMax`,
  `θExit = (halfDiag + 1.5 · cardHCap) / b`. Guides draw past the
  track toward exit; cards recycle off-screen with **no exit fade**.
- Global conveyor phase `G = idleP + scrollY · scrub / 1000`; each card's
  journey is `fract((slot + 0.5 + arm · jitter) / slots + G + holdLag)`.
- Size = `min(cardHCap · innerRamp, density · nearestGap)`; blur resolves
  by `blurEnd`. Brand-coloured soft glows track each tile.
- Spin + conveyor; scroll scrubs absolutely; hover soft-holds (fast target
  brake, slower field rest), pins/scales the card, and tugs neighbors.
- Arm underlay carries traveling color pulses (dark theme especially).
- Centre keep-out: a tight `closest-side` pocket on the wordmark plus a JS
  fade band (`keepPad` / `keepBand`) so cards yield the copy island without
  a full-viewport fog washing out the spiral.
- The loop fully freezes when the hero leaves the viewport (and when the
  tab is hidden), then resumes cleanly when a usable slice is visible again.
- Canvas DPR is capped at 1.5.

### Performance notes

- 18 DOM cards + one canvas is the intended budget. Layout is read only
  in `layout()` / ResizeObserver; the rAF loop writes styles only.
- Density gaps are computed in one O(n²) pass per frame. Card layout box
  stays near a stable `baseSize`; density/hover size is mostly `transform`
  scale — width/height rewrite only when the box drifts by >2px.
- Style writes are skipped below ~0.35px / 0.002 scale / blur 0.5px /
  shadow hover 0.05 thresholds. `will-change` is limited to
  `transform, opacity`.
- Underlay Path2D is cached; spin is applied in-canvas every paint so the
  bitmap stays full-bleed. Pulses are continuous ribbons with a brighter
  head (sharp head / soft tail), painted at rAF on desktop / ~50fps mobile.
- Pointer uses a cached root origin (refreshed on layout/scroll). Theme
  dark flag is cached.
- Viewport freeze: `IntersectionObserver` requires ≥48px visible height/width
  (with a small rootMargin). Offscreen pause clears pointer / rAF; resume
  resets frame clocks so the first tick does not jump. Scroll scrub work is
  skipped while frozen. Theme underlay redraws only when on-screen.
- Do not apply CSS transitions to the card's `transform`.

### Reduced motion / no JS

With `prefers-reduced-motion: reduce`, the module renders one static frame and
does not start rAF; hover, pulses and scroll scrubbing are disabled. Without JS,
cards stay at `opacity: 0`, while the wordmark, heading and CTAs remain normal
HTML and usable.

---

## Rainbow ring

Adapted from the [CodePen "Rainbow ring SVG"](https://codepen.io/supah/pen/gRRxOz)
by Fabio Ottaviani (@supah). The site keeps the geometry and timing but draws
it on one canvas instead of GSAP + 200 SVG lines.

### Contract

```html
<div data-rainbow>
  <canvas data-rainbow-canvas aria-hidden="true"></canvas>
  <button type="button" data-rainbow-replay>再转一次</button>
</div>
```

`mountRainbow(root)` reads those hooks. The component needs a real, square-ish
height; the canvas is resized through `ResizeObserver`.

### Behaviour

- 200 chords share a centre; each chord's endpoints are separated by 300 rad,
  producing the annulus rather than a filled disc.
- Hue runs across the chord index; each transition advances the ring by 50
  steps (a quarter turn) with a one-second `Power4.easeInOut` and a small
  per-line delay.
- A new cycle starts every 2.5s. `再转一次` starts one immediately.
- The ring pauses when it leaves the viewport or the tab is hidden.
- Reduced motion renders one static frame and disables the cycle.
- Light theme uses 30% alpha; dark theme uses 40% alpha.

### Performance

- One canvas and one rAF during the 1.8s transition; idle frames are static.
- DPR is capped at 2. The observer and resize measurements live outside the
  draw loop.

---

## Ruler scrollbar

### Contract

```html
<div class="ruler-layer" data-ruler-root>
  <div class="ruler" role="scrollbar" aria-controls="main-content"
       aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"
       aria-label="页面位置" tabindex="0" data-side="right">
    <div class="ruler__backdrop" aria-hidden="true"></div>
    <div class="ruler__track" data-ruler-track aria-hidden="true"></div>
    <div class="ruler__window" data-ruler-window aria-hidden="true">
      <div class="ruler__window-inner"></div>
    </div>
    <div class="ruler__marker" data-ruler-marker aria-hidden="true">
      <span class="ruler__pct" data-ruler-pct></span>
    </div>
    <div class="ruler__cursor" data-ruler-cursor aria-hidden="true"></div>
  </div>
  <aside class="section-nav" data-section-nav aria-hidden="true">
    <p data-section-nav-eyebrow></p>
    <p data-section-nav-title></p>
    <p data-section-nav-hint></p>
  </aside>
  <nav class="section-dock" data-section-dock aria-label="页面章节"></nav>
</div>
```

The module generates all 101 ticks, labels, odometer digits and dock links.
`ruler-layer` is hidden until `html.ruler-enabled` is added by the module. The
native scrollbar is hidden globally in `base.css`; the rail is the scroll
affordance wherever it is enabled.

### API

```ts
import { mountRulerScrollbar } from "./effects/ruler-scrollbar";

const ruler = mountRulerScrollbar(document.querySelector("[data-ruler-root]"), {
  side: "right",
  width: 60,
  hideBelow: 768,
  labelsEvery: 5,
  sections: "auto", // or [{ id: "latest", label: "LATEST" }]
});

ruler.refresh();
ruler.destroy();
```

### Behaviour

- **Idle:** document-space ruler at `docHeight / 100` pixels per percent. The
  track translates with `scrollY`; only a ~12% window is visible. The blue
  progress line is hidden at 0% and appears as soon as scrolling starts. Near
  the bottom the track shifts by up to 68px over the last 120px so the real
  100% row aligns with the progress endpoint (y = viewport height − 8px).
- **Hover / focus:** full 0–100% overview inside the viewport, viewport band,
  and a black horizontal **cursor line** that follows the crosshair until the
  pointer leaves the rail. The blue line stays at the current page percentage.
- **Click / drag:** maps the pointer to a document position; click animates with
  easeOutExpo, drag scrubs immediately.
- **Keyboard:** ArrowUp/Down by 1%, PageUp/Down by 90vh, Home/End.
- **Sections:** `[data-ruler-section]` elements are collected automatically;
  their `id` and `data-ruler-label` become dock links. Add
  `data-ruler-section="latest" data-ruler-label="LATEST"` to a section header.
  Dock links are at least 24px tall for touch-target compliance. Jumps target
  the parent section's layout offset (a sticky header's live rect is wrong when
  jumping upwards) and `.section-head` has `scroll-margin-top: 48px` for native
  `#hash` navigation.
- **Active section title:** `.section-nav` shows the current section index,
  label and `data-ruler-hint`. On change, the old letters animate out and the
  new label rolls in with a 24ms per-letter stagger. The first appearance after
  the nav has been hidden uses a clean block fade instead of the letter roll.
  It is decorative (`aria-hidden`); the dock remains the accessible navigation. Updates settle
  after 120ms of scrolling, and a dock jump locks the title to the destination
  so passing through intermediate sections does not flicker the label.
- **Visibility:** hidden below `hideBelow` (default 768px), on coarse pointers,
  and when the document is shorter than `1.2 × viewport`. Native scrollbars are
  hidden everywhere.
- **Resize:** `ResizeObserver` + `window.resize` re-measure after fonts/images
  load.

### Styling

The effect expects the CSS blocks `.ruler-layer`, `.ruler`, `.ruler__*`,
`.section-dock` from [`effects.css`](../src/styles/effects.css). Tokens used:
`--rail-w`, `--bg`, `--ink`, `--line`, `--accent`, `--accent-ink`, `--faint`.
The rail is 60px wide with a 55% paper background, a 9px backdrop blur and the
nine-stop `mask-image: linear-gradient(to left, …)` — no left border. The mask
keeps the left side nearly transparent and the right side frosted. The rail
overlays the page edge (no reserved body gutter), so cards and content pass
underneath and get blurred. `.ruler` uses `contain: paint` so the live blur is
isolated from the scrolling page. The always-on progress line is 1px `--accent`
with a 6px glow, and its 12px percentage uses `--accent-ink`. A separate 3px
`--ink` line (`top: -1.5px`, so it is vertically centred on the cursor) tracks
the crosshair while hovering and fades out when the pointer leaves. All of its
text respects the site's 12px minimum.

### Accessibility

- The rail itself is the slider (`role="scrollbar"`), not the thumb; it has a
  visible focus ring and live `aria-valuenow`/`aria-valuetext`.
- Dock entries are real `<a href="#section">` links, so screen readers and
  middle-click work even before JS enhances the jump. Their hit areas are at
  least 24×24px.
- The native scrollbar is hidden globally in `base.css`; `scrollbar-gutter:
  stable` avoids layout shift when the ruler activates.

### Reduced motion

`prefers-reduced-motion` turns off the 300ms mode transition and odometer
animation; the rail still functions and jumps instantly. It does **not** remove
the ruler — that is a usability aid, not decoration.

---

## Reveal

```ts
import { initReveal } from "./effects/reveal";
initReveal();
```

Add `data-reveal` to elements. CSS hides them only under `html.js`; add
`data-reveal-group` to a parent to stagger children with `--reveal-index`.
Reduced motion reveals everything immediately. No JS means content is visible.


