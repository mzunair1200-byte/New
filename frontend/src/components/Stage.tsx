/**
 * Holds a 3D scene. Decides between the real scene and a static fallback,
 * loads the 3D code lazily, and pauses rendering while off screen.
 */
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { DivisionId } from '../lib/content';
import { useInView } from '../lib/hooks';
import { useRouter } from '../lib/router';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';
import { StageFallbackArt } from './Art';

const HeroScene = lazy(() => import('../three/HeroScene'));

/** If the 3D scene throws (driver issues, lost context), show the fallback instead. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Stage({ focus, className = 'hero-stage', caption }: { focus?: DivisionId; className?: string; caption?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const { navigate } = useRouter();
  const [can3D, setCan3D] = useState(false);

  useEffect(() => {
    setCan3D(hasWebGL() && !prefersReducedMotion());
  }, []);

  const fallback = (
    <div className="stage-fallback">
      <StageFallbackArt focus={focus} />
    </div>
  );

  return (
    <div ref={ref} className={className}>
      {can3D ? (
        <SceneBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <HeroScene focus={focus} paused={!inView} onSelect={focus ? undefined : (id) => navigate(`/${id}`)} />
          </Suspense>
        </SceneBoundary>
      ) : (
        fallback
      )}
      {caption && <p className="stage-caption">{caption}</p>}
    </div>
  );
}
