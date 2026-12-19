/**
 * The 3D hero scene (React Three Fiber + drei).
 *
 * Three glossy objects, one per division:
 *   Tech   -> a rounded cube (something built, solid)
 *   Media  -> a lens: a sphere inside a dark ring
 *   Events -> a ring with small lights orbiting it
 *
 * Plain-English summary of how it stays fast:
 * - It is loaded lazily, so the text of the page appears first.
 * - Lighting comes from a few soft "light panels" baked once into an
 *   environment map, with no image downloads.
 * - Rendering stops while the scene is off screen, and the pixel ratio drops
 *   automatically if the device struggles.
 */
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Float, Html, Lightformer, PerformanceMonitor, RoundedBox } from '@react-three/drei';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import type { DivisionId } from '../lib/content';
import { isLowPower } from '../lib/webgl';

const COLORS: Record<DivisionId, string> = {
  tech: '#3157ff',
  media: '#ff5b3a',
  events: '#f5b400',
};

const LABELS: Record<DivisionId, string> = {
  tech: 'Tech',
  media: 'Media',
  events: 'Events',
};

interface SceneProps {
  /** Show one division's object on its own (division pages). */
  focus?: DivisionId;
  /** Called when an object is clicked (home page links to the division). */
  onSelect?: (id: DivisionId) => void;
  /** Pause rendering, e.g. while off screen. */
  paused?: boolean;
  /** Show the small name labels under each object. */
  labels?: boolean;
}

/** Shared glossy material settings. */
function Glossy({ color, roughness = 0.22 }: { color: string; roughness?: number }) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={roughness}
      metalness={0.05}
      clearcoat={1}
      clearcoatRoughness={0.12}
      envMapIntensity={1.15}
    />
  );
}

/** Wraps an object with hover and click behaviour. */
function Interactive({
  id,
  onSelect,
  children,
}: {
  id: DivisionId;
  onSelect?: (id: DivisionId) => void;
  children: (hovered: boolean) => ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (!group.current) return;
    const target = hovered ? 1.08 : 1;
    const s = THREE.MathUtils.damp(group.current.scale.x, target, 8, dt);
    group.current.scale.setScalar(s);
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    if (onSelect) document.body.style.cursor = 'pointer';
  };
  const out = () => {
    setHovered(false);
    document.body.style.cursor = '';
  };

  return (
    <group
      ref={group}
      onPointerOver={over}
      onPointerOut={out}
      onClick={(e) => {
        e.stopPropagation();
        document.body.style.cursor = '';
        onSelect?.(id);
      }}
    >
      {children(hovered)}
    </group>
  );
}

function TechCube() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.35;
    ref.current.rotation.x += dt * 0.12;
  });
  return (
    <RoundedBox ref={ref} args={[1.25, 1.25, 1.25]} radius={0.2} smoothness={6} rotation={[0.5, 0.6, 0]} castShadow>
      <Glossy color={COLORS.tech} />
    </RoundedBox>
  );
}

function MediaLens() {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ring.current) return;
    const t = state.clock.elapsedTime;
    ring.current.rotation.x = Math.PI / 2.4 + Math.sin(t * 0.6) * 0.15;
    ring.current.rotation.y = Math.cos(t * 0.4) * 0.25;
  });
  return (
    <group>
      <mesh castShadow>
        <sphereGeometry args={[0.66, 64, 64]} />
        <Glossy color={COLORS.media} roughness={0.16} />
      </mesh>
      <mesh ref={ring} castShadow>
        <torusGeometry args={[0.95, 0.075, 32, 128]} />
        <meshPhysicalMaterial color="#15171b" roughness={0.3} metalness={0.6} clearcoat={1} />
      </mesh>
    </group>
  );
}

function EventsRing() {
  const lights = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (lights.current) lights.current.rotation.z += dt * 0.6;
  });
  const dots = useMemo(() => [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2), []);
  return (
    <group rotation={[Math.PI / 2.6, 0.2, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.72, 0.26, 48, 128]} />
        <Glossy color={COLORS.events} roughness={0.2} />
      </mesh>
      <group ref={lights}>
        {dots.map((a) => (
          <mesh key={a} position={[Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0]}>
            <sphereGeometry args={[0.075, 24, 24]} />
            <meshStandardMaterial color="#ffffff" emissive="#fff4cf" emissiveIntensity={1.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const OBJECTS: Record<DivisionId, () => ReactNode> = {
  tech: () => <TechCube />,
  media: () => <MediaLens />,
  events: () => <EventsRing />,
};

/** Layout of the three objects on the home page. */
const LAYOUT: { id: DivisionId; pos: [number, number, number]; speed: number }[] = [
  { id: 'tech', pos: [-1.3, 0.45, 0], speed: 1.4 },
  { id: 'media', pos: [1.25, 0.85, -0.5], speed: 1.1 },
  { id: 'events', pos: [0.2, -0.95, 0.6], speed: 1.25 },
];

/** Moves the camera gently with the pointer for a sense of depth. */
function PointerRig() {
  const { camera, pointer } = useThree();
  useFrame((_, dt) => {
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.55, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.15 + pointer.y * 0.35, 3, dt);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/** Scales the group down on narrow screens so nothing gets cut off. */
function Responsive({ children, base = 5.4 }: { children: ReactNode; base?: number }) {
  const { viewport } = useThree();
  const scale = Math.min(1, viewport.width / base);
  return <group scale={scale}>{children}</group>;
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} castShadow={false} />
      <Environment resolution={256} frames={1}>
        {/* Soft studio panels, rendered once into the environment map. */}
        <Lightformer form="rect" intensity={3} position={[0, 5, -2]} scale={[10, 3, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={2} position={[-5, 1, 1]} scale={[3, 6, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} position={[5, 0, 2]} scale={[2, 6, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={1.2} position={[2, 3, 4]} scale={2} />
        <mesh scale={30}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial color="#efede8" side={THREE.BackSide} />
        </mesh>
      </Environment>
    </>
  );
}

export default function HeroScene({ focus, onSelect, paused = false, labels = true }: SceneProps) {
  const low = useMemo(() => isLowPower(), []);
  const [dpr, setDpr] = useState<number>(low ? 1 : 1.75);

  return (
    <Canvas
      dpr={dpr}
      frameloop={paused ? 'never' : 'always'}
      camera={{ position: [0, 0.15, 6.4], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Lights />
      <PointerRig />

      <Responsive base={focus ? 3.6 : 5.4}>
        {focus ? (
          <Float speed={1.4} rotationIntensity={0.5} floatIntensity={0.9}>
            <group scale={1.55} position={[0, 0.15, 0]}>
              {OBJECTS[focus]()}
            </group>
          </Float>
        ) : (
          LAYOUT.map(({ id, pos, speed }) => (
            <group key={id} position={pos}>
              <Float speed={speed} rotationIntensity={0.6} floatIntensity={1.1}>
                <Interactive id={id} onSelect={onSelect}>
                  {() => OBJECTS[id]()}
                </Interactive>
              </Float>
              {labels && (
                <Html position={[0, -1.08, 0]} center zIndexRange={[10, 0]}>
                  <span className="stage-label">
                    <span className="nav-dot" style={{ background: COLORS[id] }} />
                    {LABELS[id]}
                  </span>
                </Html>
              )}
            </group>
          ))
        )}
      </Responsive>

      <ContactShadows
        position={[0, -2.05, 0]}
        opacity={0.32}
        scale={12}
        blur={2.8}
        far={4.5}
        resolution={low ? 256 : 512}
        frames={low ? 1 : Infinity}
        color="#3a3020"
      />
    </Canvas>
  );
}
