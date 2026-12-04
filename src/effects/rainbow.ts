/**
 * Rainbow ring — a dependency-free adaptation of the CodePen "Rainbow ring SVG"
 * by Fabio Ottaviani (@supah): https://codepen.io/supah/pen/gRRxOz
 *
 * 200 chords share one centre and a fixed angular offset, so their envelope
 * becomes a rainbow annulus. Every 2.5s the ring advances by a quarter turn;
 * each line eases into place with a small stagger. The original used GSAP
 * TweenMax + 200 SVG nodes; this version draws the same geometry on one canvas
 * and uses a single rAF while the one-second transition is running.
 */

export interface RainbowOptions {
  /** Number of chords; the reference uses 200. */
  lines?: number;
  /** Pause between transitions, in milliseconds. */
  cycleMs?: number;
  /** Length of one transition, in milliseconds. */
  durationMs?: number;
}

export interface RainbowController {
  replay(): void;
  pause(): void;
  resume(): void;
  destroy(): void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** GSAP Power4.easeInOut, the reference pen's easing. */
const easeInOutQuart = (value: number) =>
  value < 0.5
    ? 8 * value * value * value * value
    : 1 - Math.pow(-2 * value + 2, 4) / 2;

const SEPARATION = 300; // radians, exactly as in the original pen
const TURN_STEPS = 50;

export function mountRainbow(
  root: HTMLElement,
  options: RainbowOptions = {},
): RainbowController {
  const canvas = root.querySelector<HTMLCanvasElement>(
    "[data-rainbow-canvas]",
  );
  const context = canvas?.getContext("2d");
  const replayButton = root.querySelector<HTMLButtonElement>(
    "[data-rainbow-replay]",
  );

  if (!canvas || !context) {
    return {
      replay() {},
      pause() {},
      resume() {},
      destroy() {},
    };
  }

  const canvasEl = canvas;
  const ctx = context;

  const lines = Math.max(12, Math.round(options.lines ?? 200));
  const cycleMs = Math.max(800, options.cycleMs ?? 2500);
  const durationMs = Math.max(200, options.durationMs ?? 1000);
  const step = (Math.PI * 2) / lines;
  const turn = step * TURN_STEPS;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let width = 1;
  let height = 1;
  let dpr = 1;
  let centerX = 0;
  let centerY = 0;
  let radius = 100;
  let phase = 0;
  let cycleStart = 0;
  let animating = false;
  let frame = 0;
  let timer = 0;
  let visible = true;
  let destroyed = false;
  let dark =
    document.documentElement.dataset.theme === "dark" ||
    (!document.documentElement.dataset.theme &&
      matchMedia("(prefers-color-scheme: dark)").matches);

  const totalTransition = durationMs / 1000 + (lines - 1) * 0.004;

  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    canvasEl.style.width = "100%";
    canvasEl.style.height = "100%";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    centerX = width / 2;
    centerY = height / 2;
    radius = Math.min(width, height) * 0.34;
    draw(performance.now());
  }

  function draw(now: number) {
    ctx.clearRect(0, 0, width, height);
    if (width < 2 || height < 2) return;

    const elapsed = animating
      ? clamp((now - cycleStart) / 1000, 0, totalTransition)
      : 0;
    const alpha = dark ? 0.4 : 0.3;
    const lightness = dark ? "62%" : "50%";
    const lineWidth = clamp(Math.min(width, height) * 0.0017, 0.8, 1.5);

    ctx.lineWidth = lineWidth;
    ctx.lineCap = "butt";

    for (let index = 0; index < lines; index += 1) {
      const startDelay = index * 0.002;
      const endDelay = index * 0.004;
      const startProgress = easeInOutQuart(
        clamp((elapsed - startDelay) / (durationMs / 1000), 0, 1),
      );
      const endProgress = easeInOutQuart(
        clamp((elapsed - endDelay) / (durationMs / 1000), 0, 1),
      );

      const base = index * step + phase;
      const startAngle = base + turn * startProgress;
      const endAngle = base + SEPARATION + turn * endProgress;
      const hue = Math.round((359 / lines) * index);

      ctx.strokeStyle = `hsla(${hue}, 60%, ${lightness}, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(
        centerX + Math.sin(startAngle) * radius,
        centerY + Math.cos(startAngle) * radius,
      );
      ctx.lineTo(
        centerX + Math.sin(endAngle) * radius,
        centerY + Math.cos(endAngle) * radius,
      );
      ctx.stroke();
    }
  }

  function tick(now: number) {
    if (destroyed || !animating) return;
    if ((now - cycleStart) / 1000 >= totalTransition) {
      phase += turn;
      animating = false;
      draw(now);
      return;
    }
    draw(now);
    frame = requestAnimationFrame(tick);
  }

  function startCycle() {
    if (
      destroyed ||
      !visible ||
      document.hidden ||
      reduceMotion.matches ||
      animating
    ) {
      return;
    }
    animating = true;
    cycleStart = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function startTimer() {
    window.clearInterval(timer);
    if (destroyed || !visible || reduceMotion.matches) return;
    startCycle();
    timer = window.setInterval(startCycle, cycleMs);
  }

  function pause() {
    window.clearInterval(timer);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    animating = false;
    draw(performance.now());
  }

  function resume() {
    if (destroyed || !visible || document.hidden || reduceMotion.matches) return;
    startTimer();
  }

  const onReplay = () => {
    if (animating) return;
    startCycle();
  };
  replayButton?.addEventListener("click", onReplay);

  const onResize = () => resize();
  const resizeObserver =
    "ResizeObserver" in window ? new ResizeObserver(onResize) : null;
  resizeObserver?.observe(root);

  const intersection =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            if (visible) startTimer();
            else pause();
          },
          { threshold: 0 },
        )
      : null;
  intersection?.observe(root);

  const onVisibility = () => {
    if (document.hidden) pause();
    else resume();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const themeObserver = new MutationObserver(() => {
    dark =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme &&
        matchMedia("(prefers-color-scheme: dark)").matches);
    draw(performance.now());
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  resize();
  if (reduceMotion.matches) {
    draw(performance.now());
  } else {
    startTimer();
  }

  return {
    replay: startCycle,
    pause,
    resume,
    destroy() {
      destroyed = true;
      pause();
      resizeObserver?.disconnect();
      intersection?.disconnect();
      themeObserver.disconnect();
      replayButton?.removeEventListener("click", onReplay);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
    },
  };
}

