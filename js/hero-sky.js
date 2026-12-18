/**
 * WeatherWise – Hero Sky Subtle Mouse Parallax
 * Runs only on desktop fine-pointer devices when reduced-motion is not active.
 * Uses rAF-throttled CSS variables (--px, --py) without any background animation loop.
 */

(function () {
  "use strict";

  function initHeroParallax() {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const matchMedia = typeof window.matchMedia === "function" ? window.matchMedia.bind(window) : null;
    if (!matchMedia) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reducedMotion || !finePointer) return;

    const root = document.documentElement;
    let targetX = 0;
    let targetY = 0;
    let rafId = 0;

    function commitParallax() {
      rafId = 0;
      root.style.setProperty("--px", targetX.toFixed(3));
      root.style.setProperty("--py", targetY.toFixed(3));
    }

    window.addEventListener(
      "mousemove",
      (event) => {
        const vw = window.innerWidth || 1;
        const vh = window.innerHeight || 1;
        if (vw < 768) return;

        targetX = Math.max(-1, Math.min(1, (event.clientX / vw - 0.5) * 2));
        targetY = Math.max(-1, Math.min(1, (event.clientY / vh - 0.5) * 2));

        if (!rafId && typeof window.requestAnimationFrame === "function") {
          rafId = window.requestAnimationFrame(commitParallax);
        }
      },
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      targetX = 0;
      targetY = 0;
      if (!rafId && typeof window.requestAnimationFrame === "function") {
        rafId = window.requestAnimationFrame(commitParallax);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHeroParallax);
  } else {
    initHeroParallax();
  }
})();
