/**
 * Shared lighting for every scene: a small CC0 studio HDRI for realistic
 * reflections (see CREDITS.md), plus a key light and a rim light.
 *
 * Preview builds (VITE_HDRI=off) can't serve .exr files, so they light the
 * scene with soft "light panels" rendered into the environment instead.
 */
import { Environment, Lightformer } from '@react-three/drei';
import { asset } from './quality';

const USE_HDRI = import.meta.env.VITE_HDRI !== 'off';

function Softboxes() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={1}>
      <color attach="background" args={['#0c0d11']} />
      <Lightformer form="rect" intensity={4} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
      <Lightformer form="rect" intensity={2.5} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[4, 8, 1]} />
      <Lightformer form="rect" intensity={2} position={[6, 1, 3]} rotation-y={-Math.PI / 2} scale={[3, 8, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[0, 1, 8]} scale={[8, 3, 1]} />
      <Lightformer form="ring" intensity={2} color="#cfd8ff" position={[3, 4, -6]} scale={3} />
    </Environment>
  );
}

export function Studio({ intensity = 1 }: { intensity?: number }) {
  return (
    <>
      {USE_HDRI ? <Environment files={asset('hdri/studio.exr')} environmentIntensity={intensity} /> : <Softboxes />}
      <ambientLight intensity={0.15} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#fff6ea" />
      <directionalLight position={[-6, 2, -4]} intensity={1.1} color="#8fa6ff" />
    </>
  );
}
