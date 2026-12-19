/**
 * The scroll-driven landing scene.
 *
 * Plain-English version: two pieces of glass float in a dark studio, a glass
 * block for Tech and a camera lens for Media, in front of giant serif words
 * that the glass bends and magnifies. As you scroll, a virtual camera glides
 * from the wide shot to the block (its data cubes snap into a grid), then to
 * the lens (the focus ring turns, the light behind it warms up), then pulls
 * back while the two objects drift together and overlap, like the logo.
 *
 * Mechanics: the page writes scroll progress (0..1) into `progress.current`.
 * Every frame we work out where the camera should be for that progress by
 * blending between "stops", then ease the real camera toward it. No React
 * re-renders happen while scrolling.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Suspense, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { BigWord, Dust, Glow } from './Backdrop';
import { Effects } from './Effects';
import { BG, StudioLights } from './Glass';
import { Loader } from './Loader';
import { GlassCube } from './models/GlassCube';
import { Lens } from './models/Lens';
import { Replaceable } from './models/Replaceable';
import { type Quality } from './quality';

const FOV = 30;

/** Where each object rests, and where it drifts to for the "together" shot. */
const POS = {
  tech: new THREE.Vector3(-1.65, 0, 0),
  techTogether: new THREE.Vector3(-0.5, 0.34, -0.35),
  media: new THREE.Vector3(1.7, 0.02, 0.3),
  mediaTogether: new THREE.Vector3(0.56, -0.3, 0.45),
};

type Fit = { fill: number; shiftX: number; shiftY: number };
interface Shot {
  center: THREE.Vector3;
  radius: number;
  dir: THREE.Vector3;
  wide: Fit; // landscape screens
  tall: Fit; // portrait screens: text at the bottom, subject on top
}

const UP = new THREE.Vector3(0, 1, 0);

/** Camera position and look-at point that frame a subject for the given screen shape. */
function frame(shot: Shot, aspect: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
  const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const fit = aspect >= 1 ? shot.wide : shot.tall;
  const halfWByDist = t * aspect;
  // Distance so the subject fills `fill` of the half-width (or of the height, whichever is tighter).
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

const focusFit = { wide: { fill: 0.4, shiftX: 0.38, shiftY: 0 }, tall: { fill: 0.74, shiftX: 0, shiftY: 0.34 } };

const SHOTS: Record<string, Shot> = {
  intro: { center: new THREE.Vector3(0.05, 0, 0), radius: 2.9, dir: new THREE.Vector3(0, 0.06, 1), wide: { fill: 0.74, shiftX: 0, shiftY: 0.2 }, tall: { fill: 0.9, shiftX: 0, shiftY: 0.36 } },
  tech: { center: POS.tech, radius: 1.3, dir: new THREE.Vector3(0.4, 0.28, 1), ...focusFit },
  media: { center: POS.media, radius: 1.3, dir: new THREE.Vector3(-0.32, 0.08, 1), ...focusFit },
  outro: { center: new THREE.Vector3(0, 0, 0), radius: 1.9, dir: new THREE.Vector3(0.06, 0.1, 1), wide: { fill: 0.5, shiftX: 0, shiftY: -0.24 }, tall: { fill: 0.9, shiftX: 0, shiftY: 0.34 } },
};

/** Scroll stops: [progress, shot]. Between two stops the camera blends smoothly. */
const STOPS: [number, keyof typeof SHOTS][] = [
  [0, 'intro'],
  [0.13, 'intro'],
  [0.27, 'tech'],
  [0.46, 'tech'],
  [0.57, 'media'],
  [0.75, 'media'],
  [0.87, 'outro'],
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
      tmp.pos.x += pointer.x * 0.3;
      tmp.pos.y += pointer.y * 0.18;
    }
    if (first.current) {
      camera.position.copy(tmp.pos);
      look.current.copy(tmp.tgt);
      first.current = false;
    }
    const d = (a: number, b: number) => THREE.MathUtils.damp(a, b, 3, dt);
    camera.position.set(d(camera.position.x, tmp.pos.x), d(camera.position.y, tmp.pos.y), d(camera.position.z, tmp.pos.z));
    look.current.set(d(look.current.x, tmp.tgt.x), d(look.current.y, tmp.tgt.y), d(look.current.z, tmp.tgt.z));
    camera.lookAt(look.current);
  });
  return null;
}

