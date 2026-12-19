/**
 * Smooth scrolling (Lenis) and a helper to jump to the top on navigation.
 *
 * Lenis smooths wheel scrolling so the scroll-driven 3D feels fluid. It is
 * skipped when the visitor prefers reduced motion. Elements that scroll on
 * their own (chat log, mobile menu) carry `data-lenis-prevent`.
 */
import Lenis from 'lenis';
import { prefersReducedMotion } from './webgl';

let lenis: Lenis | null = null;

export function startSmoothScroll(): () => void {
  if (lenis || prefersReducedMotion() || /jsdom/i.test(navigator.userAgent)) return () => {};
  try {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9 });
  } catch {
    lenis = null;
    return () => {};
  }
  let id = 0;
  const raf = (time: number) => {
    lenis?.raf(time);
    id = requestAnimationFrame(raf);
  }
  id = requestAnimationFrame(raf);
  return () => {
    cancelAnimationFrame(id);
    lenis?.destroy();
    lenis = null;
  }
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

/** Smoothly scroll to a section by id. Room for the sticky header comes from scroll-margin-top in CSS. */
export function scrollToId(id: string, immediate = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) {
    // Scroll to a number, so the header gap is the same as with native scrolling.
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const top = el.getBoundingClientRect().top + window.scrollY - margin;
    lenis.scrollTo(top, { immediate, duration: 1.2, force: true });
  }
  else el.scrollIntoView({ behavior: immediate ? ('instant' as ScrollBehavior) : 'smooth', block: 'start' });
}
