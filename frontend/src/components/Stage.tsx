/**
 * Holds a division's 3D model on its page. Decides between the real scene
 * and a static fallback, loads the 3D code lazily, and pauses rendering
 * while off screen.
 */
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { DivisionId } from '../lib/content';
import { useInView } from '../lib/hooks';
import { hasWebGL, prefersReducedMotion } from '../lib/webgl';
import { StageFallbackArt } from './Art';

const FocusScene = lazy(() => import('../three/FocusScene'));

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

export function Stage({ focus, className = 'stage' }: { focus: DivisionId; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const [can3D, setCan3D] = useState(false);
  const [ready, setReady] = useState(false);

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
      {/* The still stays underneath; the live scene fades in over it once it has drawn (no flash). */}
      {fallback}
      {can3D && (
        <div className={`scene-layer${ready ? ' is-ready' : ''}`}>
          <SceneBoundary fallback={null}>
            <Suspense fallback={null}>
              <FocusScene focus={focus} paused={!inView} onReady={() => setReady(true)} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
