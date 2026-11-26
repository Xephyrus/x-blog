/**
 * Hero spiral — dependency-free recreation of the getartcraft.com card field.
 *
 * Cards are server-rendered DOM nodes; the module only writes transform/opacity
 * and the canvas draws the six spiral arms, tick marks and construction circle.
 *
 * Motion model (faithful to the reference):
 *  - cards are dealt round-robin across `arms` spiral arms,
 *  - each card travels from the birth radius (near the centre) out to the outer
 *    edge along its arm (`u` advances continuously), and recycles,
 *  - the whole field slowly rotates (`spin`),
 *  - scrolling scrubs the conveyor, hovering slows the card under the cursor.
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
  u: number;
  scale: number;
  size: number;
  visible: boolean;
  hovered: boolean;
  pinned: boolean;
  pinX: number;
  pinY: number;
  renderX: number;
  renderY: number;
  renderReady: boolean;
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
    u: 0,
    scale: 1,
    size: 80,
    visible: true,
    hovered: false,
    pinned: false,
    pinX: 0,
    pinY: 0,
    renderX: 0,
    renderY: 0,
    renderReady: false,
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
    rMax: options.rMax ?? 0.9,
    birth: options.birth ?? 0.46,
    spinDegPerMin: options.spinDegPerMin ?? -140,
    journeysPerMin: options.journeysPerMin ?? 2.2,
    scrubPer1000: options.scrubPer1000 ?? 0.35,
    wobblePx: options.wobblePx ?? 6,
    wobbleHz: options.wobbleHz ?? 0.25,
    introDuration: options.introDuration ?? 2,
    mobileCardLimit: options.mobileCardLimit ?? 10,
    yScale: options.yScale ?? 1,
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
  let perArm = 1;

  /** Deal cards round-robin across the arms with a golden stagger. */
  function distributeCards(limit: number) {
    perArm = Math.max(1, Math.ceil(limit / arms));
    cards.forEach((card, index) => {
      card.visible = index < limit;
      card.el.style.display = card.visible ? "" : "none";
      if (!card.visible) return;
      card.arm = index % arms;
      const slot = Math.floor(index / arms);
      const u = ((slot + card.arm * 0.38) / perArm) % 1;
      card.u = u;
      card.hovered = false;
      card.pinned = false;
      card.renderReady = false;
      card.size = card.el.offsetWidth || (mobile ? 58 : 88);
    });
  }

  function layout() {
    const rect = root.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    mobile = window.innerWidth < 720;
    arms = mobile ? opts.mobileArms : opts.arms;

    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    centerX = width / 2;
    centerY = height / 2;
    rMax = (Math.hypot(width, height) / 2) * opts.rMax;

    buildUnderlayPaths();

    const limit = mobile ? opts.mobileCardLimit : cards.length;
    distributeCards(limit);

    lastUnderlay = 0;
    drawUnderlay();
    if (reduceMotion.matches) renderStatic();
  }

  // The underlay spiral still starts near the centre; cards only occupy the
  // outer part of it so the wordmark keeps a clear island.
  const guideBirth = 0.08;

  function armAngle(arm: number, t: number) {
    return (arm / Math.max(1, arms)) * Math.PI * 2 + t * opts.turns * Math.PI * 2;
  }

  function armRadius(t: number, birth = opts.birth) {
    return rMax * (birth + t * (1 - birth));
  }

  function guideT(u: number) {
    const radius = opts.birth + u * (1 - opts.birth);
    return (radius - guideBirth) / (1 - guideBirth);
  }

  function cardPosition(card: SpiralCard, now: number) {
    const angle = armAngle(card.arm, guideT(card.u)) + spin;
    const radius = armRadius(card.u);
    // `now` is milliseconds; the wobble frequency is in Hz, so convert first.
    const seconds = now / 1000;
    const wobble =
      Math.sin(seconds * opts.wobbleHz * Math.PI * 2 + card.index * 1.7) *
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
      const path = new Path2D();
      const segments = 160;

      for (let step = 0; step <= segments; step += 1) {
        const t = step / segments;
        const angle = armAngle(arm, t);
        const radius = armRadius(t, guideBirth);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * opts.yScale;
        if (step === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }

      const ticks = new Path2D();
      for (let tick = 0; tick < 16; tick += 1) {
        const t = 0.5 + (tick / 16) * 0.5;
        const angle = armAngle(arm, t);
        const radius = armRadius(t, guideBirth);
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

  function drawUnderlay() {
    context.clearRect(0, 0, width, height);
    if (width < 2 || height < 2) return;

    const dark =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        matchMedia("(prefers-color-scheme: dark)").matches);
    const baseAlpha = dark ? 0.58 : 0.3;
    const tickAlpha = dark ? 0.7 : 0.42;
    const lightLine = "rgba(16,16,20,0.3)";

    context.save();
    context.translate(centerX, centerY);
    context.rotate(spin);

    if (circlePath) {
      context.setLineDash([3, 6]);
      context.strokeStyle = dark
        ? "rgba(242,241,238,0.36)"
        : "rgba(16,16,20,0.26)";
      context.lineWidth = 0.8;
      context.globalAlpha = 0.8;
      context.stroke(circlePath);
      context.setLineDash([]);
    }

    for (const arm of armPaths) {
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

  function cardOpacity(card: SpiralCard, elapsed: number) {
    // Fade in at the birth radius and out at the outer edge.
    const edgeFade =
      smoothstep(0, 0.05, card.u) * (1 - smoothstep(0.94, 1, card.u));
    if (reduceMotion.matches) return edgeFade;
    // Intro wave sweeps from the centre outward.
    const reveal = smoothstep(
      card.u * opts.introDuration * 0.6,
      card.u * opts.introDuration * 0.6 + 0.55,
      elapsed,
    );
    return clamp(edgeFade * reveal, 0, 1);
  }

  function update(now: number, dt: number) {
    const elapsed = Math.max(0, (now - startedAt) / 1000);
    const burst = 1 + 2.6 * Math.exp(-elapsed / 1.1);
    const scrollDelta = clamp(window.scrollY - lastScrollY, -260, 260);
    lastScrollY = window.scrollY;

    // Initialise positions for first-frame hover detection.
    for (const card of cards) {
      if (!card.visible || card.renderReady) continue;
      const field = cardPosition(card, now);
      card.renderX = field.x;
      card.renderY = field.y;
      card.renderReady = true;
    }

    // Only one card can be hovered at a time. Keep the current one while the
    // pointer stays near it (hysteresis), otherwise pick the nearest card.
    let hoverTarget: SpiralCard | null =
      cards.find((card) => card.hovered) ?? null;
    if (hoverTarget) {
      const d = Math.hypot(
        hoverTarget.pinX - (pointer?.x ?? 0),
        hoverTarget.pinY - (pointer?.y ?? 0),
      );
      if (!pointer || d > 110) hoverTarget = null;
    }
    if (!hoverTarget && pointer && !reduceMotion.matches && finePointer.matches) {
      let best = 80;
      for (const card of cards) {
        if (!card.visible || !card.renderReady) continue;
        const d = Math.hypot(
          card.renderX - pointer.x,
          card.renderY - pointer.y,
        );
        if (d < best) {
          best = d;
          hoverTarget = card;
        }
      }
    }

    // While a card is hovered the entire field freezes; the hovered card is
    // the only one that changes (scale up). Everything resumes on release.
    const frozen = hoverTarget !== null;
    if (!frozen) {
      spin += (dt * opts.spinDegPerMin * Math.PI) / 180 / 60;
    }

    for (const card of cards) {
      if (!card.visible) continue;

      const hoverNow = card === hoverTarget;
      if (hoverNow && !card.hovered) {
        card.hovered = true;
        card.pinned = true;
        card.pinX = card.renderX;
        card.pinY = card.renderY;
      } else if (!hoverNow && card.hovered) {
        card.hovered = false;
      }

      const targetScale = card.hovered ? 1.2 : 1;
      card.scale += (targetScale - card.scale) * 0.14;

      if (frozen) {
        if (hoverNow) {
          card.renderX = card.pinX;
          card.renderY = card.pinY;
        }
        // Non-hovered cards keep their current render position untouched.
      } else {
        card.u +=
          dt * (opts.journeysPerMin / 60) * burst +
          (scrollDelta * opts.scrubPer1000) / 1000;
        if (card.u > 1) card.u -= 1;
        if (card.u < 0) card.u += 1;

        const next = cardPosition(card, now);
        if (card.pinned) {
          // Smoothly rejoin the track after the pointer leaves.
          card.renderX += (next.x - card.renderX) * 0.18;
          card.renderY += (next.y - card.renderY) * 0.18;
          if (
            Math.hypot(next.x - card.renderX, next.y - card.renderY) < 0.5
          ) {
            card.renderX = next.x;
            card.renderY = next.y;
            card.pinned = false;
          }
        } else {
          card.renderX = next.x;
          card.renderY = next.y;
        }
      }

      const opacityValue = cardOpacity(card, elapsed).toFixed(3);
      const zValue = card.hovered
        ? "400"
        : String(100 + Math.round(card.u * 160));

      card.el.style.transform = `translate3d(${(card.renderX - card.size / 2).toFixed(1)}px, ${(card.renderY - card.size / 2).toFixed(1)}px, 0) scale(${card.scale.toFixed(3)})`;
      if (card.el.style.opacity !== opacityValue) {
        card.el.style.opacity = opacityValue;
      }
      if (card.el.style.zIndex !== zValue) {
        card.el.style.zIndex = zValue;
      }
    }

    if (!frozen && now - lastUnderlay >= 50) {
      lastUnderlay = now;
      drawUnderlay();
    }
  }

  function renderStatic() {
    const now = performance.now();
    for (const card of cards) {
      if (!card.visible) continue;
      const position = cardPosition(card, now);
      const opacity = cardOpacity(card, 10);
      card.el.style.transform = `translate3d(${(position.x - card.size / 2).toFixed(1)}px, ${(position.y - card.size / 2).toFixed(1)}px, 0)`;
      card.el.style.opacity = String(opacity);
      card.el.style.zIndex = String(100 + Math.round(card.u * 160));
    }
    drawUnderlay();
  }

  function frame(now: number) {
    if (!running || destroyed) return;
    const raw = (now - lastTime) / 1000 || 0;
    // Run at the display rate; throttling to 30fps produced visible stepping.
    if (raw < 1 / 90) {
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
    distributeCards(limit);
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
