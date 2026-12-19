/**
 * Tech: a thick block of optical glass with a glowing "chip" of data inside.
 *
 * Plain-English version: the square is Tech's shape. Inside the glass sits a
 * 3 x 3 x 3 grid of small cobalt blocks, like bits in a processor. Light
 * pulses travel through them. As you scroll into the Tech chapter the blocks
 * pull together from a loose cloud into a tight, ordered grid: scattered ideas
 * becoming working software. The glass bends and splits the light behind it.
 *
 * Mechanics: one rounded box with the shared Glass material, and one
 * InstancedMesh (27 blocks, a single draw call). `assembleRef` (0..1) sets
 * how tight the grid is; it is read every frame, so scrolling never re-renders.
 */
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three-stdlib';
import { Glass } from '../Glass';
import { type Quality } from '../quality';

const SIZE = 1.7;
const N = 3;
const STEP = 0.32;
const VOXEL = 0.15;

const COBALT = new THREE.Color('#8f84ff'); // lavender (Tech) in the dusk palette
const HOT = new THREE.Color('#e4deff');

interface Props {
  quality: Quality;
  /** 0 = loose cloud, 1 = tight grid. Use a ref for scroll-driven scenes. */
  assembleRef?: MutableRefObject<number>;
  assemble?: number;
}

export function GlassCube({ quality, assembleRef, assemble = 1 }: Props) {
  const inner = useRef<THREE.InstancedMesh>(null);
  const core = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const geo = useMemo(() => new RoundedBoxGeometry(VOXEL, VOXEL, VOXEL, 2, 0.045), []);

  // Grid positions plus a random "loose" offset for each block.
  const cells = useMemo(() => {
    const out: { grid: THREE.Vector3; loose: THREE.Vector3; phase: number; spin: THREE.Euler }[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let x = 0; x < N; x++)
      for (let y = 0; y < N; y++)
        for (let z = 0; z < N; z++) {
          const grid = new THREE.Vector3(x - 1, y - 1, z - 1).multiplyScalar(STEP);
          const loose = grid.clone().multiplyScalar(1.55).add(new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(0.12));
          out.push({ grid, loose, phase: x * 0.7 + y * 1.3 + z * 0.4, spin: new THREE.Euler(rnd() * 1.2, rnd() * 1.2, rnd() * 1.2) });
        }
    return out;
  }, []);

  useFrame((state) => {
    const mesh = inner.current;
    if (!mesh) return;
    const a = THREE.MathUtils.clamp(assembleRef ? assembleRef.current : assemble, 0, 1);
    const k = a * a * (3 - 2 * a);
    const t = state.clock.elapsedTime;
    cells.forEach((c, i) => {
      dummy.position.lerpVectors(c.loose, c.grid, k);
      dummy.rotation.set(c.spin.x * (1 - k), c.spin.y * (1 - k), c.spin.z * (1 - k));
      dummy.scale.setScalar(0.82 + 0.18 * k);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      // A pulse of light runs diagonally through the grid.
      const pulse = Math.pow(Math.max(0, Math.sin(t * 1.6 - c.phase)), 10);
      color.copy(COBALT).multiplyScalar(1.1 + 0.8 * k).lerp(HOT, pulse * 0.7).multiplyScalar(1 + pulse * 2.2);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (core.current) core.current.rotation.y = t * 0.25;
  });

  return (
    <group>
      <RoundedBox args={[SIZE, SIZE, SIZE]} radius={0.24} smoothness={6} bevelSegments={6} creaseAngle={0.5}>
        <Glass quality={quality} thickness={0.28} ior={1.25} tint="#c9d4ff" />
      </RoundedBox>
      <group ref={core}>
        <instancedMesh ref={inner} args={[geo, undefined, N * N * N]}>
          {/* toneMapped off so the blocks glow past white and catch the bloom */}
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      </group>
      {/* Blue light spilling out of the block onto nearby surfaces */}
      <pointLight color="#9d93ff" intensity={6} distance={4} decay={2} />
    </group>
  );
}
