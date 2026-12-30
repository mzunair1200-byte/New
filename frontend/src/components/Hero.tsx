/**
 * Cinematic landing: a concise introduction over the existing pinned portal.
 * The still is always present; WebGL is an enhancement.
 */
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { CONTENT } from '../lib/content';
import { useInView } from '../lib/hooks';
import { Link } from '../lib/router';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';
import { asset, detectQuality, type Quality } from '../three/quality';
import { Arrow } from './Icons';
import { SectionLink } from './SectionLink';

const PortalScene = lazy(() => import('../three/PortalScene'));

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Still() {
  return <img className="hero-still" src={asset('renders/portal.webp')} alt="" width={1600} height={1000} fetchPriority="high" />;
}

export function Hero() {
  const [mode, setMode] = useState<'pending' | '3d' | 'static'>('pending');
  const [quality, setQuality] = useState<Quality>('low');
  const [ready, setReady] = useState(false);
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [stickyRef, inView] = useInView<HTMLDivElement>('0px');

  useEffect(() => {
    setQuality(detectQuality());
    setMode(hasWebGL() && !prefersReducedMotion() ? '3d' : 'static');
  }, []);

  // Track scroll through the pinned section; CSS reads --p to fade the copy.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const p = mode === 'static' ? 0 : Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      progress.current = p;
      el.style.setProperty('--p', p.toFixed(4));
      el.dataset.copyHidden = String(p >= 0.32);
      document.documentElement.dataset.header = rect.bottom > 80 ? 'dark' : 'light';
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
      document.documentElement.dataset.header = 'light';
    };
  }, [mode]);

  return (
    <section ref={section} id="home" className={`hero${mode === 'static' ? ' hero--static' : ''}`} aria-label="Introduction">
      <div ref={stickyRef} className="hero-sticky">
        <div className="hero-canvas">
          {/* The still stays underneath; the live scene fades in over it once it has drawn (no flash). */}
          <Still />
          {mode === '3d' && (
            <div className={`scene-layer${ready ? ' is-ready' : ''}`}>
              <SceneBoundary fallback={null}>
                <Suspense fallback={null}>
                  <PortalScene progress={progress} paused={!inView} quality={quality} onReady={() => setReady(true)} />
                </Suspense>
              </SceneBoundary>
            </div>
          )}
        </div>
        <div className="hero-shade" aria-hidden="true" />
        <div className="container hero-ui">
          <div className="hero-copy">
            <p className="hero-eyebrow">{CONTENT.hero.eyebrow}</p>
            <h1>
              <span>{CONTENT.hero.headline[0]}</span>{' '}
              <span>{CONTENT.hero.headline[1]}</span>
            </h1>
            <p className="lead">{CONTENT.hero.description}</p>
            <div className="btn-row">
              <Link to="/contact" className="btn btn--grad">
                <span className="cta-long">{CONTENT.cta.label}</span>
                <span className="cta-short" aria-hidden="true">{CONTENT.cta.short}</span>
                <Arrow />
              </Link>
              <SectionLink id="work" className="text-link">
                {CONTENT.hero.workLabel} <Arrow size={16} />
              </SectionLink>
            </div>
          </div>
        </div>
        <div className="hero-fade" aria-hidden="true" />
        {/* The hero is pinned for a couple of screens; this lets visitors (and keyboard users) jump past it. */}
        {mode !== 'static' && (
          <div className="container hero-bottom">
            <SectionLink id="about" className="story-skip">
              Skip intro <span aria-hidden="true">↓</span>
            </SectionLink>
          </div>
        )}
      </div>
    </section>
  );
}
