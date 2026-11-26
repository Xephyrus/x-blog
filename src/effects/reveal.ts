/**
 * Lightweight scroll reveal. Adds `.is-inview` once.
 * No framework, no dependencies.
 */
export function initReveal(root: ParentNode = document): void {
  const targets = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];

  root.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
    [...group.querySelectorAll<HTMLElement>("[data-reveal]")].forEach(
      (el, index) => el.style.setProperty("--reveal-index", String(index)),
    );
  });

  if (
    !("IntersectionObserver" in window) ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    targets.forEach((el) => el.classList.add("is-inview"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-inview");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );

  targets.forEach((el) => observer.observe(el));
}
