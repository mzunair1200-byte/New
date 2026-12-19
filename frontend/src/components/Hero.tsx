/**
 * The landing hero: the 3D portal scene, pinned while you scroll, with the
 * headline, a frosted-glass stats card and a glass strip of the four process
 * steps floating over it.
 *
 * Scrolling walks the camera toward the portal and through it; the text
 * fades out as you go, and the bottom of the section fades into the page.
 * Without WebGL (or with reduced motion) a still render of the same scene is
 * shown instead, with the same text.
 */
import { Component, Fragment, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { CONTENT, isPlaceholder } from '../lib/content';
import { useInView } from '../lib/hooks';
import { Link } from '../lib/router';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';
import { asset, detectQuality, type Quality } from '../three/quality';
import { Arrow, Spark } from './Icons';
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

const HEADLINE = 'Websites and stories people';
const ACCENT = 'stop for.';

function Still() {
  return <img className="hero-still" src={asset('renders/portal.webp')} alt="" width={1600} height={1000} />;
}

function StatsCard() {
  return (
    <aside className="glass hero-stats" aria-label="At a glance">
      {CONTENT.stats.map((s) => (
        <div className="stat" key={s.label}>
          {isPlaceholder(s.value) ? (
            <strong className="ph" title="Placeholder: add the real number in content/company.json">00</strong>
          ) : (
            <strong>{s.value}</strong>
          )}
          <span>{s.label}</span>
        </div>
      ))}
    </aside>
  );
}

function ProcessStrip() {
  return (
    <ol className="glass hero-steps" aria-label="How we work">
      {CONTENT.process.map((p, i) => (
        <li key={p.title} style={{ ['--i' as string]: i }}>
          <span className="hero-step-dot" aria-hidden="true" />
          <strong>{p.title}</strong>
          <small>{p.text.split(',')[0].split('.')[0]}</small>
        </li>
      ))}
    </ol>
  );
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
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      progress.current = p;
      el.style.setProperty('--p', p.toFixed(4));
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
  }, []);

  const words = [...HEADLINE.split(' ').map((t) => ({ t, a: false })), ...ACCENT.split(' ').map((t) => ({ t, a: true }))];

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
            <span className="glass chip-glass">
              <Spark size={14} /> {CONTENT.company.tagline}
            </span>
            <h1 aria-label={`${HEADLINE} ${ACCENT}`}>
              {words.map((w, i) => (
                <Fragment key={i}>
                <span className={`w${w.a ? ' accent' : ''}`} aria-hidden="true" style={{ ['--i' as string]: i }}>
                  <span>{w.t}</span>
                </span>{' '}
                </Fragment>
              ))}
            </h1>
            <p className="lead">
              We build websites, apps and AI tools, and we shoot the photos and films that fill them. One team, from
              first call to launch.
            </p>
            <div className="btn-row">
              <Link to="/contact" className="btn btn--grad">
                <span className="cta-long">{CONTENT.cta.label}</span>
                <span className="cta-short" aria-hidden="true">{CONTENT.cta.short}</span> <Arrow />
              </Link>
              <SectionLink id="work" className="text-link">
                See our work
              </SectionLink>
            </div>
            {/* Say why to act now in words, next to the button. */}
            <p className="cta-note">Free and no obligation. {CONTENT.company.responseTime}</p>
          </div>
          <StatsCard />
          <ProcessStrip />
        </div>
        <div className="hero-fade" aria-hidden="true" />
        {/* The hero is pinned for a couple of screens; this lets visitors (and keyboard users) jump past it. */}
        <SectionLink id="about" className="story-skip">
          Skip intro <span aria-hidden="true">↓</span>
        </SectionLink>
      </div>
    </section>
  );
}
