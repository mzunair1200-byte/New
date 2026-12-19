/**
 * Glass and lighting shared by the hero objects.
 *
 * Plain-English version: real-looking glass is mostly about two things. It
 * bends whatever is behind it (refraction), and it shows sharp reflections of
 * the lights around it. So we give it a proper refracting material and put it
 * in a "photo studio" of soft light panels, the way product shots are lit.
 *
 * Mechanics: on the "high" tier we use drei's MeshTransmissionMaterial, which
 * renders the scene behind the object into a texture and samples it with
 * chromatic aberration and blur (like thick optical glass). On "low" we use
 * three's built-in physical transmission, which is much cheaper.
 */
import { Environment, Lightformer, MeshTransmissionMaterial } from '@react-three/drei';
import { type Quality } from './quality';

export const BG = '#07080b';

interface GlassProps {
  quality: Quality;
  /** Colour the light picks up as it passes through thick parts. */
  tint?: string;
  thickness?: number;
  ior?: number;
  /** Render the inside faces too (looks richer, costs one more pass). */
  backside?: boolean;
}

export function Glass({ quality, tint = '#ffffff', thickness = 1, ior = 1.5, backside = false }: GlassProps) {
  if (quality === 'high') {
    return (
      <MeshTransmissionMaterial
        samples={6}
        resolution={768}
        transmission={1}
        thickness={thickness}
        roughness={0.03}
        ior={ior}
        chromaticAberration={0.07}
        anisotropicBlur={0.05}
        distortion={0.06}
        distortionScale={0.35}
        temporalDistortion={0.03}
        clearcoat={1}
        clearcoatRoughness={0.05}
        attenuationDistance={2.2}
        attenuationColor={tint}
        color="#ffffff"
        envMapIntensity={1.25}
        backside={backside}
        backsideThickness={thickness * 0.4}
      />
    );
  }
  return (
    <meshPhysicalMaterial
      transmission={1}
      thickness={thickness}
      roughness={0.04}
      ior={ior}
      clearcoat={1}
      clearcoatRoughness={0.05}
      attenuationDistance={2.2}
      attenuationColor={tint}
      envMapIntensity={1.25}
    />
  );
}

/**
 * A virtual photo studio: long strip softboxes above and to the sides, plus
 * one cobalt and one coral panel so the glass picks up the brand colours in
 * its reflections. Rendered once into an environment map (no per-frame cost).
 */
export function StudioLights({ intensity = 1 }: { intensity?: number }) {
  return (
    <>
      <Environment resolution={512} frames={1} environmentIntensity={intensity}>
        <color attach="background" args={['#050608']} />
        {/* Overhead strip softboxes */}
        <Lightformer form="rect" intensity={6} position={[0, 5, -1]} rotation-x={Math.PI / 2} scale={[12, 0.6, 1]} />
        <Lightformer form="rect" intensity={4} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[12, 0.4, 1]} />
        {/* Tall side strips: these draw the crisp vertical highlights on glass edges */}
        <Lightformer form="rect" intensity={5} position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[0.6, 10, 1]} />
        <Lightformer form="rect" intensity={3} position={[6, 1, 2]} rotation-y={-Math.PI / 2} scale={[0.5, 10, 1]} />
        {/* Brand-colour bounce panels */}
        <Lightformer form="rect" intensity={3.2} color="#3157ff" position={[-5, -1, -4]} rotation-y={Math.PI / 4} scale={[6, 5, 1]} />
        <Lightformer form="rect" intensity={3.2} color="#ff5b3a" position={[5, -1, -4]} rotation-y={-Math.PI / 4} scale={[6, 5, 1]} />
        {/* Soft front fill and a small ring for a catch-light */}
        <Lightformer form="rect" intensity={0.8} position={[0, 0, 8]} scale={[10, 4, 1]} />
        <Lightformer form="ring" intensity={4} position={[2.5, 3, 5]} scale={1.2} />
      </Environment>
      <ambientLight intensity={0.08} />
      <directionalLight position={[3, 6, 5]} intensity={1.2} color="#fff4e8" />
    </>
  );
}
