/**
 * The landing page's scroll story: a full-screen 3D studio that stays pinned
 * while the visitor scrolls through four chapters (intro, Tech, Media,
 * together). Text panels fade in and out over the scene.
 *
 * Without WebGL, or with reduced motion, it renders a static version of the
 * same chapters, so nobody misses the content.
 */
import { Component, Fragment, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { CONTENT, DIVISIONS, getDivision, type DivisionId } from '../lib/content';
import { useInView } from '../lib/hooks';
import { Link } from '../lib/router';
import { SectionLink } from './SectionLink';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';
import { detectQuality, type Quality } from '../three/quality';
import { StageFallbackArt } from './Art';
import { Arrow } from './Icons';

const StoryScene = lazy(() => import('../three/StoryScene'));

/** When each chapter is visible, as scroll progress: [fade in start, end, fade out start, end]. */
const WINDOWS: [number, number, number, number][] = [
  [-1, -1, 0.09, 0.15],
  [0.22, 0.27, 0.44, 0.49],
  [0.53, 0.58, 0.72, 0.77],
  [0.84, 0.89, 2, 2],
];

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const HEADLINE = 'Websites, apps and content people';
const HEADLINE_ACCENT = 'stop for.';

function HeroCopy() {
  // Split into words so each one can rise in on its own (see .chapter--hero h1 .w).
  const words = [
    ...HEADLINE.split(' ').map((text) => ({ text, accent: false })),
    ...HEADLINE_ACCENT.split(' ').map((text) => ({ text, accent: true })),
  ];
  return (
    <>
      <span className="kicker">{CONTENT.company.tagline}</span>
      <h1 aria-label={`${HEADLINE} ${HEADLINE_ACCENT}`}>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className={`w${w.accent ? ' serif' : ''}`} aria-hidden="true" style={{ ['--i' as string]: i }}>
              <span>{w.text}</span>
            </span>{' '}
          </Fragment>
        ))}
      </h1>
      <div className="hero-side">
        <p className="lead">
          We build the product and shoot the story, so your brand looks as good as it works. One team, from first call
          to launch.
        </p>
        <div className="btn-row">
          <Link to="/contact" className="btn btn--light">
            {CONTENT.cta.label} <Arrow />
          </Link>
          <SectionLink id="work" className="btn btn--ghost">
            See our work
          </SectionLink>
        </div>
      </div>
    </>
  );
}

function DivisionCopy({ id }: { id: DivisionId }) {
  const d = getDivision(id);
  return (
    <>
      <span className="kicker" data-division={id}>
        {d.name}
      </span>
      <h2>{d.headline}</h2>
      <p className="lead">{d.intro.split('. ')[0]}.</p>
      <div className="chips">
        {d.services.map((s) => (
          <span className="chip" key={s.title}>
            {s.title}
          </span>
        ))}
      </div>
      <Link to={`/${id}`} className="text-link">
        Explore {d.name} <Arrow size={16} />
      </Link>
    </>
  );
}

function OutroCopy() {
  return (
    <>
      <h2>
        Better <span className="serif">together.</span>
      </h2>
      <p className="lead">Your site and your content, made by one team, so they look and feel like one brand.</p>
      <div className="btn-row" style={{ justifyContent: 'center' }}>
        <Link to="/contact" className="btn btn--light">
          {CONTENT.cta.label} <Arrow />
        </Link>
      </div>
    </>
  );
}

/** Static version for devices without WebGL or with reduced motion. */
function StoryStatic() {
  return (
    <section className="story-static on-dark">
      <div className="container story-static-hero">
        <div className="chapter-static">
          <HeroCopy />
        </div>
        <div className="story-static-art">
          <StageFallbackArt />
        </div>
      </div>
      <div className="container story-static-grid">
        {DIVISIONS.map((d) => (
          <div className="chapter-static" key={d.id}>
            <DivisionCopy id={d.id} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function Story() {
  const [mode, setMode] = useState<'pending' | '3d' | 'static'>('pending');
  const [quality, setQuality] = useState<Quality>('low');
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const chapters = useRef<(HTMLDivElement | null)[]>([]);
  const rail = useRef<HTMLDivElement>(null);
  const [stickyRef, inView] = useInView<HTMLDivElement>('0px');

  useEffect(() => {
    const ok = hasWebGL() && !prefersReducedMotion();
    setQuality(detectQuality());
    setMode(ok ? '3d' : 'static');
  }, []);

  // Read scroll position, store progress for the 3D scene, and animate the text panels.
  useEffect(() => {
    if (mode !== '3d') return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      progress.current = p;
      WINDOWS.forEach(([a, b, c, d], i) => {
        const node = chapters.current[i];
        if (!node) return;
        const fadeIn = a < 0 ? 1 : smooth(a, b, p);
        const vis = Math.min(fadeIn, 1 - smooth(c, d, p));
        node.style.opacity = String(vis);
        node.style.setProperty('--y', `${(1 - vis) * (p < (a + d) / 2 ? 28 : -28)}px`);
        node.style.visibility = vis < 0.01 ? 'hidden' : 'visible';
        node.style.pointerEvents = vis > 0.6 ? 'auto' : 'none';
      });
      el.style.setProperty('--p', p.toFixed(4));
      if (rail.current) {
        const active = p < 0.18 ? -1 : p < 0.5 ? 0 : p < 0.8 ? 1 : 2;
        rail.current.dataset.active = String(active);
        rail.current.style.setProperty('--p', String(p));
      }
      // Light header text while the dark studio is under it.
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

  if (mode === 'static') return <StoryStatic />;

  const panels: ReactNode[] = [<HeroCopy key="hero" />, ...DIVISIONS.map((d) => <DivisionCopy key={d.id} id={d.id} />), <OutroCopy key="outro" />];

  return (
    <section ref={section} className="story on-dark" aria-label="What we do">
      <div ref={stickyRef} className="story-sticky">
        <div className="story-canvas">
          {mode === '3d' && (
            <SceneBoundary fallback={<div className="stage-fallback"><StageFallbackArt /></div>}>
              <Suspense fallback={null}>
                <StoryScene progress={progress} paused={!inView} quality={quality} />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
        <div className="story-ui">
          <div className="container story-frame">
            {panels.map((panel, i) => (
              <div
                key={i}
                ref={(el) => {
                  chapters.current[i] = el;
                }}
                className={`chapter${i === 0 ? ' chapter--hero' : ''}${i === panels.length - 1 ? ' chapter--outro' : ''}`}
                style={i === 0 ? undefined : { opacity: 0, visibility: 'hidden' }}
              >
                {panel}
              </div>
            ))}
          </div>
        </div>
        {/* The story is several screens long; this lets visitors (and keyboard users) jump past it. */}
        <SectionLink id="about" className="story-skip">
          Skip intro <span aria-hidden="true">↓</span>
        </SectionLink>
        <div ref={rail} className="story-rail" data-active="-1" aria-hidden="true">
          {DIVISIONS.map((d) => (
            <span key={d.id} style={{ ['--c' as string]: d.color }}>
              {d.name}
            </span>
          ))}
          <i />
        </div>
      </div>
    </section>
  );
}