/** Places the two objects and drives their animations from scroll progress (no re-renders). */
function Objects({ progress, quality, interactive }: { progress: MutableRefObject<number>; quality: Quality; interactive: boolean }) {
  const assemble = useRef(0);
  const focus = useRef(0);
  const tech = useRef<THREE.Group>(null);
  const techSpin = useRef<THREE.Group>(null);
  const media = useRef<THREE.Group>(null);
  const mediaTilt = useRef<THREE.Group>(null);
  const { pointer } = useThree();

  useFrame((state, dt) => {
    const p = progress.current;
    const t = state.clock.elapsedTime;
    assemble.current = smooth(0.12, 0.3, p);
    focus.current = smooth(0.48, 0.62, p);
    const merge = smooth(0.76, 0.9, p);
    const px = interactive ? pointer.x : 0;
    const py = interactive ? pointer.y : 0;

    if (tech.current) {
      tech.current.position.lerpVectors(POS.tech, POS.techTogether, merge);
      tech.current.position.y += Math.sin(t * 0.9) * 0.06;
    }
    if (techSpin.current) {
      // Slow turntable spin, with a little lean toward the pointer.
      techSpin.current.rotation.y = 0.65 + t * 0.12 + px * 0.25;
      techSpin.current.rotation.x = THREE.MathUtils.damp(techSpin.current.rotation.x, 0.42 - py * 0.2, 3, dt);
    }
    if (media.current) {
      media.current.position.lerpVectors(POS.media, POS.mediaTogether, merge);
      media.current.position.y += Math.sin(t * 0.8 + 1.5) * 0.07;
    }
    if (mediaTilt.current) {
      const yaw = THREE.MathUtils.lerp(-0.42, -0.18, merge) + px * 0.3 + Math.sin(t * 0.5) * 0.05;
      mediaTilt.current.rotation.y = THREE.MathUtils.damp(mediaTilt.current.rotation.y, yaw, 3, dt);
      mediaTilt.current.rotation.x = THREE.MathUtils.damp(mediaTilt.current.rotation.x, 0.08 - py * 0.2, 3, dt);
    }
  });

  return (
    <>
      <group ref={tech}>
        {/* A cobalt glow right behind the block, so the glass has colour to bend */}
        <Glow color="#3157ff" position={[0, 0, -1.5]} scale={4.5} opacity={0.5} />
        <group ref={techSpin}>
          <Replaceable id="tech">
            <GlassCube quality={quality} assembleRef={assemble} />
          </Replaceable>
        </group>
      </group>
      <group ref={media}>
        <group ref={mediaTilt}>
          <Replaceable id="media">
            <Lens quality={quality} focusRef={focus} />
          </Replaceable>
        </group>
      </group>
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
        camera={{ fov: FOV, position: [0, 0.5, 16], near: 0.1, far: 60 }}
        gl={{ antialias: !high, powerPreference: 'high-performance', alpha: false }}
        aria-hidden="true"
      >
        <color attach="background" args={[BG]} />
        <PerformanceMonitor onDecline={() => setQuality('low')} />
        <Suspense fallback={null}>
          <StudioLights />
          {/* Staggered like an editorial spread: Tech high on the left, Media low on the right */}
          <BigWord position={[-1.95, 0.72, -3.4]} size={2.5}>Tech</BigWord>
          <BigWord position={[2.15, -0.62, -3.4]} size={2.5}>Media</BigWord>
          <Glow color="#3157ff" position={[-1.7, 0, -2.6]} scale={7} opacity={0.35} />
          <Glow color="#ff5b3a" position={[1.8, 0, -2.6]} scale={7} opacity={0.4} />
          <Dust quality={quality} />
          <Objects progress={progress} quality={quality} interactive={high} />
          {high && <Effects />}
        </Suspense>
        <CameraRig progress={progress} parallax={high} />
      </Canvas>
      <Loader />
    </>
  );
}
