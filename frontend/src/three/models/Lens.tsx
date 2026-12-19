/**
 * Media: a large camera lens element floating on its own, glowing from behind.
 *
 * Plain-English version: the circle is Media's shape. We show the front of a
 * prime lens: a black anodised barrel with a knurled focus ring, a thin coral
 * line (the way pro lenses mark their range), and a big curved glass element
 * with a faint coating sheen. Behind it hangs a warm coral light, so the glass
 * magnifies and bends it like a sunset through a viewfinder. Scrolling into
 * the Media chapter turns the focus ring and brings the light up.
 *
 * Mechanics: the barrel is a lathe (a profile spun around an axis), the grip
 * ridges are one InstancedMesh, the glass is a flattened sphere with the
 * shared Glass material. `focusRef` (0..1) is read per frame.
 */
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Glow } from '../Backdrop';
import { Glass } from '../Glass';
import { type Quality } from '../quality';

const R_IN = 0.86;
const R_OUT = 1.12;
const RIDGES = 72;

/** Profile of the barrel, spun into a ring (x = radius, y = depth along the lens axis). */
function barrelProfile(): THREE.Vector2[] {
  const p: [number, number][] = [
    [R_IN, -0.32],
    [R_IN, 0.18],
    [R_IN + 0.03, 0.24],
    [R_IN + 0.1, 0.27],
    [R_OUT - 0.04, 0.27],
    [R_OUT, 0.23],
    [R_OUT, -0.36],
    [R_OUT - 0.05, -0.42],
    [R_IN + 0.04, -0.42],
    [R_IN, -0.32],
  ];
  return p.map(([x, y]) => new THREE.Vector2(x, y));
}

interface Props {
  quality: Quality;
  /** 0 = resting, 1 = focused (ring turned, light up). Use a ref in scroll scenes. */
  focusRef?: MutableRefObject<number>;
  focus?: number;
}

export function Lens({ quality, focusRef, focus = 1 }: Props) {
  const ring = useRef<THREE.Group>(null);
  const ridges = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const barrel = useMemo(() => new THREE.LatheGeometry(barrelProfile(), 128), []);

  // Place the grip ridges once around the focus ring.
  useLayoutEffect(() => {
    const m = ridges.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < RIDGES; i++) {
      const a = (i / RIDGES) * Math.PI * 2;
      d.position.set(Math.cos(a) * (R_OUT + 0.012), Math.sin(a) * (R_OUT + 0.012), -0.12);
      d.rotation.set(0, 0, a);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state, dt) => {
    const f = THREE.MathUtils.clamp(focusRef ? focusRef.current : focus, 0, 1);
    if (ring.current) ring.current.rotation.z = THREE.MathUtils.damp(ring.current.rotation.z, f * 1.4, 4, dt);
    const breathe = 0.92 + 0.08 * Math.sin(state.clock.elapsedTime * 1.3);
    if (glow.current) glow.current.color.setRGB(1.0, 0.36, 0.23).multiplyScalar((1.3 + f * 1.9) * breathe);
    if (light.current) light.current.intensity = (3 + f * 6) * breathe;
  });

  return (
    <group>
      {/* Barrel: lathe is built around Y, so turn it to face the camera (Z). */}
      <mesh geometry={barrel} rotation={[Math.PI / 2, 0, 0]}>
        <meshPhysicalMaterial color="#141519" metalness={0.85} roughness={0.32} clearcoat={0.4} clearcoatRoughness={0.25} envMapIntensity={1.2} side={THREE.DoubleSide} />
      </mesh>
      {/* Polished front bevel */}
      <mesh position={[0, 0, 0.27]}>
        <torusGeometry args={[R_IN + 0.06, 0.022, 16, 160]} />
        <meshStandardMaterial color="#f1f2f4" metalness={1} roughness={0.06} envMapIntensity={1.6} />
      </mesh>
      {/* Coral range line */}
      <mesh position={[0, 0, 0.12]}>
        <torusGeometry args={[R_OUT + 0.004, 0.012, 8, 160]} />
        <meshStandardMaterial color="#ffae8a" emissive="#ffae8a" emissiveIntensity={0.6} roughness={0.4} />
      </mesh>
      {/* Knurled focus ring: turns with focus */}
      <group ref={ring}>
        <instancedMesh ref={ridges} args={[undefined, undefined, RIDGES]}>
          <boxGeometry args={[0.03, 0.05, 0.36]} />
          <meshStandardMaterial color="#0d0e10" roughness={0.75} metalness={0.2} />
        </instancedMesh>
      </group>
      {/* The glass element: a flattened sphere reads as a curved, biconvex lens. */}
      <mesh scale={[R_IN + 0.01, R_IN + 0.01, 0.3]} position={[0, 0, 0.02]}>
        <sphereGeometry args={[1, 96, 64]} />
        <Glass quality={quality} thickness={0.9} ior={1.6} tint="#ffd9cf" />
      </mesh>
      {/* Coated-glass sheen: a very faint iridescent shell over the front */}
      <mesh scale={[R_IN + 0.012, R_IN + 0.012, 0.305]} position={[0, 0, 0.022]}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshPhysicalMaterial transparent opacity={0.12} roughness={0} metalness={0} iridescence={1} iridescenceIOR={1.3} iridescenceThicknessMinimum={200} iridescenceThicknessMaximum={600} envMapIntensity={2} depthWrite={false} side={THREE.FrontSide} />
      </mesh>
      {/* Inside of the lens: a matt black tube with two baffle rings, so you look "into" a camera */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.75]}>
        <cylinderGeometry args={[R_IN - 0.005, R_IN * 0.55, 0.9, 96, 1, true]} />
        <meshStandardMaterial color="#060607" roughness={0.9} metalness={0} side={THREE.BackSide} />
      </mesh>
      {[-0.42, -0.78].map((z, i) => (
        <mesh key={z} position={[0, 0, z]}>
          <torusGeometry args={[R_IN * (0.82 - i * 0.14), 0.02, 12, 120]} />
          <meshStandardMaterial color="#1a1b1f" metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
      {/* A small rear glass element */}
      <mesh scale={[R_IN * 0.5, R_IN * 0.5, 0.12]} position={[0, 0, -0.6]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshPhysicalMaterial transmission={1} roughness={0.02} thickness={0.3} ior={1.7} iridescence={0.8} iridescenceIOR={1.3} envMapIntensity={2} />
      </mesh>
      {/* Warm light at the back of the tube: what the glass magnifies */}
      <mesh position={[0, 0, -1.15]}>
        <circleGeometry args={[0.24, 48]} />
        <meshBasicMaterial ref={glow} toneMapped={false} />
      </mesh>
      <Glow color="#ff7a52" position={[0, 0, -1.1]} scale={1.5} opacity={0.9} />
      <pointLight ref={light} position={[0, 0, -0.6]} color="#ffae8a" distance={5} decay={2} />
    </group>
  );
}
