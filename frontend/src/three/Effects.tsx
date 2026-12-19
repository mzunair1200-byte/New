/**
 * Post-processing for the "high" quality tier: soft bloom on bright and
 * emissive parts (screens, backlights, beams), a light vignette and a touch
 * of film grain. Skipped entirely on phones.
 */
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';

export function Effects() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.7} />
      <Vignette offset={0.28} darkness={0.62} />
      <Noise opacity={0.025} premultiply />
    </EffectComposer>
  );
}
