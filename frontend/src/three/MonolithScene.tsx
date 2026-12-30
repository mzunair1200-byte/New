/**
 * KODE opening, authored in Blender (scripts/create_monolith.py).
 * The exact same meshes form both the rendered fallback and the live scene.
 * No external model, texture or HDRI requests.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { asset, type Quality } from './quality';
import { cameraProgress } from './spatialTimeline';
import { createExhibitProjector, makeExhibitPlanes } from './spatialProjection';

const MODEL = asset('models/kode-monolith.glb');
// Start the embedded model request as soon as this lazy chunk evaluates,
// rather than waiting for Canvas and its first React render.
useGLTF.preload(MODEL);
type RenderRequest = MutableRefObject<(() => void) | null>;

type Vec = [number, number, number];
type CameraPath = { positions: Vec[]; looks: Vec[] };

const WIDE: CameraPath = {
  positions: [[-1.9, 3.25, 20], [-0.8, 3.1, 13.5], [2.2, 3.2, 8], [2.55, 3.3, 1.5], [1.65, 4.0, -13]],
  looks: [[-1.9, 3.7, 0], [0.8, 3.7, 0], [2.35, 3.5, -2], [2.4, 3.8, -12], [1.65, 5, -20]],
};
const TALL: CameraPath = {
  positions: [[3.6, 3.4, 28], [3.6, 3.0, 17], [2.4, 3.2, 8], [2.55, 3.3, 1.5], [1.65, 4.0, -13]],
  looks: [[3.6, 1.35, 0], [3.2, 2.7, 0], [2.35, 3.5, -2], [2.4, 3.8, -12], [1.65, 5, -20]],
};

function curves(path: CameraPath) {
  const from = (points: Vec[]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return { position: from(path.positions), look: from(path.looks) };
}

function MonolithWorld({ progress, high, paused, renderRequest, spatialSurface }: {
  progress: MutableRefObject<number>;
  high: boolean;
  paused: boolean;
  renderRequest: RenderRequest;
  spatialSurface?: MutableRefObject<HTMLDivElement | null>;
}) {
  const { scene } = useGLTF(MODEL);
  const { camera, size, gl, invalidate } = useThree();
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((object) => {
      if (object instanceof THREE.Mesh) object.receiveShadow = true;
    });
    return copy;
  }, [scene]);

  const joints = useMemo(() => {
    const specs = [
      { name: 'Spine', shift: new THREE.Vector3(-1.9, 0, 0.15), turn: -0.08 },
      { name: 'Upper', shift: new THREE.Vector3(2.0, 0.8, -0.25), turn: -0.19 },
      { name: 'Lower', shift: new THREE.Vector3(2.0, 0.12, 0.25), turn: 0.16 },
    ];
    return specs.map(({ name, shift, turn }) => {
      const node = model.getObjectByName(name);
      if (!node) throw new Error(`KODE model is missing ${name}`);
      node.traverse((object) => {
        if (object instanceof THREE.Mesh) object.castShadow = true;
      });
      return { node, origin: node.position.clone(), initialY: node.rotation.y, shift, turn };
    });
  }, [model]);

  const path = useMemo(() => ({ wide: curves(WIDE), tall: curves(TALL) }), []);
  const position = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const lastSeparation = useRef(-1);
  const track = size.width / Math.max(1, size.height) >= 1 ? path.wide : path.tall;
  const planes = useMemo(() => spatialSurface ? makeExhibitPlanes(track, size.width, size.height) : [],
    [spatialSurface, track, size.width, size.height]);
  const projectExhibits = useMemo(createExhibitProjector, []);

  // Only render when the hero's progress changes, or after returning into
  // view. Registration happens inside Canvas, so invalidation uses the
  // correct R3F context and doesn't outlive it.
  useEffect(() => {
    if (paused) return;
    const wake = () => invalidate();
    renderRequest.current = wake;
    invalidate();
    return () => {
      if (renderRequest.current === wake) renderRequest.current = null;
    };
  }, [paused, renderRequest, invalidate]);

  // Lenis already smooths desktop scrolling, and touch scrolling is native.
  // Read the current progress directly rather than damping it a second time.
  // Both camera and slabs still share exactly the same progress signal.
  useFrame(() => {
    const scroll = THREE.MathUtils.clamp(progress.current, 0, 1);
    const p = spatialSurface ? cameraProgress(scroll) : scroll;
    const separation = THREE.MathUtils.smoothstep(p, 0.18, 0.62);
    if (separation !== lastSeparation.current) {
      for (const joint of joints) {
        joint.node.position.copy(joint.origin).addScaledVector(joint.shift, separation);
        joint.node.rotation.y = joint.initialY + joint.turn * separation;
      }
      // Camera movement alone does not change the directional-light shadow.
      // Refresh the shadow map only when a slab actually moves.
      gl.shadowMap.needsUpdate = true;
      lastSeparation.current = separation;
    }
    track.position.getPoint(p, position);
    track.look.getPoint(p, target);
    camera.position.copy(position);
    camera.lookAt(target);
    if (spatialSurface?.current) {
      camera.updateMatrixWorld(true);
      projectExhibits(spatialSurface.current, planes, camera, size.width, size.height, scroll);
    }
  });

  const lightTarget = useMemo(() => {
    const object = new THREE.Object3D();
    object.position.set(3.4, 3.3, 0);
    return object;
  }, []);

  return (
    <>
      <color attach="background" args={['#0c0c0c']} />
      <fog attach="fog" args={['#171410', 35, 75]} />
      <hemisphereLight args={['#d7deee', '#29231e', 0.8]} />
      <ambientLight intensity={0.23} />
      <primitive object={lightTarget} />
      <directionalLight
        color="#dce6ff"
        position={[-6, 10, 12]}
        target={lightTarget}
        intensity={2}
        castShadow
        shadow-mapSize={high ? [1024, 1024] : [512, 512]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={0.5}
        shadow-camera-far={45}
        shadow-normalBias={0.035}
        shadow-bias={-0.00025}
      />
      <spotLight color="#ff9950" position={[9, 8, -5]} target={lightTarget}
        intensity={300} angle={0.75} penumbra={0.8} decay={2} distance={35} />
      <pointLight color="#ffad60" position={[1.65, 5, -12]} intensity={420} decay={2} distance={27} />
      <directionalLight color="#fff1df" position={[5, 5, 12]} intensity={0.4} />
      <Environment resolution={32} frames={1} environmentIntensity={0.35}>
        <Lightformer form="rect" intensity={1.8} color="#f1f4ff" position={[-5, 9, 8]} scale={[12, 8, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#ff9950" position={[7, 5, -6]} scale={[7, 10, 1]} />
      </Environment>
      <primitive object={model} />
    </>
  );
}

/** Schedule and finish three main-canvas frames even in demand mode. The
 * callback on the next RAF is later than the third frame's render submission,
 * so the curtain can't lift simply because the GLB has loaded. */
