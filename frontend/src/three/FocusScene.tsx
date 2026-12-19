/**
 * One division's object on its own, for the Tech and Media pages.
 * Same glass objects and studio lighting as the landing page. On desktop you
 * can drag to turn it; on phones it gently turns by itself.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, PerformanceMonitor, PresentationControls } from '@react-three/drei';
import { Suspense, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import type { DivisionId } from '../lib/content';
import { Glow } from './Backdrop';
import { StudioLights } from './Glass';
import { GlassCube } from './models/GlassCube';
import { Lens } from './models/Lens';
import { Replaceable } from './models/Replaceable';
import { detectQuality, type Quality } from './quality';
import { ReadySignal } from './ReadySignal';

const VIEW: Record<DivisionId, { scale: number; position: [number, number, number]; rotation: [number, number, number] }> = {
  tech: { scale: 1.15, position: [0, 0, 0], rotation: [0.45, 0.7, 0] },
  media: { scale: 1.25, position: [0, 0, 0], rotation: [0.1, -0.45, 0] },
};

function AutoTurn({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (enabled && g.current) g.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.45;
  });
  return <group ref={g}>{children}</group>;
}

export default function FocusScene({ focus, paused = false, onReady }: { focus: DivisionId; paused?: boolean; onReady?: () => void }) {
  const [quality, setQuality] = useState<Quality>(() => detectQuality());
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  const [dpr, setDpr] = useState<number | null>(null);
  const v = VIEW[focus];
  const model = focus === 'tech' ? <GlassCube quality={quality} assemble={1} /> : <Lens quality={quality} focus={1} />;

  return (
    <Canvas
      dpr={dpr ?? (quality === 'high' ? [1, 1.75] : [1, 1.25])}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov: 32, position: [0, 0.4, 8] }}
      gl={{ antialias: quality !== 'high', alpha: true }}
      aria-hidden="true"
    >
      {/* Keep the frame rate at 30+ fps: first drop to the light quality tier, then lower the resolution. */}
      <PerformanceMonitor
        bounds={() => [30, 58]}
        onDecline={() => (quality === 'high' ? setQuality('low') : setDpr(1))}
      />
      <Suspense fallback={null}>
        <StudioLights />
        {/* A glow in the division's colour behind the object, so the glass has light to bend */}
        <Glow color={focus === 'tech' ? '#9d93ff' : '#ffae8a'} position={[0, 0, -2.2]} scale={6} opacity={0.6} />
        <PresentationControls enabled={!coarse} global={false} cursor snap speed={1.4} polar={[-0.25, 0.35]} azimuth={[-0.9, 0.9]}>
          <AutoTurn enabled={!!coarse}>
            <Float speed={1.3} rotationIntensity={0.25} floatIntensity={0.5}>
              <group position={v.position} rotation={v.rotation} scale={v.scale}>
                <Replaceable id={focus}>{model}</Replaceable>
              </group>
            </Float>
          </AutoTurn>
        </PresentationControls>
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
