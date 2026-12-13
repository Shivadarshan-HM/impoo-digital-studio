import type Lenis from "lenis";

let activeLenis: Lenis | null = null;

export function setLenisInstance(instance: Lenis | null): void {
  activeLenis = instance;
}

/**
 * Scroll smoothly through Lenis when active so programmatic jumps stay
 * synchronized with wheel inertia and GSAP ScrollTrigger pins.
 */
export function scrollToTarget(
  target: string | number | HTMLElement,
  options?: { offset?: number; duration?: number }
): void {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const offset = options?.offset ?? 0;

  if (activeLenis && !prefersReducedMotion) {
    activeLenis.scrollTo(target, {
      offset,
      duration: options?.duration ?? 0.95,
    });
    return;
  }

  let top = 0;
  if (typeof target === "number") {
    top = target + offset;
  } else {
    const el =
      typeof target === "string"
        ? target === "#hero" || target === "#"
          ? null
          : document.getElementById(target.replace(/^#/, ""))
        : target;

    if (el) {
      top = el.getBoundingClientRect().top + window.scrollY + offset;
    }
  }

  window.scrollTo({
    top,
    behavior: prefersReducedMotion ? "auto" : "smooth",
  });
}
