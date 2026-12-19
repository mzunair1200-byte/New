/**
 * The scroll-driven landing scene.
 *
 * Plain-English version: the three models sit together on a dark studio
 * floor. As you scroll, a virtual camera glides from a wide shot to each
 * model in turn (Tech, then Media, then Events) and back out again. Each
 * model also reacts: the laptop lid opens, the lens focus ring turns, the
 * stage lights come up on the mirror ball.
 *
 * Mechanics: the page writes scroll progress (0..1) into `progress.current`.
 * Every frame we work out where the camera should be for that progress by
 * blending between "stops", then ease the real camera toward it. No React
 * re-renders happen while scrolling.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Float, MeshReflectorMaterial, PerformanceMonitor } from '@react-three/drei';
import { Suspense, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Effects } from './Effects';
import { Loader } from './Loader';
import { Camera } from './models/Camera';
import { Laptop } from './models/Laptop';
import { MirrorBall } from './models/MirrorBall';
import { Replaceable } from './models/Replaceable';
import { type Quality } from './quality';
import { Studio } from './Studio';

const FOV = 32;
const BG = '#07080b';

/** Where each model sits in the world. */
const OBJ = {
  tech: { pos: new THREE.Vector3(-2.3, -0.55, 0.3), radius: 1.45 },
  media: { pos: new THREE.Vector3(0.3, 0.12, 1.0), radius: 0.95 },
  events: { pos: new THREE.Vector3(2.55, 0.95, -0.6), radius: 1.15 },
  all: { pos: new THREE.Vector3(0.15, 0.15, 0.2), radius: 3.3 },
};

type Fit = { fill: number; shiftX: number; shiftY: number };
interface Shot {
  center: THREE.Vector3;
  radius: number;
  dir: THREE.Vector3;
  wide: Fit; // landscape screens: text on the left, subject on the right
  tall: Fit; // portrait screens: text at the bottom, subject on top
}

const UP = new THREE.Vector3(0, 1, 0);

/** Camera position and look-at point that frame a subject for the given screen shape. */
function frame(shot: Shot, aspect: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
  const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const wide = aspect >= 1;
  const fit = wide ? shot.wide : shot.tall;
  const halfWByDist = t * aspect;
  // Distance so the subject fills `fill` of the half-width (or half-height on wide screens, whichever is tighter).
  const dist = Math.max(shot.radius / (halfWByDist * fit.fill), shot.radius / (t * Math.min(0.9, fit.fill * 1.6)));
  const dir = shot.dir.clone().normalize();
  const forward = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, UP).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  outTarget
    .copy(shot.center)
    .addScaledVector(right, -fit.shiftX * dist * halfWByDist)
    .addScaledVector(up, -fit.shiftY * dist * t);
  outPos.copy(outTarget).addScaledVector(dir, dist);
}

const focusFit = { wide: { fill: 0.36, shiftX: 0.36, shiftY: 0 }, tall: { fill: 0.72, shiftX: 0, shiftY: 0.3 } };

const SHOTS: Record<string, Shot> = {
  intro: { center: OBJ.all.pos, radius: OBJ.all.radius, dir: new THREE.Vector3(0.12, 0.22, 1), wide: { fill: 0.5, shiftX: 0.48, shiftY: 0 }, tall: { fill: 0.95, shiftX: 0, shiftY: 0.3 } },
  tech: { center: OBJ.tech.pos, radius: OBJ.tech.radius, dir: new THREE.Vector3(0.3, 0.6, 1), ...focusFit },
  media: { center: OBJ.media.pos, radius: OBJ.media.radius, dir: new THREE.Vector3(-0.5, 0.12, 1), ...focusFit },
  events: { center: OBJ.events.pos, radius: OBJ.events.radius, dir: new THREE.Vector3(0.15, -0.2, 1), ...focusFit },
  outro: { center: OBJ.all.pos, radius: OBJ.all.radius, dir: new THREE.Vector3(-0.12, 0.2, 1), wide: { fill: 0.62, shiftX: 0, shiftY: -0.22 }, tall: { fill: 0.95, shiftX: 0, shiftY: 0.3 } },
};

