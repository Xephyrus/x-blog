# Reusable Effects

Two signature effects are isolated in [`src/effects/`](../src/effects). Both are
plain TypeScript with no framework, no GSAP, no Lenis, and no build-time magic.
Copy the TS file and the matching CSS block into another project and call the
mount function from any client entry point.

- [`hero-spiral.ts`](../src/effects/hero-spiral.ts) — rotating card field.
- [`ruler-scrollbar.ts`](../src/effects/ruler-scrollbar.ts) — ruler scrollbar.
- [`reveal.ts`](../src/effects/reveal.ts) — tiny IntersectionObserver reveal.

The Astro wrappers (`HeroSpiral.astro`, `RulerScrollbar.astro`) only render the
DOM contract and call the mount function. They can be replaced with any
markup that matches the contract below.

---

## Hero spiral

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
  The module writes only `transform`, `opacity`, `z-index` and `display`.
- Cards are decorative. Do not put focusable controls inside them; the example
  uses `aria-hidden="true"` on the cards wrapper.
- The scrim layer sits above cards and below content.

### API

```ts
import { mountHeroSpiral } from "./effects/hero-spiral";

const spiral = mountHeroSpiral(document.querySelector("[data-hero-spiral]"), {
  arms: 6,
  turns: 1.05,
  rMax: 0.9,             // × half-diagonal
  birth: 0.46,           // card birth radius × rMax (outer field)
  spinDegPerMin: -140,
  journeysPerMin: 2.2,
  wobblePx: 6,
  wobbleHz: 0.25,
  introDuration: 2,
  mobileArms: 3,
  mobileCardLimit: 10,
  yScale: 1,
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
| `turns` | `1.05` | Revolutions from birth to outer edge |
| `rMax` | `0.9` | Outer radius × half-diagonal |
| `birth` | `0.46` | Card birth radius × rMax |
| `spinDegPerMin` | `-140` | Global field rotation |
| `journeysPerMin` | `2.2` | Conveyor speed along the arms |
| `wobblePx` / `wobbleHz` | `6` / `0.25` | Idle drift |
| `introDuration` | `2` | Reveal wave duration |
| `mobileCardLimit` | `10` | Visible cards on mobile |
| `yScale` | `1` | Vertical squash |

### Behaviour

- Cards are dealt round-robin across six spiral arms and travel along the outer
  part of those arms. The underlay spiral starts near the centre (`guideBirth`
  0.08), but cards are born at 46% of `rMax`, leaving a clear island for the
  wordmark. Their angle is derived from the guide spiral so they still ride the
  drawn line, then recycle.
- The whole field slowly rotates (`spin`), while the conveyor advances each
  card's `u`.
- When `u` wraps from 1 to 0 the card fades at the edge, so the rebirth is
  invisible.
- The first 2s is an intro wave that sweeps from the centre outward; cards start
  slightly displaced and fade in.
- The conveyor runs at a constant speed; page scrolling does not alter the
  card positions.
- The centre scrim keeps cards behind the wordmark dimmed; cards fade in as they
  leave the birth radius.
- Pointer hover freezes the **entire field** (conveyor, orbit and wobble), pins
  the card under the cursor at its current screen position and scales it to
  **120%** from its centre. Releasing the pointer resumes every card, and the
  hovered card glides back onto its track. Scrolling clears the pointer so a
  stationary cursor cannot keep cards pinned while the page moves. This is
  disabled on coarse pointers and for reduced motion.
- The loop pauses when the hero is offscreen or the tab is hidden.
- Canvas DPR is capped at 1.5. Underlay lines are graphite in light mode and
  six per-arm colours in dark mode.

### Performance notes

- 18 DOM cards + one canvas is the intended budget. The module reads layout only
  in `layout()`/resize, never inside the rAF loop.
- Cards are text tiles (Inter/system, 12–14px) with brand-coloured backgrounds;
  there are no hero images to decode. Mobile cards are 68–82px so longer labels
  (`TypeScript`, `JavaScript`) fit without clipping.
- Cards update every animation frame; the underlay redraws every ~50ms with
  cached `Path2D` geometry.
- Do not apply CSS transitions to the card's `transform`; the loop updates it
  every frame. Keep all tile text at or above the site's 12px floor.

### Reduced motion / no JS

With `prefers-reduced-motion: reduce`, the module renders one static frame and
does not start rAF. Without JS, cards stay at `opacity: 0`; the rest of the hero
(wordmark, heading, CTAs) is normal HTML and remains usable.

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


