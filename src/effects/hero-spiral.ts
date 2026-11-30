/**
 * Hero spiral — dependency-free recreation of the getartcraft.com card field.
 *
 * Math / motion tuned to ArtCraft's public Galaxy tunables (layout / motion / look):
 *  - True Archimedean arms: r = b · θ, θ ∈ [θBirth, θExit]
 *  - θMax = turns · 2π, b = rMax / θMax, rMax = rMaxFrac · halfDiag
 *  - θBirth = birthFrac · θMax; θExit = (halfDiag + 1.5 · cardH) / b
 *  - Global conveyor phase G = idleP + scrollY · scrub / 1000
 *    u = fract((slot + 0.5 + arm · jitter) / slots + G)
 *  - Density sizing: min(cardHCap · innerRamp, density · nearestGap)
 *  - Arm color pulses, pointer tug, soft hold (holdTau / restTau)
 */

export interface HeroSpiralOptions {
  arms?: number;
  mobileArms?: number;
  turns?: number;
  mobileTurns?: number;
  /** Track pitch as a fraction of half-diagonal (ArtCraft rMaxFrac). */
  rMax?: number;
  mobileRMax?: number;
  /** Birth radius as a fraction of θMax. Higher = born further from centre. */
  birth?: number;
  mobileBirth?: number;
  /** Journey fraction before a card can be hovered / freeze the field. */
  hoverMinU?: number;
  /** Card height ceiling as a fraction of viewport height. */
  cardHFrac?: number;
  mobileCardHFrac?: number;
  /** Fraction of nearest-neighbor gap each card may fill. */
  density?: number;
  mobileDensityX?: number;
  spinDegPerMin?: number;
  journeysPerMin?: number;
  /** Conveyor journeys advanced per 1000px of scroll. */
  scrub?: number;
  wobblePx?: number;
  wobbleHz?: number;
  introDuration?: number;
  /** Intro conveyor speed multiplier that eases down. */
  burstX?: number;
  burstDur?: number;
  /** Outward drift during intro reveal (ArtCraft rollChunk). */
  rollChunk?: number;
  /** Arm desync in slot gaps (0 = lockstep, ArtCraft default 0.76). */
  armJitter?: number;
  /** Blur at birth as a fraction of card size. */
  blurMax?: number;
  /** Journey fraction where blur fully resolves. */
  blurEnd?: number;
  /** Birth opacity fade band (no exit fade — ArtCraft optics). */
  fadeBand?: number;
  /** Newborn size as a fraction of full card size, ramping up with journey. */
  innerCap?: number;
  /** Extra margin past halfDiag when computing θExit, in card heights. */
  exitPad?: number;
  /** Soft hold when hovering (0 = hard freeze, 1 = full hold). */
  holdStrength?: number;
  holdTau?: number;
  restTau?: number;
  holdWobble?: number;
  /** Cursor field radius and tug displacement (ArtCraft pointer). */
  fieldPx?: number;
  tugPx?: number;
  mobileCardLimit?: number;
  yScale?: number;
  circFrac?: number;
  ticksPerArm?: number;
  lineW?: number;
  lineAlpha?: number;
  tickAlpha?: number;
  pulseAlpha?: number;
  pulseSpeed?: number;
  pulseWidth?: number;
  pulseW?: number;
  pulseCount?: number;
  /** Clear margin around the copy stack (ArtCraft keepPad). */
  keepPad?: number;
  /** Fade band past the keep-out edge, in px (ArtCraft keepBand). */
  keepBand?: number;
  keepBandMobile?: number;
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
  slot: number;
  u: number;
  /** Per-card conveyor lag while the field holds (ArtCraft eo[]). */
  holdLag: number;
  scale: number;
  /** Visual size in px (density target); layout box stays near baseSize. */
  size: number;
  baseSize: number;
  visible: boolean;
  hovered: boolean;
  hoverAmt: number;
  keepOut: number;
  pinned: boolean;
  pinX: number;
  pinY: number;
  renderX: number;
  renderY: number;
  fieldX: number;
  fieldY: number;
  renderReady: boolean;
  lastBlur: string;
  lastSize: number;
  lastShadow: string;
  lastHoverAmt: number;
  lastShadowSize: number;
  lastTx: number;
  lastTy: number;
  lastScale: number;
  lastOpacity: string;
  glow: string;
  glowRgb: [number, number, number];
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const fract = (value: number) => value - Math.floor(value);

const ARM_COLORS = [
  "#e05a3a",
  "#2f9e6b",
  "#2d81ff",
  "#7a5cff",
  "#c79a00",
  "#d24b8c",
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = Number.parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function readGlow(el: HTMLElement): string {
  const raw = getComputedStyle(el).getPropertyValue("--tile-bg").trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return raw;
  return "#2d81ff";
}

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
  ].map((el, index) => {
    const glow = readGlow(el);
    return {
      el,
      index,
      arm: 0,
      slot: 0,
      u: 0,
      holdLag: 0,
      scale: 1,
      size: 80,
      baseSize: 80,
      visible: true,
      hovered: false,
      hoverAmt: 0,
      keepOut: 1,
      pinned: false,
      pinX: 0,
      pinY: 0,
      renderX: 0,
      renderY: 0,
      fieldX: 0,
      fieldY: 0,
      renderReady: false,
      lastBlur: "",
      lastSize: 0,
      lastShadow: "",
      lastHoverAmt: -1,
      lastShadowSize: -1,
      lastTx: Number.NaN,
      lastTy: Number.NaN,
      lastScale: Number.NaN,
      lastOpacity: "",
      glow,
      glowRgb: hexToRgb(glow),
    };
  });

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
    mobileTurns: options.mobileTurns ?? 0.7,
    rMax: options.rMax ?? 0.7,
    mobileRMax: options.mobileRMax ?? 0.8,
    // Past the wordmark island so centre-cursor work doesn't freeze newborns.
    birth: options.birth ?? 0.28,
    mobileBirth: options.mobileBirth ?? 0.22,
    hoverMinU: options.hoverMinU ?? 0.2,
    // ArtCraft uses 0.25 with ~64 cards; with 18 tiles a lower cap keeps
    // the field airy instead of every card slamming into cardHCap.
    cardHFrac: options.cardHFrac ?? 0.145,
    mobileCardHFrac: options.mobileCardHFrac ?? 0.18,
    density: options.density ?? 0.78,
    mobileDensityX: options.mobileDensityX ?? 1.1,
    spinDegPerMin: options.spinDegPerMin ?? -50,
    journeysPerMin: options.journeysPerMin ?? 0.57,
    scrub: options.scrub ?? 0.2,
    wobblePx: options.wobblePx ?? 6,
    wobbleHz: options.wobbleHz ?? 0.25,
    introDuration: options.introDuration ?? 4,
    burstX: options.burstX ?? 3,
    burstDur: options.burstDur ?? 2.5,
    rollChunk: options.rollChunk ?? 0.12,
    armJitter: options.armJitter ?? 0.76,
    blurMax: options.blurMax ?? 0.12,
    blurEnd: options.blurEnd ?? 0.18,
    fadeBand: options.fadeBand ?? 0.15,
    innerCap: options.innerCap ?? 0.45,
    exitPad: options.exitPad ?? 1.5,
    holdStrength: options.holdStrength ?? 1,
    holdTau: options.holdTau ?? 0.15,
    restTau: options.restTau ?? 1,
    holdWobble: options.holdWobble ?? 1.2,
    fieldPx: options.fieldPx ?? 320,
    tugPx: options.tugPx ?? 8,
    mobileCardLimit: options.mobileCardLimit ?? 14,
    yScale: options.yScale ?? 1,
    circFrac: options.circFrac ?? 0.56,
    ticksPerArm: options.ticksPerArm ?? 16,
    // Hairline tracks + soft density waves (ArtCraft galaxyLook, light-tuned).
    lineW: options.lineW ?? 0.85,
    lineAlpha: options.lineAlpha ?? 0.2,
    tickAlpha: options.tickAlpha ?? 0.14,
    pulseAlpha: options.pulseAlpha ?? 0.55,
    pulseSpeed: options.pulseSpeed ?? 0.16,
    pulseWidth: options.pulseWidth ?? 0.1,
    pulseW: options.pulseW ?? 1.35,
    pulseCount: options.pulseCount ?? 3,
    keepPad: options.keepPad ?? 8,
    keepBand: options.keepBand ?? 40,
    keepBandMobile: options.keepBandMobile ?? 12,
  };

  const keepEl =
    root.querySelector<HTMLElement>("[data-spiral-keep]") ??
    root.querySelector<HTMLElement>(".hero__wordmark-wrap");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let centerX = 0;
  let centerY = 0;
  let halfDiag = 320;
  let trackR = 320;
  let spiralB = 1;
  let thetaMax = Math.PI * 2;
  let thetaBirth = 0.08 * Math.PI * 2;
  let thetaExit = Math.PI * 2;
  let cardHCap = 120;
  let keepCX = 0;
  let keepCY = 0;
  let keepW = 0;
  let keepH = 0;
  let spin = 0;
  let idleP = 0;
  let lastPhase = 0;
  let holdTarget = 0;
  let holdRest = 0;
  let fieldK = 1;
  let pointer: { x: number; y: number } | null = null;
  let scrolling = false;
  let scrollTimer = 0;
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
  let turns = opts.turns;
  let perArm = 1;
  let darkTheme = false;
  let rootLeft = 0;
  let rootTop = 0;
  const nearestGaps = new Float64Array(cards.length);

  function refreshTheme() {
    darkTheme =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function distributeCards(limit: number) {
    perArm = Math.max(1, Math.ceil(limit / arms));
    cards.forEach((card, index) => {
      card.visible = index < limit;
      card.el.style.display = card.visible ? "" : "none";
      if (!card.visible) {
        card.el.style.filter = "";
        card.el.style.boxShadow = "";
        card.lastBlur = "";
        card.lastShadow = "";
        return;
      }
      card.arm = index % arms;
      card.slot = Math.floor(index / arms);
      card.holdLag = 0;
      card.hovered = false;
      card.hoverAmt = 0;
      card.pinned = false;
      card.renderReady = false;
      card.size = 0;
      card.lastBlur = "";
      card.lastSize = 0;
      card.lastShadow = "";
      card.lastHoverAmt = -1;
      card.lastShadowSize = -1;
      card.lastTx = Number.NaN;
      card.lastTy = Number.NaN;
      card.lastScale = Number.NaN;
      card.lastOpacity = "";
      card.glow = readGlow(card.el);
      card.glowRgb = hexToRgb(card.glow);
      card.baseSize = Math.min(
        cardHCap,
        Math.max(58, card.el.offsetWidth || (mobile ? 68 : 96)),
      );
    });
  }

  function layout() {
    const rect = root.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    rootLeft = rect.left;
    rootTop = rect.top;
    mobile = window.innerWidth < 720;
    arms = mobile ? opts.mobileArms : opts.arms;
    turns = mobile ? opts.mobileTurns : opts.turns;
    refreshTheme();

    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.imageSmoothingEnabled = true;
    canvas.style.transform = "";

    centerX = width / 2;
    centerY = height / 2;
    halfDiag = Math.hypot(width, height) / 2;

    if (keepEl) {
      const keepRect = keepEl.getBoundingClientRect();
      keepCX = keepRect.left - rootLeft + keepRect.width / 2;
      keepCY = keepRect.top - rootTop + keepRect.height / 2;
      keepW = keepRect.width / 2;
      keepH = keepRect.height / 2;
    } else {
      keepCX = centerX;
      keepCY = centerY;
      keepW = Math.min(220, width * 0.22);
      keepH = Math.min(160, height * 0.18);
    }

    const rMaxFrac = mobile ? opts.mobileRMax : opts.rMax;
    trackR = halfDiag * rMaxFrac;
    thetaMax = turns * Math.PI * 2;
    spiralB = trackR / Math.max(1e-6, thetaMax);
    thetaBirth = (mobile ? opts.mobileBirth : opts.birth) * thetaMax;

    const hFrac = mobile ? opts.mobileCardHFrac : opts.cardHFrac;
    cardHCap = Math.min(340, Math.max(70, height * hFrac));
    thetaExit = (halfDiag + opts.exitPad * cardHCap) / spiralB;

    const limit = mobile ? opts.mobileCardLimit : cards.length;
    distributeCards(limit);

    buildUnderlayPaths();
    lastUnderlay = 0;
    drawUnderlay(performance.now());
    if (reduceMotion.matches) renderStatic();
  }

  function armAngleAtTheta(arm: number, theta: number) {
    return (arm / Math.max(1, arms)) * Math.PI * 2 + theta + spin;
  }

  function guideTheta(t: number) {
    // ArtCraft draws guides from ~0.3·θBirth out toward θExit.
    const start = 0.3 * thetaBirth;
    return start + t * (thetaExit * 0.92 - start);
  }

  function cardTheta(u: number) {
    return thetaBirth + u * (thetaExit - thetaBirth);
  }

  function cardFieldXY(card: SpiralCard, now: number) {
    const theta = cardTheta(card.u);
    const radius = spiralB * theta;
    const angle = armAngleAtTheta(card.arm, theta);
    const seconds = now / 1000;
    const holdMul = 1 + (opts.holdWobble - 1) * holdRest;
    const wobbleAmp = opts.wobblePx * holdMul * (1 - card.hoverAmt);
    const w1 = Math.sin(seconds * opts.wobbleHz * Math.PI * 2 + card.index * 2.399);
    const w2 = Math.cos(seconds * opts.wobbleHz * Math.PI * 1.4 + card.index * 1.713);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // ArtCraft dual-axis wobble in the arm's local frame.
    const wx = wobbleAmp * (-w1 * sin + 0.6 * w2 * cos);
    const wy = wobbleAmp * (w1 * cos + 0.6 * w2 * sin) * opts.yScale;
    return {
      x: centerX + cos * radius + wx,
      y: centerY + sin * radius * opts.yScale + wy,
      radius,
      theta,
    };
  }

  function buildUnderlayPaths() {
    armPaths = [];
    circlePath = null;
    if (typeof Path2D === "undefined") return;

    for (let arm = 0; arm < arms; arm += 1) {
      const path = new Path2D();
      // Dense sampling keeps Archimedean arms from looking faceted.
      const segments = 360;

      for (let step = 0; step <= segments; step += 1) {
        const t = step / segments;
        const theta = guideTheta(t);
        const angle = (arm / Math.max(1, arms)) * Math.PI * 2 + theta;
        const radius = spiralB * theta;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * opts.yScale;
        if (step === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }

      const ticks = new Path2D();
      const tickCount = opts.ticksPerArm;
      for (let tick = 0; tick < tickCount; tick += 1) {
        // ArtCraft: ticks straddle outer half (.45 → 1.0 of drawn span).
        const t = 0.45 + ((tick + 0.5) / Math.max(1, tickCount)) * 0.55;
        const theta = guideTheta(t);
        const angle = (arm / Math.max(1, arms)) * Math.PI * 2 + theta;
        const radius = spiralB * theta;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * opts.yScale;
        const length = tick % 4 === 0 ? 5.5 : 2.8;
        ticks.moveTo(x, y);
        ticks.lineTo(
          x + Math.cos(angle) * length,
          y + Math.sin(angle) * length * opts.yScale,
        );
      }

      armPaths.push({
        path,
        ticks,
        color: ARM_COLORS[arm % ARM_COLORS.length] ?? "#2d81ff",
      });
    }

    circlePath = new Path2D();
    const circR = trackR * opts.circFrac;
    circlePath.ellipse(0, 0, circR, circR * opts.yScale, 0, 0, Math.PI * 2);
  }

  /**
   * Soft density wave along an arm: one continuous ribbon with tapered
   * width/alpha (ArtCraft: sharp head, long fading tail — not stamped blobs).
   */
  function drawArmPulses(
    armIndex: number,
    color: string,
    now: number,
    dark: boolean,
  ) {
    if (opts.pulseAlpha < 0.01) return;
    const phase = (now / 1000) * opts.pulseSpeed;
    const halfW = opts.pulseWidth * 1.5;
    const samples = 22;
    const armBase = (armIndex / Math.max(1, arms)) * Math.PI * 2;
    const stroke = dark ? color : "rgba(16,16,20,0.82)";
    const alphaBoost = dark ? 0.95 : 0.55;
    const xs = new Float64Array(samples + 1);
    const ys = new Float64Array(samples + 1);
    const envs = new Float64Array(samples + 1);

    for (let i = 0; i < opts.pulseCount; i += 1) {
      const center = fract(phase + i / opts.pulseCount + armIndex * 0.17);
      const t0 = clamp(center - halfW, 0, 1);
      const t1 = clamp(center + halfW * 0.42, 0, 1);
      if (t1 - t0 < 1e-4) continue;

      let peak = 0;
      for (let s = 0; s <= samples; s += 1) {
        const t = t0 + ((t1 - t0) * s) / samples;
        const theta = guideTheta(t);
        const angle = armBase + theta;
        const radius = spiralB * theta;
        xs[s] = Math.cos(angle) * radius;
        ys[s] = Math.sin(angle) * radius * opts.yScale;
        const d = (t - center) / Math.max(1e-4, opts.pulseWidth);
        // Long soft trail behind (d<0), tight falloff ahead of the head.
        const env = d < 0 ? Math.exp(-d * d * 0.42) : Math.exp(-d * d * 3.6);
        envs[s] = env;
        if (env > peak) peak = env;
      }
      if (peak < 0.05) continue;

      // Soft under-ribbon (continuous).
      context.beginPath();
      context.moveTo(xs[0]!, ys[0]!);
      for (let s = 1; s <= samples; s += 1) context.lineTo(xs[s]!, ys[s]!);
      context.strokeStyle = stroke;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.globalAlpha = opts.pulseAlpha * alphaBoost * 0.22;
      context.lineWidth = opts.lineW + opts.pulseW * 0.25;
      context.stroke();

      // Variable-width core: short overlapping segments follow the envelope
      // so the comet reads as one flowing stroke, not discrete stamps.
      context.lineCap = "round";
      for (let s = 1; s <= samples; s += 1) {
        const env = Math.max(envs[s - 1]!, envs[s]!);
        if (env < 0.06) continue;
        context.beginPath();
        context.moveTo(xs[s - 1]!, ys[s - 1]!);
        context.lineTo(xs[s]!, ys[s]!);
        context.globalAlpha = opts.pulseAlpha * alphaBoost * env;
        context.lineWidth = opts.lineW + opts.pulseW * env;
        context.stroke();
      }
    }
  }

  function drawUnderlay(now: number) {
    context.clearRect(0, 0, width, height);
    if (width < 2 || height < 2) return;

    const dark = darkTheme;
    const baseAlpha = dark ? opts.lineAlpha * 1.65 : opts.lineAlpha;
    const tickA = dark ? opts.tickAlpha * 1.25 : opts.tickAlpha;
    // Graphite hairlines in light mode — closer to ArtCraft's underlay.
    const lightLine = "rgba(16,16,20,0.62)";

    context.save();
    context.translate(centerX, centerY);
    // Rotate in-canvas (not CSS) so the bitmap always covers the viewport;
    // CSS rotate on the element would clip mid-edges as corners swing out.
    context.rotate(spin);

    if (circlePath) {
      context.setLineDash([2.5, 5.5]);
      context.strokeStyle = dark
        ? "rgba(242,241,238,0.3)"
        : "rgba(16,16,20,0.18)";
      context.lineWidth = 0.7;
      context.globalAlpha = 0.9;
      context.stroke(circlePath);
      context.setLineDash([]);
    }

    for (let armIndex = 0; armIndex < armPaths.length; armIndex += 1) {
      const arm = armPaths[armIndex]!;
      context.strokeStyle = dark ? arm.color : lightLine;
      context.globalAlpha = baseAlpha;
      context.lineWidth = opts.lineW;
      context.lineJoin = "round";
      context.lineCap = "round";
      context.stroke(arm.path);

      context.globalAlpha = tickA;
      context.lineWidth = Math.max(0.55, opts.lineW * 0.55);
      context.lineCap = "butt";
      context.stroke(arm.ticks);

      if (!reduceMotion.matches) {
        drawArmPulses(armIndex, arm.color, now, dark);
      }
    }

    context.restore();
    context.globalAlpha = 1;
    context.lineCap = "butt";
  }

  function cardOpacity(card: SpiralCard, elapsed: number) {
    const edgeFade = smoothstep(0, opts.fadeBand, card.u);
    if (reduceMotion.matches) return edgeFade * card.keepOut;
    const reveal = smoothstep(
      card.u * opts.introDuration * 0.55,
      card.u * opts.introDuration * 0.55 + 0.7,
      elapsed,
    );
    return clamp(edgeFade * reveal * card.keepOut, 0, 1);
  }

  /** ArtCraft keep-out: cards fade across a band past the copy pocket edge. */
  function keepOutFactor(card: SpiralCard) {
    if (keepW < 1 || keepH < 1) return 1;
    const half = card.size / 2;
    const dx = Math.abs(card.fieldX - keepCX) - keepW - opts.keepPad - half;
    const dy = Math.abs(card.fieldY - keepCY) - keepH - opts.keepPad - half;
    const outside =
      Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) +
      Math.min(Math.max(dx, dy), 0);
    const band = mobile ? opts.keepBandMobile : opts.keepBand;
    return smoothstep(0, Math.max(1, band), outside);
  }

  function cardBlurPx(card: SpiralCard) {
    const amount =
      opts.blurMax * card.size * (1 - smoothstep(0, opts.blurEnd, card.u));
    return amount < 0.35 ? 0 : amount;
  }

  /** Single O(n²) Chebyshev pass — fills nearestGaps for all visible cards. */
  function computeNearestGaps() {
    nearestGaps.fill(Infinity);
    for (let i = 0; i < cards.length; i += 1) {
      const a = cards[i]!;
      if (!a.visible || !a.renderReady) continue;
      for (let j = i + 1; j < cards.length; j += 1) {
        const b = cards[j]!;
        if (!b.visible || !b.renderReady) continue;
        const gap = Math.max(
          Math.abs(b.fieldX - a.fieldX),
          Math.abs(b.fieldY - a.fieldY),
        );
        if (gap < nearestGaps[i]!) nearestGaps[i] = gap;
        if (gap < nearestGaps[j]!) nearestGaps[j] = gap;
      }
    }
  }

  function cardTargetSize(card: SpiralCard, gap: number) {
    const ramp =
      opts.innerCap + (1 - opts.innerCap) * smoothstep(0, 0.55, card.u);
    const dens = opts.density * (mobile ? opts.mobileDensityX : 1);
    const fromGap = Number.isFinite(gap) ? dens * gap : cardHCap * ramp;
    return Math.min(cardHCap * ramp, fromGap);
  }

  function applyPointerTug(card: SpiralCard, x: number, y: number) {
    if (
      !pointer ||
      opts.tugPx <= 0 ||
      fieldK < 0.001 ||
      card.hoverAmt > 0.85
    ) {
      return { x, y };
    }
    const dx = pointer.x - x;
    const dy = pointer.y - y;
    const dist2 = dx * dx + dy * dy;
    const falloff = Math.exp(-dist2 / (opts.fieldPx * opts.fieldPx));
    const pull = opts.tugPx * falloff * fieldK * (1 - card.hoverAmt);
    const len = Math.hypot(dx, dy) || 1;
    return { x: x + (dx / len) * pull, y: y + (dy / len) * pull };
  }

  function cardShadow(card: SpiralCard) {
    const [r, g, b] = card.glowRgb;
    const lift = 0.22 + card.hoverAmt * 0.28;
    const soft = 18 + card.size * 0.12;
    return `0 ${(6 + card.hoverAmt * 4).toFixed(1)}px ${soft.toFixed(1)}px rgba(${r},${g},${b},${lift.toFixed(2)}), 0 10px 28px rgba(16,16,20,0.14)`;
  }

  function update(now: number, dt: number) {
    const elapsed = Math.max(0, (now - startedAt) / 1000);
    const burstT = clamp(elapsed / opts.burstDur, 0, 1);
    const burstEase = smoothstep(0, 1, burstT);
    const burst = 1 + (opts.burstX - 1) * (1 - burstEase);
    const introT = clamp(elapsed / opts.introDuration, 0, 1);
    const introReveal = smoothstep(0, 1, introT);
    const roll = -opts.rollChunk * (1 - introReveal);

    const pointerInKeep =
      !!pointer &&
      keepW > 1 &&
      Math.abs(pointer.x - keepCX) < keepW + opts.keepPad &&
      Math.abs(pointer.y - keepCY) < keepH + opts.keepPad;

    const canHover = (card: SpiralCard) =>
      card.visible &&
      card.renderReady &&
      card.u >= opts.hoverMinU &&
      card.keepOut > 0.55;

    let hoverTarget: SpiralCard | null =
      cards.find((card) => card.hovered) ?? null;
    if (hoverTarget) {
      const d = Math.hypot(
        hoverTarget.pinX - (pointer?.x ?? 0),
        hoverTarget.pinY - (pointer?.y ?? 0),
      );
      if (!pointer || d > 110 || pointerInKeep || !canHover(hoverTarget)) {
        hoverTarget = null;
      }
    }
    if (
      !hoverTarget &&
      pointer &&
      !pointerInKeep &&
      !scrolling &&
      !reduceMotion.matches &&
      finePointer.matches
    ) {
      let best = 72;
      for (const card of cards) {
        if (!canHover(card)) continue;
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

    const wantHold = hoverTarget !== null ? 1 : 0;
    holdTarget +=
      (wantHold - holdTarget) * (1 - Math.exp(-dt / opts.holdTau));
    holdRest += (wantHold - holdRest) * (1 - Math.exp(-dt / opts.restTau));
    fieldK += ((wantHold ? 0 : 1) - fieldK) * (1 - Math.exp(-dt / 0.12));
    const frozen = holdRest * opts.holdStrength;

    // Idle clock always advances; cards freeze via holdLag (ArtCraft eo[]).
    // Spin freezes with holdRest. Scroll scrub is absolute on scrollY.
    idleP += dt * (opts.journeysPerMin / 60) * burst;
    spin +=
      ((dt * opts.spinDegPerMin * Math.PI) / 180 / 60) * (1 - frozen);
    const phase = idleP + window.scrollY * (opts.scrub / 1000);
    const phaseDelta = phase - lastPhase;
    lastPhase = phase;

    // Pass 1: journey + field positions.
    for (const card of cards) {
      if (!card.visible) continue;

      const hoverNow = card === hoverTarget;
      card.hoverAmt +=
        ((hoverNow ? 1 : 0) - card.hoverAmt) *
        (1 - Math.exp(-dt / opts.holdTau));

      if (hoverNow && !card.hovered) {
        card.hovered = true;
        card.pinned = true;
        card.pinX = card.renderX;
        card.pinY = card.renderY;
        card.el.style.zIndex = "400";
      } else if (!hoverNow && card.hovered) {
        card.hovered = false;
        card.el.style.zIndex = "";
      }

      const holdBrake =
        (hoverNow ? Math.max(holdTarget, holdRest) : holdRest) *
        opts.holdStrength;
      card.holdLag -= phaseDelta * holdBrake;
      const raw =
        (card.slot + 0.5 + card.arm * opts.armJitter) / perArm +
        phase +
        card.holdLag +
        roll;
      card.u = clamp(fract(raw), 0, 0.9999);

      const field = cardFieldXY(card, now);
      card.fieldX = field.x;
      card.fieldY = field.y;
      card.renderReady = true;
      card.keepOut = keepOutFactor(card);
    }

    computeNearestGaps();

    // Pass 2: density sizing + render.
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i]!;
      if (!card.visible) continue;

      const hoverNow = card === hoverTarget;
      const targetHoverScale = hoverNow ? 1.18 : 1;
      card.scale += (targetHoverScale - card.scale) * 0.14;

      const targetSize = cardTargetSize(card, nearestGaps[i]!);
      if (card.size < 1) card.size = targetSize;
      else if (hoverNow && card.hoverAmt > 0.3) {
        card.size += (targetSize - card.size) * (1 - Math.exp(-6 * dt));
      } else {
        card.size =
          targetSize < card.size
            ? targetSize
            : card.size + (targetSize - card.size) * (1 - Math.exp(-3 * dt));
      }

      let x = card.fieldX;
      let y = card.fieldY;
      const tugged = applyPointerTug(card, x, y);
      x = tugged.x;
      y = tugged.y;

      if (hoverNow && frozen > 0.5) {
        card.renderX = card.pinX;
        card.renderY = card.pinY;
      } else if (card.pinned && !hoverNow) {
        card.renderX += (x - card.renderX) * 0.18;
        card.renderY += (y - card.renderY) * 0.18;
        if (Math.hypot(x - card.renderX, y - card.renderY) < 0.5) {
          card.renderX = x;
          card.renderY = y;
          card.pinned = false;
        }
      } else {
        card.renderX = x;
        card.renderY = y;
      }

      // Layout box stays near baseSize; density/hover size is transform scale.
      if (card.baseSize < 1) card.baseSize = Math.max(58, cardHCap * 0.55);
      const sizeScale = card.size / card.baseSize;
      const drawScale = card.scale * sizeScale;
      const half = card.baseSize / 2;
      const tx = card.renderX - half;
      const ty = card.renderY - half;

      if (
        !(
          Math.abs(tx - card.lastTx) < 0.35 &&
          Math.abs(ty - card.lastTy) < 0.35 &&
          Math.abs(drawScale - card.lastScale) < 0.002
        )
      ) {
        card.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${drawScale.toFixed(3)})`;
        card.lastTx = tx;
        card.lastTy = ty;
        card.lastScale = drawScale;
      }

      if (Math.abs(card.baseSize - card.lastSize) > 2) {
        card.el.style.width = `${card.baseSize.toFixed(1)}px`;
        card.el.style.height = `${card.baseSize.toFixed(1)}px`;
        card.lastSize = card.baseSize;
      }

      const opacityValue = cardOpacity(card, elapsed).toFixed(3);
      if (card.lastOpacity !== opacityValue) {
        card.el.style.opacity = opacityValue;
        card.lastOpacity = opacityValue;
      }

      // Quantize blur to cut filter thrash.
      const blurRaw = card.hovered ? 0 : cardBlurPx(card);
      const blur = blurRaw < 0.5 ? 0 : Math.round(blurRaw * 2) / 2;
      const blurValue = blur > 0 ? `blur(${blur.toFixed(1)}px)` : "";
      if (card.lastBlur !== blurValue) {
        card.el.style.filter = blurValue;
        card.lastBlur = blurValue;
      }

      if (
        card.lastShadow === "" ||
        Math.abs(card.hoverAmt - card.lastHoverAmt) > 0.05 ||
        Math.abs(card.size - card.lastShadowSize) > 4
      ) {
        const shadowValue = cardShadow(card);
        card.el.style.boxShadow = shadowValue;
        card.lastShadow = shadowValue;
        card.lastHoverAmt = card.hoverAmt;
        card.lastShadowSize = card.size;
      }
    }

    // Full-rate underlay: spin + soft comets must paint every frame or the
    // tracks stutter (throttled redraw with advancing spin looks like jitter).
    const underlayInterval = mobile ? 20 : 0;
    if (frozen < 0.85 && now - lastUnderlay >= underlayInterval) {
      lastUnderlay = now;
      drawUnderlay(now);
    }
  }

  function renderStatic() {
    const now = performance.now();
    const phase = idleP + window.scrollY * (opts.scrub / 1000);
    for (const card of cards) {
      if (!card.visible) continue;
      const raw =
        (card.slot + 0.5 + card.arm * opts.armJitter) / perArm + phase;
      card.u = clamp(fract(raw), 0, 0.9999);
      const position = cardFieldXY(card, now);
      card.fieldX = position.x;
      card.fieldY = position.y;
      card.renderReady = true;
      card.keepOut = keepOutFactor(card);
    }
    computeNearestGaps();
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i]!;
      if (!card.visible) continue;
      const opacity = cardOpacity(card, 10);
      card.size = cardTargetSize(card, nearestGaps[i]!);
      if (card.baseSize < 1) card.baseSize = Math.max(58, cardHCap * 0.55);
      const sizeScale = card.size / card.baseSize;
      const half = card.baseSize / 2;
      card.el.style.width = `${card.baseSize.toFixed(1)}px`;
      card.el.style.height = `${card.baseSize.toFixed(1)}px`;
      card.el.style.transform = `translate3d(${(card.fieldX - half).toFixed(1)}px, ${(card.fieldY - half).toFixed(1)}px, 0) scale(${sizeScale.toFixed(3)})`;
      card.el.style.opacity = String(opacity);
      card.el.style.filter = "";
      card.el.style.boxShadow = cardShadow(card);
      card.lastBlur = "";
      card.lastShadow = card.el.style.boxShadow;
      card.lastSize = card.baseSize;
      card.lastShadowSize = card.size;
      card.lastOpacity = String(opacity);
    }
    drawUnderlay(now);
  }

  function frame(now: number) {
    if (!running || destroyed) return;
    const raw = (now - lastTime) / 1000 || 0;
    const dt = clamp(raw, 0, 0.05);
    lastTime = now;
    update(now, dt);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || destroyed || reduceMotion.matches) return;
    if (!visible || document.hidden) return;
    running = true;
    // Reset clocks so the first frame after a long pause does not jump.
    lastTime = performance.now();
    lastUnderlay = 0;
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    pointer = null;
    scrolling = false;
    window.clearTimeout(scrollTimer);
  }

  function resume() {
    if (!visible || document.hidden || destroyed || reduceMotion.matches) {
      return;
    }
    const rect = root.getBoundingClientRect();
    rootLeft = rect.left;
    rootTop = rect.top;
    start();
  }

  /** Hero counts as on-screen only with a usable visible slice (not 1px). */
  function setViewportVisible(next: boolean) {
    if (visible === next) {
      if (next && !running && !document.hidden) resume();
      return;
    }
    visible = next;
    if (visible && !document.hidden) resume();
    else pause();
  }

  function replay() {
    startedAt = performance.now();
    spin = 0;
    idleP = 0;
    lastPhase = window.scrollY * (opts.scrub / 1000);
    holdTarget = 0;
    holdRest = 0;
    fieldK = 1;
    const limit = mobile ? opts.mobileCardLimit : cards.length;
    distributeCards(limit);
    if (reduceMotion.matches) renderStatic();
    else resume();
  }

  const onPointerMove = (event: PointerEvent) => {
    pointer = { x: event.clientX - rootLeft, y: event.clientY - rootTop };
  };
  const onPointerLeave = () => {
    pointer = null;
  };
  const onScroll = () => {
    // While frozen offscreen, skip scroll work entirely.
    if (!visible || !running) return;
    const rect = root.getBoundingClientRect();
    rootLeft = rect.left;
    rootTop = rect.top;
    pointer = null;
    scrolling = true;
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      scrolling = false;
    }, 120);
  };

  if (!reduceMotion.matches && finePointer.matches) {
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave, { passive: true });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  const intersection =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            // Require a real visible band so a 1px sliver does not keep the loop hot.
            const tallEnough = entry.intersectionRect.height >= 48;
            const wideEnough = entry.intersectionRect.width >= 48;
            setViewportVisible(
              entry.isIntersecting && tallEnough && wideEnough,
            );
          },
          {
            // ±40px slack: resume just before entry, freeze just after exit.
            rootMargin: "40px 0px 40px 0px",
            threshold: [0, 0.02, 0.08, 0.2, 0.5, 1],
          },
        )
      : null;
  intersection?.observe(root);

  const onVisibility = () => {
    if (document.hidden) pause();
    else if (visible) resume();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const resizeObserver =
    "ResizeObserver" in window
      ? new ResizeObserver(() => {
          // Always refresh metrics; canvas paint only matters when on-screen.
          layout();
        })
      : null;
  resizeObserver?.observe(root);

  const themeObserver = new MutationObserver(() => {
    refreshTheme();
    if (visible) drawUnderlay(performance.now());
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  startedAt = performance.now();
  layout();

  // Seed visibility from current geometry before the first IO callback.
  {
    const rect = root.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const overlap = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
    setViewportVisible(overlap >= 48 && rect.width >= 48);
  }

  if (reduceMotion.matches) {
    renderStatic();
  } else if (visible && !document.hidden) {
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
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(scrollTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
