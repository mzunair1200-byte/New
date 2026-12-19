/**
 * Shared lighting for every scene: a small CC0 studio HDRI for realistic
 * reflections (see CREDITS.md), plus a key light and a rim light.
 */
import { Environment } from '@react-three/drei';
import { asset } from './quality';

export function Studio({ intensity = 1 }: { intensity?: number }) {
  return (
    <>
      <Environment files={asset('hdri/studio.exr')} environmentIntensity={intensity} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#fff6ea" />
      <directionalLight position={[-6, 2, -4]} intensity={1.1} color="#8fa6ff" />
    </>
  );
}