/** Scroll stops: [progress, shot]. Between two stops the camera blends smoothly. */
const STOPS: [number, keyof typeof SHOTS][] = [
  [0, 'intro'],
  [0.12, 'intro'],
  [0.22, 'tech'],
  [0.38, 'tech'],
  [0.46, 'media'],
  [0.58, 'media'],
  [0.66, 'events'],
  [0.8, 'events'],
  [0.88, 'outro'],
  [1, 'outro'],
];

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function CameraRig({ progress, parallax }: { progress: MutableRefObject<number>; parallax: boolean }) {
  const { camera, size, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  const tmp = useMemo(
    () => ({ pa: new THREE.Vector3(), ta: new THREE.Vector3(), pb: new THREE.Vector3(), tb: new THREE.Vector3(), pos: new THREE.Vector3(), tgt: new THREE.Vector3() }),
    [],
  );
  const first = useRef(true);

  useFrame((_, dt) => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    const aspect = size.width / size.height;
    let i = 0;
    while (i < STOPS.length - 2 && p > STOPS[i + 1][0]) i++;
    const [p0, s0] = STOPS[i];
    const [p1, s1] = STOPS[i + 1];
    frame(SHOTS[s0], aspect, tmp.pa, tmp.ta);
    frame(SHOTS[s1], aspect, tmp.pb, tmp.tb);
    const k = smooth(p0, p1, p);
    tmp.pos.lerpVectors(tmp.pa, tmp.pb, k);
    tmp.tgt.lerpVectors(tmp.ta, tmp.tb, k);
    if (parallax) {
      tmp.pos.x += pointer.x * 0.35;
      tmp.pos.y += pointer.y * 0.2;
    }
    if (first.current) {
      camera.position.copy(tmp.pos);
      look.current.copy(tmp.tgt);
      first.current = false;
    }
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tmp.pos.x, 3.2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, tmp.pos.y, 3.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tmp.pos.z, 3.2, dt);
    look.current.x = THREE.MathUtils.damp(look.current.x, tmp.tgt.x, 3.2, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, tmp.tgt.y, 3.2, dt);
    look.current.z = THREE.MathUtils.damp(look.current.z, tmp.tgt.z, 3.2, dt);
    camera.lookAt(look.current);
  });
  return null;
}

/** Places the models and drives their animations from scroll progress (no re-renders). */
function Models({ progress, quality }: { progress: MutableRefObject<number>; quality: Quality }) {
  const open = useRef(0);
  const focus = useRef(0);
  const lights = useRef(0.35);
  useFrame(() => {
    const p = progress.current;
    open.current = smooth(0.12, 0.26, p);
    focus.current = smooth(0.42, 0.56, p);
    lights.current = 0.35 + 0.65 * smooth(0.6, 0.7, p);
  });
  return (
    <>
      <group position={OBJ.tech.pos} rotation={[0, 0.55, 0]} scale={0.78}>
        <Float speed={1.1} rotationIntensity={0.15} floatIntensity={0.35}>
          <Replaceable id="tech">
            <Laptop openRef={open} />
          </Replaceable>
        </Float>
      </group>
      <group position={OBJ.media.pos} rotation={[0.05, -0.38, 0]} scale={0.62}>
        <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.6}>
          <Replaceable id="media">
            <Camera focusRef={focus} />
          </Replaceable>
        </Float>
      </group>
      <group position={OBJ.events.pos} scale={0.82}>
        <Replaceable id="events">
          <MirrorBall lightsRef={lights} dense={quality === 'high'} />
        </Replaceable>
      </group>
    </>
  );
}

function Floor({ quality }: { quality: Quality }) {
  if (quality === 'low') {
    return <ContactShadows position={[0, -1.25, 0]} opacity={0.55} scale={16} blur={2.6} far={3.5} resolution={256} frames={1} color="#000000" />;
  }
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]}>
        <planeGeometry args={[60, 60]} />
        <MeshReflectorMaterial
          blur={[300, 90]}
          resolution={1024}
          mixBlur={1}
          mixStrength={26}
          roughness={1}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0b0c10"
          metalness={0.6}
        />
      </mesh>
      <ContactShadows position={[0, -1.29, 0]} opacity={0.6} scale={16} blur={2.2} far={3.5} resolution={512} color="#000000" />
    </>
  );
}

export default function StoryScene({ progress, paused, quality: initial }: { progress: MutableRefObject<number>; paused: boolean; quality: Quality }) {
  const [quality, setQuality] = useState<Quality>(initial);
  const high = quality === 'high';
  return (
    <>
      <Canvas
        dpr={high ? [1, 1.75] : [1, 1.25]}
        frameloop={paused ? 'never' : 'always'}
        camera={{ fov: FOV, position: [0, 1, 14], near: 0.1, far: 80 }}
        gl={{ antialias: !high, powerPreference: 'high-performance', alpha: false }}
        aria-hidden="true"
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 24, 60]} />
        <PerformanceMonitor onDecline={() => setQuality('low')} />
        <Suspense fallback={null}>
          <Studio intensity={0.9} />
          <Models progress={progress} quality={quality} />
          <Floor quality={quality} />
          {high && <Effects />}
        </Suspense>
        <CameraRig progress={progress} parallax={high} />
      </Canvas>
      <Loader />
    </>
  );
}
