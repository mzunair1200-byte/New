/**
 * Media: a mirrorless camera with a zoom lens, built in code.
 *
 * The lens is made with lathe geometry (a 2D profile spun around its axis),
 * which is how real lens barrels are shaped: ribbed rubber focus and zoom
 * rings, a coral accent ring, and a coated front element with a faint rainbow
 * reflection. The body has a rubber grip, a viewfinder hump, a mode dial and
 * a chrome shutter button. `focus` (0..1) turns the focus ring.
 */
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Chrome, COLORS, LensGlass, MattBlack, Rubber } from '../materials';

/** Ribbed ring profile: alternating radii along the length gives the grip texture. */
function ribbedProfile(r: number, depth: number, from: number, to: number, step = 0.022) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(r - 0.02, from)];
  let y = from;
  let out = true;
  while (y <= to) {
    pts.push(new THREE.Vector2(out ? r + depth : r, y));
    y += step / 2;
    out = !out;
  }
  pts.push(new THREE.Vector2(r - 0.02, to));
  return pts;
}

function Lens({ focus, focusRef }: { focus: number; focusRef?: { current: number } }) {
  const focusRing = useRef<THREE.Mesh>(null);
  const target = useRef(focus);
  target.current = focus;

  const barrel = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0),
          new THREE.Vector2(0.6, 0),
          new THREE.Vector2(0.6, 0.12),
          new THREE.Vector2(0.56, 0.14),
          new THREE.Vector2(0.56, 1.02),
          new THREE.Vector2(0.62, 1.08),
          new THREE.Vector2(0.66, 1.3),
          new THREE.Vector2(0.6, 1.32),
          new THREE.Vector2(0.52, 1.24),
          new THREE.Vector2(0.0, 1.24),
        ],
        96,
      ),
    [],
  );
  const zoomRing = useMemo(() => new THREE.LatheGeometry(ribbedProfile(0.58, 0.028, 0.22, 0.56), 96), []);
  const focusGeo = useMemo(() => new THREE.LatheGeometry(ribbedProfile(0.58, 0.02, 0.68, 0.94, 0.016), 96), []);
  const mount = useMemo(
    () => new THREE.LatheGeometry([new THREE.Vector2(0.5, -0.02), new THREE.Vector2(0.64, -0.02), new THREE.Vector2(0.64, 0.05), new THREE.Vector2(0.5, 0.05)], 96),
    [],
  );

  useFrame((_, dt) => {
    if (focusRef) target.current = focusRef.current;
    if (focusRing.current) {
      const goal = target.current * Math.PI * 0.9;
      focusRing.current.rotation.y = THREE.MathUtils.damp(focusRing.current.rotation.y, goal, 3, dt);
    }
  });

  return (
    // Lathe shapes grow along +Y; rotate so the lens points toward the viewer (+Z).
    <group rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={mount} castShadow>
        <Chrome />
      </mesh>
      <mesh geometry={barrel} castShadow>
        <MattBlack roughness={0.5} />
      </mesh>
      <mesh geometry={zoomRing} castShadow>
        <Rubber />
      </mesh>
      <mesh ref={focusRing} geometry={focusGeo} castShadow>
        <Rubber />
      </mesh>
      {/* coral accent ring: the Media colour */}
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.585, 0.012, 16, 96]} />
        <meshStandardMaterial color={COLORS.media} emissive={COLORS.media} emissiveIntensity={0.6} roughness={0.3} />
      </mesh>
      {/* inner barrel rings, seen through the glass */}
      {[0.9, 0.78, 0.66].map((y, i) => (
        <mesh key={y} position={[0, y + 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18 + i * 0.07, 0.5 - i * 0.04, 64]} />
          <meshStandardMaterial color="#050607" roughness={0.3} metalness={0.6} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 48]} />
        <meshStandardMaterial color="#000000" roughness={0.1} />
      </mesh>
      {/* front element: a shallow glass dome */}
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.85, 64, 32, 0, Math.PI * 2, 0, 0.66]} />
        <LensGlass />
      </mesh>
    </group>
  );
}

/** `focus` (0..1) turns the focus ring. Pass `focusRef` to drive it every frame without re-rendering. */
export function Camera({ focus = 0, focusRef }: { focus?: number; focusRef?: { current: number } }) {
  return (
    <group>
      {/* main body */}
      <RoundedBox args={[2.1, 1.3, 0.78]} radius={0.14} smoothness={6} castShadow receiveShadow>
        <MattBlack />
      </RoundedBox>
      {/* rubber grip (viewer's left when the camera faces you) */}
      <RoundedBox args={[0.62, 1.32, 1.0]} radius={0.22} smoothness={6} position={[-0.78, -0.02, 0.12]} castShadow>
        <Rubber />
      </RoundedBox>
      {/* top plate and viewfinder hump */}
      <RoundedBox args={[0.78, 0.38, 0.74]} radius={0.1} smoothness={5} position={[0.12, 0.78, -0.02]} castShadow>
        <MattBlack roughness={0.55} />
      </RoundedBox>
      <mesh position={[0.12, 0.98, 0.05]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.5, 0.04, 0.4]} />
        <meshStandardMaterial color="#1a1b1f" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* hot shoe */}
      <mesh position={[0.12, 1.0, -0.1]}>
        <boxGeometry args={[0.32, 0.03, 0.26]} />
        <Chrome />
      </mesh>
      {/* mode dial and shutter button on the grip side */}
      <mesh position={[0.74, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.14, 64]} />
        <MattBlack roughness={0.35} />
      </mesh>
      <mesh position={[0.74, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.012, 12, 64]} />
        <Chrome />
      </mesh>
      <mesh position={[-0.78, 0.7, 0.28]} castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.08, 48]} />
        <Chrome />
      </mesh>
      {/* AF assist light */}
      <mesh position={[-0.42, 0.42, 0.4]}>
        <circleGeometry args={[0.045, 24]} />
        <meshStandardMaterial color="#220800" emissive={COLORS.media} emissiveIntensity={1.2} />
      </mesh>
      {/* lens, mounted on the front face */}
      <group position={[0.12, -0.04, 0.38]}>
        <Lens focus={focus} focusRef={focusRef} />
      </group>
    </group>
  );
}
