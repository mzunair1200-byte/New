/**
 * One division's model on its own, for the Tech, Media and Events pages.
 * Same models and studio lighting as the landing page. On desktop you can
 * drag to turn the model; on phones it gently turns by itself.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, PerformanceMonitor, PresentationControls } from '@react-three/drei';
import { Suspense, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import type { DivisionId } from '../lib/content';
import { Camera } from './models/Camera';
import { Laptop } from './models/Laptop';
import { MirrorBall } from './models/MirrorBall';
import { Replaceable } from './models/Replaceable';
import { detectQuality, type Quality } from './quality';
import { Studio } from './Studio';

const VIEW: Record<DivisionId, { scale: number; position: [number, number, number]; rotation: [number, number, number] }> = {
  tech: { scale: 0.95, position: [0, -0.55, 0], rotation: [0.32, -0.5, 0] },
  media: { scale: 1.05, position: [0.1, 0.05, 0], rotation: [0.1, -0.6, 0] },
  events: { scale: 1.1, position: [0, -0.1, 0], rotation: [0, 0, 0] },
};

function AutoTurn({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (enabled && g.current) g.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.45;
  });
  return <group ref={g}>{children}</group>;
}

export default function FocusScene({ focus, paused = false }: { focus: DivisionId; paused?: boolean }) {
  const [quality, setQuality] = useState<Quality>(() => detectQuality());
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  const v = VIEW[focus];
  const model = focus === 'tech' ? <Laptop open={1} /> : focus === 'media' ? <Camera focus={0.4} /> : <MirrorBall lights={1} dense={quality === 'high'} />;

  return (
    <Canvas
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.25]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov: 32, position: [0, 0.4, 8] }}
      gl={{ antialias: quality !== 'high', alpha: true }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setQuality('low')} />
      <Suspense fallback={null}>
        <Studio intensity={1.05} />
        <PresentationControls enabled={!coarse} global={false} cursor snap speed={1.4} polar={[-0.25, 0.35]} azimuth={[-0.9, 0.9]}>
          <AutoTurn enabled={!!coarse}>
            <Float speed={1.3} rotationIntensity={0.25} floatIntensity={0.5}>
              <group position={v.position} rotation={v.rotation} scale={v.scale}>
                <Replaceable id={focus}>{model}</Replaceable>
              </group>
            </Float>
          </AutoTurn>
        </PresentationControls>
        <ContactShadows position={[0, -1.6, 0]} opacity={0.35} scale={9} blur={2.4} far={3} resolution={512} color="#000000" />
      </Suspense>
    </Canvas>
  );
}
