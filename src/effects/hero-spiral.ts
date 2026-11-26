/**
 * Hero spiral — dependency-free rotating card field.
 *
 * Cards are server-rendered DOM nodes. The module only writes transforms,
 * opacity and filter; the canvas draws the spiral arm underlay, tick marks and
 * construction circle. Works with 8–20 cards and pauses offscreen.
 */

export interface HeroSpiralOptions {
  arms?: number;
  mobileArms?: number;
  turns?: number;
  rMax?: number;
  birth?: number;
  spinDegPerMin?: number;
  journeysPerMin?: number;
  scrubPer1000?: number;
  wobblePx?: number;
  wobbleHz?: number;
  introDuration?: number;
  mobileCardLimit?: number;
  yScale?: number;
}

export interface HeroSpiralController {
  destroy(): void;
  pause(): void;
  resume(): void;
  replay(): void;
}

interface SpiralCard {
  el: HTMLElement;
  index: number;
  arm: number;
  baseAngle: number;
  u: number;
  base: number;
  hold: number;
  scale: number;
  size: number;
  visible: boolean;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const ARM_COLORS = [
  "#e05a3a",
  "#2f9e6b",
  "#2d81ff",
  "#7a5cff",
  "#c79a00",
  "#d24b8c",
];

export function mountHeroSpiral(
  root: HTMLElement,
  options: HeroSpiralOptions = {},
): HeroSpiralController {
  const canvas = root.querySelector<HTMLCanvasElement>(
    "[data-spiral-underlay]",
  )!;
  const ctx = canvas.getContext("2d");
  const cards: SpiralCard[] = [
    ...root.querySelectorAll<HTMLElement>("[data-spiral-card]"),
  ].map((el, index) => ({
    el,
    index,
    arm: 0,
    baseAngle: 0,
    u: 0,
    base: 0,
    hold: 1,
    scale: 1,
    size: 80,
    visible: true,
  }));

  if (!ctx || cards.length === 0) {
    return {
      destroy() {},
      pause() {},
      resume() {},
      replay() {},
    };
  }

  const context = ctx;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(pointer: fine)");
  const opts = {
    arms: options.arms ?? 6,
    mobileArms: options.mobileArms ?? 3,
    turns: options.turns ?? 1.05,
    rMax: options.rMax ?? 0.88,
    // Cards stay in the outer annulus, clear of the wordmark; the underlay
    // still draws its construction lines from the centre.
    birth: options.birth ?? 0.55,
    // The ring rotates as a group; radial conveyor drift is deliberately much
    // slower than the orbit so the motion reads as rotation, not crawling.
    spinDegPerMin: options.spinDegPerMin ?? -180,
    journeysPerMin: options.journeysPerMin ?? 0.12,
    scrubPer1000: options.scrubPer1000 ?? 0.2,
    wobblePx: options.wobblePx ?? 6,
    wobbleHz: options.wobbleHz ?? 0.25,
    introDuration: options.introDuration ?? 1.4,
    mobileCardLimit: options.mobileCardLimit ?? 8,
    yScale: options.yScale ?? 0.65,
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let centerX = 0;
  let centerY = 0;
  let rMax = 320;
  let spin = 0;
  let lastScrollY = window.scrollY;
  let pointer: { x: number; y: number } | null = null;
  let raf = 0;
  let running = false;
  let visible = true;
  let destroyed = false;
  let lastTime = 0;
  let lastUnderlay = 0;
  let startedAt = 0;
  let armPaths: { path: Path2D; ticks: Path2D; color: string }[] = [];
  let circlePath: Path2D | null = null;
  let mobile = false;
  let arms = opts.arms;

  function layout() {
    const rect = root.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    mobile = window.innerWidth < 720;
    arms = mobile ? opts.mobileArms : opts.arms;

    dpr = Math.min(1.25, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    centerX = width / 2;
    centerY = height * 0.55;
    rMax =
      (Math.hypot(width, height) / 2) *
      (mobile ? Math.max(0.52, opts.rMax - 0.26) : opts.rMax);

    buildUnderlayPaths();

    const limit = mobile ? opts.mobileCardLimit : cards.length;
    const denom = Math.max(1, limit - 1);

    cards.forEach((card, index) => {
      card.visible = index < limit;
      card.el.style.display = card.visible ? "" : "none";
      if (!card.visible) return;

      card.arm = index % arms;
      // Spread cards across the outer annulus, not the centre. This keeps the
      // wordmark breathing room and produces the reference's ring of icons.
      card.base = 0.18 + (index / denom) * 0.74;
      card.baseAngle =
        (card.arm / Math.max(1, arms)) * Math.PI * 2 +
        card.base * opts.turns * Math.PI * 2;
      if (!card.el.dataset.initialised) {
        card.u = card.base;
        card.el.dataset.initialised = "true";
      }
      card.size = card.el.offsetWidth || (mobile ? 58 : 88);
    });

    lastUnderlay = performance.now();
    drawUnderlay();
    if (reduceMotion.matches) renderStatic();
  }

  function cardPosition(card: SpiralCard, now: number) {
    // Rigid group orbit: every card keeps its slot angle and the whole ring
    // turns around the centre. Conveyor movement only changes the radius.
    const angle = card.baseAngle + spin;
    const radius = rMax * (opts.birth + card.u * (1 - opts.birth));
    const wobble =
      Math.sin(now * opts.wobbleHz * Math.PI * 2 + card.index * 1.7) *
      opts.wobblePx;
    return {
      x: centerX + Math.cos(angle) * radius + wobble * 0.5,
      y: centerY + Math.sin(angle) * radius * opts.yScale + wobble,
      radius,
    };
  }

  function buildUnderlayPaths() {
    armPaths = [];
    circlePath = null;
    if (typeof Path2D === "undefined") return;

    for (let arm = 0; arm < arms; arm += 1) {
      const angleOffset = (arm / arms) * Math.PI * 2;
      const path = new Path2D();
      const segments = 150;

      for (let step = 0; step <= segments; step += 1) {
        const t = step / segments;
        const angle = angleOffset + t * opts.turns * Math.PI * 2;
        const radius = rMax * (0.06 + t * 0.94);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * opts.yScale;
        if (step === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }

      const ticks = new Path2D();
      for (let tick = 0; tick < 16; tick += 1) {
        const t = 0.5 + (tick / 16) * 0.5;
        const angle = angleOffset + t * opts.turns * Math.PI * 2;
        const radius = rMax * (0.06 + t * 0.94);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * opts.yScale;
        const length = tick % 4 === 0 ? 10 : 5;
        ticks.moveTo(x, y);
        ticks.lineTo(
          x + Math.cos(angle) * length,
          y + Math.sin(angle) * length * opts.yScale,
        );
      }

      armPaths.push({
        path,
        ticks,
        color: ARM_COLORS[arm % ARM_COLORS.length],
      });
    }

    circlePath = new Path2D();
    circlePath.ellipse(
      0,
      0,
      rMax * 0.56,
      rMax * 0.56 * opts.yScale,
      0,
      0,
      Math.PI * 2,
    );
  }

  function isBehindCopy(x: number, y: number) {
    return (
      x > width * 0.08 &&
      x < width * 0.92 &&
      y > height * 0.26 &&
      y < height * 0.86
    );
  }

  /**
   * Desktop cards pass behind the wordmark and CTAs. A small rectangular
   * falloff hides them there instead of leaving ghost rectangles over the text.
   */
  function copyMask(x: number, y: number) {
    if (mobile) return isBehindCopy(x, y) ? 0.18 : 1;
    const dx = Math.max(width * 0.21 - x, 0, x - width * 0.79);
    // y is relative to the hero (which starts under the 48px nav), not the page.
    const dy = Math.max(height * 0.22 - y, 0, y - height * 0.68);
    return smoothstep(0, 55, Math.hypot(dx, dy));
  }

  function drawUnderlay() {
    context.clearRect(0, 0, width, height);
    if (width < 2 || height < 2) return;

    const dark =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        matchMedia("(prefers-color-scheme: dark)").matches);
    const baseAlpha = dark ? 0.6 : 0.36;
    const tickAlpha = dark ? 0.74 : 0.5;
    const lightLine = "rgba(16,16,20,0.36)";

    context.save();
    context.translate(centerX, centerY);
    context.rotate(spin);

    if (circlePath) {
      context.setLineDash([3, 6]);
      context.strokeStyle = dark
        ? "rgba(242,241,238,0.4)"
        : "rgba(16,16,20,0.32)";
      context.lineWidth = 0.8;
      context.globalAlpha = 0.8;
      context.stroke(circlePath);
      context.setLineDash([]);
    }

    for (const arm of armPaths) {
      // In the light theme the construction drawing reads as graphite; the
      // per-arm colour is reserved for the dark theme.
      context.strokeStyle = dark ? arm.color : lightLine;
      context.globalAlpha = baseAlpha;
      context.lineWidth = 1.2;
      context.stroke(arm.path);

      context.globalAlpha = tickAlpha;
      context.lineWidth = 0.9;
      context.stroke(arm.ticks);
    }

    context.restore();
    context.globalAlpha = 1;
  }

  function update(now: number, dt: number) {
    const elapsed = Math.max(0, (now - startedAt) / 1000);
    const burst = 1 + 2.4 * Math.exp(-elapsed / 1.15);
    const scrollDelta = clamp(window.scrollY - lastScrollY, -260, 260);
    lastScrollY = window.scrollY;
    spin += (dt * opts.spinDegPerMin * Math.PI) / 180 / 60;

    for (const card of cards) {
      if (!card.visible) continue;

      const position = cardPosition(card, now);
      if (pointer && !reduceMotion.matches) {
        const dx = position.x - pointer.x;
        const dy = position.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        const targetHold = distance < 96 ? 0.14 : 1;
        const targetScale = distance < 96 ? 1.045 : 1;
        card.hold += (targetHold - card.hold) * 0.08;
        card.scale += (targetScale - card.scale) * 0.1;
      } else {
        card.hold += (1 - card.hold) * 0.08;
        card.scale += (1 - card.scale) * 0.1;
      }

      card.u +=
        dt * (opts.journeysPerMin / 60) * burst * card.hold +
        (scrollDelta * opts.scrubPer1000) / 1000;
      card.u = ((card.u % 1) + 1) % 1;

      const next = cardPosition(card, now);
      const reveal = reduceMotion.matches
        ? 1
        : 0.22 +
          0.78 *
            smoothstep(
              card.u * opts.introDuration * 0.7,
              card.u * opts.introDuration * 0.7 + 0.5,
              elapsed,
            );
      // Fade only at the wrap points; keep the ring of cards opaque.
      const edgeFade =
        smoothstep(0, 0.012, card.u) * (1 - smoothstep(0.975, 1, card.u));
      const opacity = clamp(
        reveal * edgeFade * copyMask(next.x, next.y),
        0,
        1,
      );
      const opacityValue = opacity.toFixed(3);
      const zValue = String(140 + Math.round(card.u * 100));

      card.el.style.transform = `translate3d(${(next.x - card.size / 2).toFixed(1)}px, ${(next.y - card.size / 2).toFixed(1)}px, 0) scale(${card.scale.toFixed(3)})`;
      if (card.el.style.opacity !== opacityValue) {
        card.el.style.opacity = opacityValue;
      }
      if (card.el.style.zIndex !== zValue) {
        card.el.style.zIndex = zValue;
      }
    }

    if (now - lastUnderlay >= 80) {
      lastUnderlay = now;
      drawUnderlay();
    }
  }

  function renderStatic() {
    const now = performance.now();
    for (const card of cards) {
      if (!card.visible) continue;
      const position = cardPosition(card, now);
      const edgeFade =
        smoothstep(0, 0.012, card.u) * (1 - smoothstep(0.975, 1, card.u));
      card.el.style.transform = `translate3d(${(position.x - card.size / 2).toFixed(1)}px, ${(position.y - card.size / 2).toFixed(1)}px, 0)`;
      card.el.style.opacity = String(edgeFade * copyMask(position.x, position.y));
      card.el.style.zIndex = String(140 + Math.round(card.u * 100));
    }
    drawUnderlay();
  }

  function frame(now: number) {
    if (!running || destroyed) return;
    const raw = (now - lastTime) / 1000 || 0;
    // Slow drift at 20fps; scrolling temporarily runs at display rate so the
    // scroll scrub still feels direct.
    const scrolling = window.scrollY !== lastScrollY;
    if (raw < (scrolling ? 1 / 60 : 1 / 20)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const dt = clamp(raw, 0, 0.05);
    lastTime = now;
    update(now, dt);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || destroyed || reduceMotion.matches) return;
    running = true;
    lastTime = performance.now();
    lastScrollY = window.scrollY;
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function resume() {
    if (!visible || document.hidden) return;
    start();
  }

  function replay() {
    startedAt = performance.now();
    spin = 0;
    const limit = mobile ? opts.mobileCardLimit : cards.length;
    const denom = Math.max(1, limit - 1);
    cards.forEach((card, index) => {
      if (!card.visible) return;
      card.base = 0.18 + (index / denom) * 0.74;
      card.baseAngle =
        (card.arm / Math.max(1, arms)) * Math.PI * 2 +
        card.base * opts.turns * Math.PI * 2;
      card.u = card.base;
    });
    if (reduceMotion.matches) renderStatic();
    else resume();
  }

  // -----------------------------------------------------------------------
  // Events
  // -----------------------------------------------------------------------

  const onPointerMove = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const onPointerLeave = () => {
    pointer = null;
  };

  if (!reduceMotion.matches && finePointer.matches) {
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave, { passive: true });
  }

  const intersection =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            if (visible && !document.hidden) start();
            else pause();
          },
          { threshold: 0 },
        )
      : null;
  intersection?.observe(root);

  const onVisibility = () => {
    if (document.hidden) pause();
    else if (visible) start();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const resizeObserver =
    "ResizeObserver" in window ? new ResizeObserver(() => layout()) : null;
  resizeObserver?.observe(root);
  window.addEventListener("resize", layout);

  const themeObserver = new MutationObserver(() => {
    drawUnderlay();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // -----------------------------------------------------------------------
  // Boot
  // -----------------------------------------------------------------------

  startedAt = performance.now();
  layout();

  if (reduceMotion.matches) {
    renderStatic();
  } else {
    start();
  }

  return {
    pause,
    resume,
    replay,
    destroy() {
      destroyed = true;
      pause();
      intersection?.disconnect();
      resizeObserver?.disconnect();
      themeObserver.disconnect();
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", layout);
    },
  };
}

