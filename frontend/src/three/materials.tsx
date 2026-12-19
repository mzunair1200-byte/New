/**
 * Shared physically based (PBR) materials for the hand-built models.
 * Real-looking surfaces come mostly from these values plus the studio HDRI
 * that every scene uses for reflections.
 */
import * as THREE from 'three';

export const COLORS = {
  tech: '#3157ff',
  media: '#ff5b3a',
  events: '#f5b400',
};

/** Bead-blasted aluminium, like a laptop shell. */
export function Aluminium({ tint = '#c8ccd2' }: { tint?: string }) {
  return <meshPhysicalMaterial color={tint} metalness={1} roughness={0.34} clearcoat={0.15} clearcoatRoughness={0.4} envMapIntensity={1.1} />;
}

/** Polished chrome for small hardware: rings, buttons, chains. */
export function Chrome() {
  return <meshStandardMaterial color="#f2f3f5" metalness={1} roughness={0.08} envMapIntensity={1.4} />;
}

/** Soft-touch black plastic or leatherette. */
export function MattBlack({ roughness = 0.62 }: { roughness?: number }) {
  return <meshPhysicalMaterial color="#121316" metalness={0.05} roughness={roughness} clearcoat={0.2} clearcoatRoughness={0.6} />;
}

/** Ribbed rubber (lens rings, grips). */
export function Rubber() {
  return <meshStandardMaterial color="#0c0d0f" metalness={0} roughness={0.88} />;
}

/** Coated optical glass with a faint rainbow sheen, like a real lens element. */
export function LensGlass() {
  return (
    <meshPhysicalMaterial
      color="#cfd8ff"
      metalness={0}
      roughness={0.02}
      transmission={1}
      thickness={0.35}
      ior={1.6}
      iridescence={1}
      iridescenceIOR={1.35}
      iridescenceThicknessRange={[180, 520]}
      clearcoat={1}
      envMapIntensity={2.2}
      side={THREE.FrontSide}
    />
  );
}