function DemandReady({ onReady }: { onReady?: () => void }) {
  const invalidate = useThree((state) => state.invalidate);
  const remaining = useRef(3);
  const signal = useRef(0);
  useEffect(() => {
    invalidate();
    return () => {
      if (signal.current) {
        cancelAnimationFrame(signal.current);
        signal.current = 0;
        // If Strict Mode/Suspense replays this effect before the callback,
        // allow the next committed frame to signal readiness again.
        remaining.current = 1;
      }
    };
  }, [invalidate]);

  useFrame(() => {
    if (remaining.current <= 0) return;
    remaining.current -= 1;
    if (remaining.current > 0) {
      invalidate();
    } else {
      signal.current = requestAnimationFrame(() => {
        signal.current = 0;
        onReady?.();
      });
    }
  });
  return null;
}

export default function MonolithScene({
  progress, paused, quality, onReady, renderRequest, spatialSurface,
}: {
  progress: MutableRefObject<number>;
  paused: boolean;
  quality: Quality;
  onReady?: () => void;
  renderRequest: RenderRequest;
  spatialSurface?: MutableRefObject<HTMLDivElement | null>;
}) {
  const high = quality === 'high';
  return (
    <Canvas
      shadows
      // Avoid full Retina-sized framebuffers and high-res shadow maps. We
      // retain the same material, light placement and camera composition.
      dpr={high ? [1, 1.15] : 1}
      frameloop={paused ? 'never' : 'demand'}
      camera={{ fov: 38, position: [-1.9, 3.25, 20], near: 0.1, far: 100 }}
      gl={{ antialias: high, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
      }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <MonolithWorld progress={progress} high={high} paused={paused} renderRequest={renderRequest} spatialSurface={spatialSurface} />
        <DemandReady onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
