import { useEffect, useRef, useState } from 'react';
import { scrollToId } from './scroll';

/** Adds `is-visible` to elements with the `reveal` class as they scroll into view. */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** True while the element is on screen. Used to pause 3D rendering off screen. */
export function useInView<T extends Element>(rootMargin = '120px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

/** Sets the document title for the current page. */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/**
 * Lights up the words of a paragraph one by one as it scrolls through the
 * screen. Each word is a <span>; we add `is-lit` to the first N of them,
 * where N follows how far the paragraph has travelled. Direct DOM updates,
 * so scrolling never re-renders React.
 */
export function useScrollWords<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = Array.from(el.children) as HTMLElement[];
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      words.forEach((w) => w.classList.add('is-lit'));
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top enters the lower part of the screen, 1 when the bottom passes the middle.
      const p = Math.min(1, Math.max(0, (vh * 0.88 - r.top) / (r.height + vh * 0.38)));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

/**
 * Keeps the header in its light-on-dark style while a dark hero is under it,
 * and switches back once the hero has scrolled away.
 */
export function useDarkHeader<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => {
      root.dataset.header = el.getBoundingClientRect().bottom > 80 ? 'dark' : 'light';
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      root.dataset.header = 'light';
    };
  }, []);
  return ref;
}

/**
 * On mount, scroll to the section named in the address bar (/#work), so
 * shared links and the header's section links from other pages land there.
 */
export function useScrollToHash() {
  useEffect(() => {
    // A plain #link typed or clicked while already home: jump there too.
    const onHash = () => {
      const target = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      if (target && document.getElementById(target)) scrollToId(target, true);
    };
    window.addEventListener('hashchange', onHash);
    const id = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    if (!id || !document.getElementById(id)) return () => window.removeEventListener('hashchange', onHash);
    // Scroll now, then again as lazy images and the 3D story settle the layout,
    // unless the visitor has started scrolling on their own.
    let userScrolled = false;
    const stop = () => (userScrolled = true);
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    const go = () => !userScrolled && scrollToId(id, true);
    const raf = requestAnimationFrame(go);
    const timers = [250, 700, 1500].map((ms) => window.setTimeout(go, ms));
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  }, []);
}

/**
 * Which of the given sections the visitor is reading now: the last one whose
 * top has passed just under the header. Returns '' above the first one.
 */
export function useActiveSection(ids: string[], enabled: boolean): string {
  const [active, setActive] = useState('');
  const key = ids.join(',');
  useEffect(() => {
    if (!enabled) {
      setActive('');
      return;
    }
    const list = key.split(',');
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.45;
      let current = '';
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [key, enabled]);
  return active;
}
