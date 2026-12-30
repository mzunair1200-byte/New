/**
 * Cinematic landing: a concise introduction over the KODE Monolith.
 * The still is always present; WebGL is an enhancement.
 */
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { CONTENT } from '../lib/content';
import { useInView } from '../lib/hooks';
import { Link } from '../lib/router';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';
import { asset, detectQuality, type Quality } from '../three/quality';
import { Arrow } from './Icons';
import { LogoMark } from './Logo';
import { chapterAt, MonolithStory, type MonolithChapter } from './MonolithStory';
import { SectionLink } from './SectionLink';
import { SpatialStory } from './SpatialStory';
import { spatialChapterAt } from '../three/spatialTimeline';

const PortalScene = lazy(() => import('../three/PortalScene'));
const MonolithScene = lazy(() => import('../three/MonolithScene'));

// This is a safety ceiling, not a minimum wait or a fabricated progress bar.
export const SCENE_TIMEOUT_MS = 8000;
// Keep the entrance short on a fast connection. The mechanical loop can
// continue while the real scene prepares, but never holds it unnecessarily.
export const INTRO_ENTRANCE_MS = 650;
type SceneState = 'pending' | 'loading' | 'ready' | 'static';

class SceneBoundary extends Component<{ fallback: ReactNode; onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Keep pointer motion in CSS variables; no React renders on each mouse move. */
function moveIntroMark(event: ReactPointerEvent<HTMLDivElement>) {
  if (event.pointerType === 'touch' && !(event.target as Element).closest('.hero-loader-mark')) return;
  const surface = event.currentTarget;
  const { left, top, width, height } = surface.getBoundingClientRect();
  const clamp = (value: number) => Math.max(-1, Math.min(1, value));
  const x = clamp((event.clientX - left - width / 2) / Math.max(1, width / 2));
  const y = clamp((event.clientY - top - height / 2) / Math.max(1, height / 2));
  surface.style.setProperty('--kode-shift-x', `${x * 19}px`);
  surface.style.setProperty('--kode-shift-y', `${y * 15}px`);
  surface.style.setProperty('--kode-tilt-x', `${-y * 14}deg`);
  surface.style.setProperty('--kode-tilt-y', `${x * 18}deg`);
}

function resetIntroMark(event: ReactPointerEvent<HTMLDivElement>) {
  for (const name of ['--kode-shift-x', '--kode-shift-y', '--kode-tilt-x', '--kode-tilt-y', '--kode-press', '--kode-spread']) {
    event.currentTarget.style.removeProperty(name);
  }
}

function Still({ monolith }: { monolith: boolean }) {
  return <img className="hero-still" src={asset(monolith ? 'renders/kode-monolith.webp' : 'renders/portal.webp')} alt="" width={1600} height={1000} fetchPriority="high" />;
}

export function Hero() {
  // The approved Monolith is now the home hero. The previous portal is
  // deliberately retained as a comparison/fallback preview.
  const [monolith] = useState(() => new URLSearchParams(window.location.search).get('scene') !== 'portal');
  // The approved spatial experience is the default; retain the previous
  // chapter-based story for comparison and art direction.
  const [classicRequested] = useState(() => new URLSearchParams(window.location.search).get('experience') === 'classic');
  const spatial = monolith && !classicRequested;
  const spatialSurface = useRef<HTMLDivElement>(null);
  const [sceneState, setSceneState] = useState<SceneState>('pending');
  const [quality, setQuality] = useState<Quality>('low');
  // Only introduce the brand at the top of the home page, not on a deep link
  // or when the browser restores a previous scroll position.
  const [introDismissed, setIntroDismissed] = useState(() =>
    prefersReducedMotion() || window.scrollY > 24 ||
    Boolean(window.location.hash && window.location.hash !== '#'),
  );
  const [introPlayed, setIntroPlayed] = useState(false);
  const section = useRef<HTMLElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const loader = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [chapter, setChapter] = useState<MonolithChapter>('intro');
  const chapterRef = useRef<MonolithChapter>('intro');
  const renderRequest = useRef<(() => void) | null>(null);
  const [stickyRef, inView] = useInView<HTMLDivElement>('0px');
  const isStatic = sceneState === 'static';
  const isLoading = sceneState === 'loading';
  const ready = sceneState === 'ready';

  const showIntro = !introDismissed && !isStatic && inView;

  // Do not steal focus from navigation. If the visitor used the skip control,
  // move focus to the revealed hero after its inert state has been removed.
  const finishIntro = useCallback(() => {
    const restoreFocus = loader.current?.contains(document.activeElement);
    setIntroDismissed(true);
    if (restoreFocus) {
      requestAnimationFrame(() => headline.current?.focus({ preventScroll: true }));
    }
  }, []);

  const useStill = useCallback(() => {
    finishIntro();
    setSceneState('static');
  }, [finishIntro]);

  const onSceneReady = useCallback(() => {
    setSceneState((state) => state === 'loading' ? 'ready' : state);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !hasWebGL()) {
      useStill();
      return;
    }
    setQuality(detectQuality());
    setSceneState('loading');
  }, [useStill]);

