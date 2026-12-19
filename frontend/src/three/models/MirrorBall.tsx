/**
 * Events: a mirror ball under two stage spotlights, built in code.
 *
 * About a thousand small mirror tiles (one instanced mesh) are laid out in
 * rings over a sphere, each slightly tilted and tinted so they catch light
 * differently, the way real tiles do. Two volumetric spotlights (saffron and
 * coral) and drifting sparkles do the rest. `lights` (0..1) fades the beams.
 */
import { Sparkles, SpotLight } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Chrome, COLORS } from '../materials';

const R = 1;

function useTiles(tile: number) {
  return useMemo(() => {
    const out: { pos: THREE.Vector3; tilt: number; shade: number }[] = [];
    const rings = Math.floor((Math.PI * R) / (tile * 1.08));
    for (let i = 0; i < rings; i++) {
      const lat = -Math.PI / 2 + ((i + 0.5) / rings) * Math.PI;
      const ringR = Math.cos(lat) * R;
      const n = Math.max(1, Math.floor((2 * Math.PI * ringR) / (tile * 1.08)));
      for (let j = 0; j < n; j++) {
        const lon = ((j + (i % 2) * 0.5) / n) * Math.PI * 2;
        out.push({
          pos: new THREE.Vector3(ringR * Math.cos(lon), R * Math.sin(lat), ringR * Math.sin(lon)),
          tilt: (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 0.12,
          shade: 0.78 + (((Math.sin(i * 3.1 + j * 1.7) + 1) / 2) * 0.22),
        });
      }
    }
    return out;
  }, [tile]);
}

export function MirrorBall({ lights = 1, lightsRef, dense = true }: { lights?: number; lightsRef?: { current: number }; dense?: boolean }) {
  const ball = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tileSize = dense ? 0.082 : 0.12;
  const tiles = useTiles(tileSize);
  const geo = useMemo(() => new THREE.BoxGeometry(tileSize * 0.92, tileSize * 0.92, 0.018), [tileSize]);
  const level = useRef(lights);
  level.current = lights;
  const spotA = useRef<THREE.SpotLight>(null);
  const spotB = useRef<THREE.SpotLight>(null);
  // Spotlights aim at this point (the ball's centre), wherever the ball sits in the scene.
  const aim = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    if (spotA.current) spotA.current.target = aim;
    if (spotB.current) spotB.current.target = aim;
  }, [aim]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    tiles.forEach((t, i) => {
      dummy.position.copy(t.pos);
      dummy.lookAt(t.pos.clone().multiplyScalar(2));
      dummy.rotateX(t.tilt);
      dummy.rotateY(-t.tilt * 0.7);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, color.setScalar(t.shade));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [tiles]);

  useFrame((_, dt) => {
    if (ball.current) ball.current.rotation.y += dt * 0.25;
    const goal = THREE.MathUtils.clamp(lightsRef ? lightsRef.current : level.current, 0, 1);
    for (const s of [spotA.current, spotB.current]) {
      if (s) s.intensity = THREE.MathUtils.damp(s.intensity, 60 * goal + 8, 3, dt);
    }
  });

  return (
    <group>
      <primitive object={aim} />
      {/* hanging rod and cap */}
      <mesh position={[0, R + 0.9, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 1.8, 12]} />
        <Chrome />
      </mesh>
      <mesh position={[0, R + 0.02, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 0.12, 32]} />
        <Chrome />
      </mesh>

      <group ref={ball}>
        <mesh>
          <sphereGeometry args={[R * 0.985, 48, 32]} />
          <meshStandardMaterial color="#0c0d10" roughness={0.6} />
        </mesh>
        <instancedMesh ref={mesh} args={[geo, undefined, tiles.length]}>
          <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.07} envMapIntensity={1.7} />
        </instancedMesh>
      </group>

      <SpotLight
        ref={spotA}
        position={[-3.2, 3.6, 2.2]}
        color={COLORS.events}
        angle={0.32}
        penumbra={0.8}
        distance={9}
        attenuation={6.5}
        anglePower={4}
        intensity={30}
        opacity={0.55}
      />
      <SpotLight
        ref={spotB}
        position={[3.0, 3.4, 1.4]}
        color={COLORS.media}
        angle={0.28}
        penumbra={0.9}
        distance={9}
        attenuation={6}
        anglePower={4}
        intensity={30}
        opacity={0.4}
      />
      <Sparkles count={dense ? 60 : 24} scale={[4.5, 3.5, 4.5]} size={2.2} speed={0.25} opacity={0.8} color="#fff4d1" />
    </group>
  );
}
