/**
 * The landing hero: a round portal cut into a concrete wall, a sunset sky
 * behind it, and one person standing on the steps looking through.
 *
 * Plain-English version: it's a stage set. A tall wall with a circular hole,
 * a painted sky far behind it, a low sun shining through the hole so a pool
 * of warm light (and the person's long shadow) lands on the polished floor in
 * front. As you scroll, the camera walks toward the portal and through it,
 * which is the page's way of saying "step into what's next".
 *
 * Mechanics:
 * - Wall: a rectangle Shape with a circular hole, extruded, with a generated
 *   concrete texture. It casts shadows, so the sun only gets through the hole.
 * - Sky: one big plane with a small shader (gradient, sun glow, drifting
 *   noise clouds). Cheap, and it never needs a download.
 * - Floor: a reflective material on "high" quality, plain glossy on "low".
 * - Camera: scroll progress (0..1) is written into `progress.current` by the
 *   page; each frame we blend between camera stops. No React re-renders.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { Suspense, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Dust } from './Backdrop';
import { type Quality } from './quality';
import { ReadySignal } from './ReadySignal';

/** Where the portal sits: right of centre on wide screens, so the headline has room on the left. */
const PORTAL = { x: 2.4, y: 3.5, r: 3.1 };
const WALL = { w: 40, h: 16, depth: 1.4, z: 0 };
const DUSK = '#0c0f18';

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */

/** Cast-concrete look: soft blotches plus fine grain, drawn once into a canvas. */
function useConcreteTexture() {
  return useMemo(() => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    if (!g) return tex;
    g.fillStyle = '#8a8b92';
    g.fillRect(0, 0, size, size);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // large soft blotches
    for (let i = 0; i < 90; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = 20 + rnd() * 90;
      const shade = Math.floor(118 + rnd() * 40);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      // eased falloff so blotches have no hard rim
      for (const [t, k] of [[0, 1], [0.3, 0.55], [0.55, 0.25], [0.8, 0.07], [1, 0]]) {
        grad.addColorStop(t, `rgba(${shade},${shade},${shade + 6},${(0.22 * k).toFixed(3)})`);
      }
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // fine grain and tiny pores
    const img = g.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rnd() - 0.5) * 12;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(40,40,46,0.5)';
    for (let i = 0; i < 700; i++) g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    // faint horizontal formwork lines, like poured concrete panels
    g.strokeStyle = 'rgba(60,60,68,0.18)';
    for (let y = 64; y < size; y += 128) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(size, y);
      g.stroke();
    }
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1); // one 512px tile per ~7 m of wall: big, calm blotches, not a fabric pattern
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);
}

/* ------------------------------------------------------------------ */
/* Sky                                                                 */
/* ------------------------------------------------------------------ */

const skyVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Gradient from dusky lavender down to a peach horizon, a glowing sun, and
// layered value-noise clouds lit warmer on the side facing the sun.
const skyFragment = /* glsl */ `
  uniform float uTime;
  uniform vec2 uSun;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float h = uv.y;
    vec3 top = vec3(0.12, 0.12, 0.26);
    vec3 mid = vec3(0.42, 0.30, 0.52);
    vec3 low = vec3(0.92, 0.46, 0.42);
    vec3 horizon = vec3(1.0, 0.62, 0.38);
    vec3 col = mix(horizon, low, smoothstep(0.16, 0.24, h));
    col = mix(col, mid, smoothstep(0.24, 0.42, h));
    col = mix(col, top, smoothstep(0.42, 0.85, h));

    // sun
    vec2 d = (uv - uSun) * vec2(2.0, 1.0);
    float dist = length(d);
    col += vec3(1.0, 0.80, 0.58) * exp(-dist * 9.0) * 1.2;
    col += vec3(1.0, 0.52, 0.32) * exp(-dist * 2.6) * 0.25;
    col = mix(col, vec3(1.6, 1.4, 1.15), smoothstep(0.028, 0.018, dist));

    // clouds: stretched sideways, drifting slowly, thinner near the horizon
    vec2 cp = vec2(uv.x * 9.0 + uTime * 0.012, uv.y * 22.0);
    float c = fbm(cp + 1.5 * fbm(cp * 0.5 + uTime * 0.02));
    float band = smoothstep(0.19, 0.27, h) * (1.0 - smoothstep(0.7, 0.9, h));
    float cloud = smoothstep(0.42, 0.72, c) * band;
    // clouds: dark lavender undersides, peach where the sun catches them
    vec3 shade = vec3(0.30, 0.27, 0.42);
    vec3 lit = mix(shade, vec3(1.0, 0.8, 0.66), clamp(exp(-dist * 2.2) + smoothstep(0.55, 0.85, c) * 0.35, 0.0, 1.0));
    col = mix(col, lit, cloud);

    // Keep the sky below white so tone mapping doesn't bleach the sunset colours.
    gl_FragColor = vec4(col * 0.62, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Sky() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSun: { value: new THREE.Vector2(0.548, 0.215) } }), []);
  useFrame((_, dt) => {
    if (mat.current) mat.current.uniforms.uTime.value += dt;
  });
  return (
    <mesh position={[PORTAL.x, 20, -60]} scale={[200, 60, 1]}>
      <planeGeometry />
      <shaderMaterial ref={mat} vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={uniforms} depthWrite={false} fog={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Architecture                                                        */
/* ------------------------------------------------------------------ */

function Wall({ shadows }: { shadows: boolean }) {
  const map = useConcreteTexture();
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const hw = WALL.w / 2;
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, WALL.h);
    s.lineTo(-hw, WALL.h);
    s.lineTo(-hw, 0);
    const hole = new THREE.Path();
    hole.absarc(PORTAL.x, PORTAL.y, PORTAL.r, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: WALL.depth, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 160 });
    g.translate(0, 0, -WALL.depth / 2);
    // Extrude UVs are in world units; scale them down so the texture repeat reads well.
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7, uv.getY(i) / 7);
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, WALL.z]} castShadow={shadows} receiveShadow={shadows}>
      <meshStandardMaterial map={map} bumpMap={map} bumpScale={0.18} color="#b3b2b9" roughness={0.92} metalness={0} />
    </mesh>
  );
}

/** A thin warm line of light around the inside edge of the portal. */
function PortalRim() {
  return (
    <mesh position={[PORTAL.x, PORTAL.y, WALL.depth / 2 + 0.01]}>
      <torusGeometry args={[PORTAL.r - 0.02, 0.018, 12, 220]} />
      <meshBasicMaterial color={[2.2, 1.6, 1.15]} toneMapped={false} />
    </mesh>
  );
}

/** Wide, shallow steps up to the portal. */
function Steps({ shadows }: { shadows: boolean }) {
  const steps = [
    { w: 7.4, d: 2.6, h: 0.14 },
    { w: 6.6, d: 2.0, h: 0.28 },
    { w: 5.8, d: 1.4, h: 0.42 },
  ];
  return (
    <group position={[PORTAL.x, 0, WALL.depth / 2]}>
      {steps.map((s, i) => (
        <mesh key={i} position={[0, s.h / 2, s.d / 2]} castShadow={shadows} receiveShadow={shadows}>
          <boxGeometry args={[s.w, s.h, s.d]} />
          <meshStandardMaterial color="#7d7e86" roughness={0.7} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

/** A tall angled slab on the left, catching the warm light on its edge (like the reference's sweeping wall). */
function Fin({ shadows }: { shadows: boolean }) {
  return (
    <mesh position={[-9.5, 7, 4]} rotation={[0, 0.95, 0.12]} castShadow={shadows} receiveShadow={shadows}>
      <boxGeometry args={[0.5, 18, 10]} />
      <meshStandardMaterial color="#9a9ba3" roughness={0.85} />
    </mesh>
  );
}

/** A lone figure in a long coat, back to the camera, looking through the portal. Built from simple shapes. */
function Figure({ shadows }: { shadows: boolean }) {
  const mat = <meshStandardMaterial color="#101014" roughness={0.85} />;
  return (
    <group position={[PORTAL.x - 0.15, 0.42, WALL.depth / 2 + 0.8]} scale={1.02}>
      {/* legs */}
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} castShadow={shadows}>
          <capsuleGeometry args={[0.075, 0.7, 4, 10]} />
          {mat}
        </mesh>
      ))}
      {/* long coat: a tapered cylinder */}
      <mesh position={[0, 1.08, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.2, 0.29, 0.95, 20]} />
        {mat}
      </mesh>
      {/* shoulders and chest */}
      <mesh position={[0, 1.5, 0]} scale={[1, 0.7, 0.75]} castShadow={shadows}>
        <sphereGeometry args={[0.25, 20, 14]} />
        {mat}
      </mesh>
      {/* arms */}
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 1.18, 0]} rotation={[0, 0, x > 0 ? 0.08 : -0.08]} castShadow={shadows}>
          <capsuleGeometry args={[0.065, 0.62, 4, 10]} />
          {mat}
        </mesh>
      ))}
      {/* neck and head */}
      <mesh position={[0, 1.67, 0]} castShadow={shadows}>
        <cylinderGeometry args={[0.055, 0.06, 0.1, 10]} />
        {mat}
      </mesh>
      <mesh position={[0, 1.81, 0]} scale={[0.9, 1.05, 0.95]} castShadow={shadows}>
        <sphereGeometry args={[0.11, 20, 14]} />
        {mat}
      </mesh>
    </group>
  );
}

function Floor({ quality }: { quality: Quality }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      {quality === 'high' ? (
        <MeshReflectorMaterial
          blur={[400, 120]}
          resolution={1024}
          mixBlur={1}
          mixStrength={18}
          roughness={0.9}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          color="#3e3f48"
          metalness={0.5}
        />
      ) : (
        <meshStandardMaterial color="#45464f" roughness={0.45} metalness={0.3} />
      )}
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Lighting                                                            */
/* ------------------------------------------------------------------ */

function Lights({ shadows, high }: { shadows: boolean; high: boolean }) {
  // The sun sits far behind the wall, low, slightly right; it shines toward the camera.
  const sunPos = useMemo(() => new THREE.Vector3(PORTAL.x + 3, PORTAL.y + 2.6, -40), []);
  // A light's target has to live in the scene so its position is kept up to date.
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(PORTAL.x - 1, 0, 8);
    return o;
  }, []);
  return (
    <>
      <hemisphereLight args={['#b9a9c4', '#3a3036', 0.9]} />
      <primitive object={target} />
      <directionalLight
        position={sunPos}
        target={target}
        intensity={3.4}
        color="#ffc79c"
        castShadow={shadows}
        shadow-mapSize={high ? [2048, 2048] : [1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={80}
      />
      {/* soft cool fill from the camera side so the wall face isn't black */}
      <directionalLight position={[-6, 8, 18]} intensity={0.55} color="#d6c8ff" />
      {/* reflections for the floor and steps: a dusk sky made of light panels */}
      <Environment resolution={128} frames={1} environmentIntensity={0.45}>
        <color attach="background" args={['#1b1d2b']} />
        <Lightformer form="rect" intensity={2.5} color="#ffbe98" position={[2, 2, -12]} scale={[20, 4, 1]} />
        <Lightformer form="rect" intensity={1} color="#a7a6ff" position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */

type Stop = { p: number; pos: [number, number, number]; look: [number, number, number] };

/** Wide screens: start wide and left of the portal, walk toward it, then through. */
const WIDE: Stop[] = [
  { p: 0, pos: [-0.6, 1.9, 16], look: [0.6, 3.1, 0] },
  { p: 0.45, pos: [1.4, 2.4, 9], look: [2.1, 3.3, 0] },
  { p: 0.8, pos: [2.3, 3.1, 3.2], look: [2.4, 3.3, -10] },
  { p: 1, pos: [2.4, 3.3, -3.5], look: [2.4, 3.1, -30] },
];

/** Phones: the portal centred in the top half, then the same walk. */
const TALL: Stop[] = [
  { p: 0, pos: [2.4, 2.2, 21], look: [2.4, 1.2, 0] },
  { p: 0.45, pos: [2.4, 2.6, 12], look: [2.4, 2.4, 0] },
  { p: 0.8, pos: [2.4, 3.1, 4], look: [2.4, 3.3, -10] },
  { p: 1, pos: [2.4, 3.3, -3.5], look: [2.4, 3.1, -30] },
];

const ease = (t: number) => t * t * (3 - 2 * t);

function CameraRig({ progress, parallax }: { progress: MutableRefObject<number>; parallax: boolean }) {
  const { camera, size, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  const first = useRef(true);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  useFrame((_, dt) => {
    const stops = size.width / size.height >= 1 ? WIDE : TALL;
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    let i = 0;
    while (i < stops.length - 2 && p > stops[i + 1].p) i++;
    const s0 = stops[i];
    const s1 = stops[i + 1];
    const k = ease(THREE.MathUtils.clamp((p - s0.p) / (s1.p - s0.p), 0, 1));
    tmp.pos.lerpVectors(tmp.a.fromArray(s0.pos), tmp.b.fromArray(s1.pos), k);
    tmp.tgt.lerpVectors(tmp.a.fromArray(s0.look), tmp.b.fromArray(s1.look), k);
    if (parallax) {
      tmp.pos.x += pointer.x * 0.35 * (1 - p);
      tmp.pos.y += pointer.y * 0.18 * (1 - p);
    }
    if (first.current) {
      camera.position.copy(tmp.pos);
      look.current.copy(tmp.tgt);
      first.current = false;
    }
    const d = (a: number, b: number) => THREE.MathUtils.damp(a, b, 3.2, dt);
    camera.position.set(d(camera.position.x, tmp.pos.x), d(camera.position.y, tmp.pos.y), d(camera.position.z, tmp.pos.z));
    look.current.set(d(look.current.x, tmp.tgt.x), d(look.current.y, tmp.tgt.y), d(look.current.z, tmp.tgt.z));
    camera.lookAt(look.current);
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export function PortalWorld({ quality }: { quality: Quality }) {
  const high = quality === 'high';
  return (
    <>
      <color attach="background" args={[DUSK]} />
      <fog attach="fog" args={['#c79c95', 30, 110]} />
      <Lights shadows high={high} />
      <Sky />
      <Wall shadows />
      <PortalRim />
      <Steps shadows />
      <Fin shadows />
      <Figure shadows />
      <Floor quality={quality} />
      {/* dust drifting in the beam of light */}
      <group position={[PORTAL.x, 2.2, 3]}>
        <Dust quality={quality} />
      </group>
      {high && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.25} intensity={0.85} />
          <Vignette offset={0.3} darkness={0.55} />
          <Noise opacity={0.03} premultiply />
        </EffectComposer>
      )}
    </>
  );
}

export default function PortalScene({
  progress,
  paused,
  quality: initial,
  onReady,
}: {
  progress: MutableRefObject<number>;
  paused: boolean;
  quality: Quality;
  onReady?: () => void;
}) {
  const [quality, setQuality] = useState<Quality>(initial);
  const high = quality === 'high';
  const [dpr, setDpr] = useState<number | null>(null);
  return (
    <Canvas
      shadows
      dpr={dpr ?? (high ? [1, 1.75] : [1, 1.25])}
      frameloop={paused ? 'never' : 'always'}
      camera={{ fov: 38, position: [-0.6, 1.9, 16], near: 0.1, far: 200 }}
      gl={{ antialias: !high, powerPreference: 'high-performance', alpha: false }}
      aria-hidden="true"
    >
      {/* Keep the frame rate at 30+ fps: first drop to the light quality tier, then lower the resolution. */}
      <PerformanceMonitor
        bounds={() => [30, 58]}
        onDecline={() => (quality === 'high' ? setQuality('low') : setDpr(1))}
      />
      <Suspense fallback={null}>
        <PortalWorld quality={quality} />
        <ReadySignal onReady={onReady} />
      </Suspense>
      <CameraRig progress={progress} parallax={high} />
    </Canvas>
  );
}