  // Give the logo just enough time to visibly assemble; do not add a second
  // fixed wait after the scene is ready. A skip can end the intro at any time.
  useEffect(() => {
    if (introDismissed) return;
    // Local art-direction preview only: hold the entrance briefly so the
    // pointer interaction can be reviewed without throttling the network.
    const preview = import.meta.env.DEV && new URLSearchParams(window.location.search).get('intro-preview') === '1';
    const timer = window.setTimeout(() => setIntroPlayed(true), preview ? 5000 : INTRO_ENTRANCE_MS);
    return () => window.clearTimeout(timer);
  }, [introDismissed]);

  useEffect(() => {
    if (ready && introPlayed && !introDismissed) finishIntro();
  }, [ready, introPlayed, introDismissed, finishIntro]);

  // Do not give visitors a false "ready" state just because they scroll
  // while the model is preparing. The intro is still skippable, and jumping
  // beyond the pinned hero dismisses it so section links never trap visitors.
  useEffect(() => {
    if (introDismissed) return;
    const onScroll = () => {
      const rect = section.current?.getBoundingClientRect();
      if (rect && (rect.bottom < window.innerHeight * 0.25 ||
        (ready && rect.top < -24))) finishIntro();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [introDismissed, finishIntro, ready]);

  // Never leave the brand waiting indefinitely for a slow shader, network
  // request or unavailable render loop. The still becomes the final hero.
  useEffect(() => {
    if (!isLoading) return;
    const timer = window.setTimeout(useStill, SCENE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading, useStill]);

  // Track scroll through the pinned section; CSS reads --p to fade the copy.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Match the actual sticky viewport (100svh), even when mobile browser
      // chrome changes window.innerHeight.
      const stickyHeight = el.querySelector('.hero-sticky')?.getBoundingClientRect().height ?? window.innerHeight;
      const total = rect.height - stickyHeight;
      const p = isStatic ? 0 : Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      const changed = Math.abs(p - progress.current) > 0.000001;
      progress.current = p;
      // The Monolith draws on demand: invalidate from the same update that
      // writes progress. This avoids a separate scroll listener/RAF race.
      if (changed) renderRequest.current?.();
      el.style.setProperty('--p', p.toFixed(4));
      const nextChapter = monolith ? (spatial ? spatialChapterAt(p) : chapterAt(p)) : 'intro';
      if (chapterRef.current !== nextChapter) {
        chapterRef.current = nextChapter;
        setChapter(nextChapter);
      }
      el.dataset.copyHidden = String(p >= (spatial ? 0.14 : monolith ? 0.26 : 0.32));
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
  }, [isStatic, monolith, spatial]);

  // Trigger one draw after the projected HTML mounts. This also handles
  // restored scroll positions, where no new wheel event is guaranteed.
  useEffect(() => {
    if (spatial && ready && !showIntro) renderRequest.current?.();
  }, [spatial, ready, showIntro]);

  const navigateSpatial = useCallback((p: number) => {
    const el = section.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const height = el.querySelector('.hero-sticky')?.getBoundingClientRect().height ?? window.innerHeight;
    window.scrollTo({ top: window.scrollY + rect.top + Math.max(0, rect.height - height) * p, behavior: 'smooth' });
  }, []);

  return (
    <section ref={section} id="home" className={`hero${isStatic ? ' hero--static' : ''}${isLoading ? ' hero--loading' : ''}${showIntro ? ' hero--intro' : ''}${monolith ? ' hero--monolith' : ''}${spatial ? ' hero--spatial' : ''}`} aria-label="Introduction">
      <div ref={stickyRef} className="hero-sticky">
        <div className="hero-canvas">
          {/* The still stays underneath; the live scene fades in over it once it has drawn (no flash). */}
          <Still monolith={monolith} />
          {(isLoading || ready) && (
            <div className={`scene-layer${ready ? ' is-ready' : ''}`}>
              <SceneBoundary fallback={null} onFailure={useStill}>
                <Suspense fallback={null}>
                  {/* Always let the first frames render, even if an intersection
                      callback temporarily reports the sticky hero as offscreen. */}
                  {monolith ? (
                    <MonolithScene progress={progress} renderRequest={renderRequest} paused={ready && !inView} quality={quality} onReady={onSceneReady} spatialSurface={spatial ? spatialSurface : undefined} />
                  ) : (
                    <PortalScene progress={progress} paused={ready && !inView} quality={quality} onReady={onSceneReady} />
                  )}
                </Suspense>
              </SceneBoundary>
            </div>
          )}
        </div>
        <div className="hero-shade" aria-hidden="true" />
        <div className="container hero-ui" inert={showIntro || (monolith && ready && chapter !== 'intro')}>
          <div className="hero-copy">
            <p className="hero-eyebrow">{CONTENT.hero.eyebrow}</p>
            <h1 ref={headline} tabIndex={-1}>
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
        {monolith && ready && !showIntro && (spatial
          ? <SpatialStory chapter={chapter} surface={spatialSurface} onNavigate={navigateSpatial} />
          : <MonolithStory chapter={chapter} />)}
        {/* The entrance covers only the first hero viewport. Header links,
            scrolling and the explicit skip control remain available. */}
        <div
          ref={loader}
          className={`hero-loader${showIntro ? ' is-loading' : ''}`}
          aria-hidden={!showIntro}
          inert={!showIntro}
          onPointerMove={moveIntroMark}
          onPointerLeave={resetIntroMark}
          onPointerUp={resetIntroMark}
          onPointerCancel={resetIntroMark}
        >
          <div className="hero-loader-status" role="status">
            <div
              className="hero-loader-mark"
              aria-hidden="true"
              onPointerDown={() => {
                loader.current?.style.setProperty('--kode-press', '0.96');
                loader.current?.style.setProperty('--kode-spread', '7px');
              }}
            >
              <div className="hero-loader-rotor">
                <LogoMark size={164} />
              </div>
            </div>
            <span className="hero-loader-wordmark">{CONTENT.company.name}</span>
            <span className="hero-loader-caption">Preparing experience</span>
          </div>
          <button type="button" className="hero-loader-skip" aria-label="Continue without 3D" onClick={useStill}>
            Skip intro <span aria-hidden="true">↗</span>
          </button>
        </div>
        {/* The hero is pinned for a couple of screens; this lets visitors (and keyboard users) jump past it. */}
        {!isStatic && (
          <div className="container hero-bottom" inert={showIntro}>
            <SectionLink id={monolith ? 'industries' : 'about'} className="story-skip">
              {monolith ? 'Skip to content' : 'Skip intro'} <span aria-hidden="true">↓</span>
            </SectionLink>
          </div>
        )}
      </div>
    </section>
  );
}
