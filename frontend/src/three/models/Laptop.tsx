/**
 * Tech: an aluminium laptop, built in code.
 *
 * Details that sell it as real: bead-blasted metal that picks up the studio
 * reflections, individually modelled keys (one instanced mesh), a faint blue
 * backlight glowing between them, and a live screen texture showing code and
 * an analytics chart that scrolls slowly. The lid opens with the `open` value.
 */
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three-stdlib';
import { Aluminium, COLORS } from '../materials';

const W = 3.0; // width
const D = 2.1; // depth
const BASE_H = 0.12;
const LID_H = 0.075;
const OPEN_ANGLE = 1.92; // ~110 degrees

/** Draws the screen contents: an editor with code on the left, a chart and an AI chat on the right. */
function makeScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1280; // twice the visible height, so it can scroll and repeat
  const g = c.getContext('2d');
  if (!g) return new THREE.CanvasTexture(c); // no 2D canvas (tests, very old browsers): blank screen
  const draw = (oy: number) => {
    g.fillStyle = '#0a0c11';
    g.fillRect(0, oy, 1024, 640);
    // window bar
    g.fillStyle = '#12151c';
    g.fillRect(0, oy, 1024, 44);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(28 + i * 24, oy + 22, 7, 0, Math.PI * 2);
      g.fill();
    });
    // sidebar
    g.fillStyle = '#0e1117';
    g.fillRect(0, oy + 44, 150, 596);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i === 2 ? '#3157ff' : '#232835';
      g.fillRect(20, oy + 74 + i * 34, i === 2 ? 110 : 70 + ((i * 37) % 40), 10);
    }
    // code lines
    const palette = ['#7aa2ff', '#c792ea', '#ffcb6b', '#89ddff', '#c3e88d', '#8b93a7', '#ff8a65'];
    let y = oy + 76;
    for (let line = 0; line < 17; line++) {
      let x = 184 + ((line * 7) % 4) * 22;
      g.fillStyle = '#3a4152';
      g.fillRect(162, y, 10, 8);
      const words = 2 + ((line * 5) % 4);
      for (let w = 0; w < words; w++) {
        const len = 30 + ((line * 13 + w * 29) % 90);
        g.fillStyle = palette[(line + w * 2) % palette.length];
        g.fillRect(x, y, len, 9);
        x += len + 12;
      }
      y += 31;
    }
    // chart card
    g.fillStyle = '#121620';
    g.fillRect(640, oy + 70, 350, 220);
    g.strokeStyle = COLORS.tech;
    g.lineWidth = 5;
    g.beginPath();
    const pts = [40, 70, 55, 110, 95, 120, 160, 150, 145, 190];
    pts.forEach((v, i) => {
      const px = 660 + i * 34;
      const py = oy + 270 - v;
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    });
    g.stroke();
    g.fillStyle = 'rgba(49,87,255,0.18)';
    g.lineTo(966, oy + 270);
    g.lineTo(660, oy + 270);
    g.fill();
    g.fillStyle = '#e8ebf2';
    g.font = '600 26px system-ui, sans-serif';
    g.fillText('+38% enquiries', 660, oy + 110);
    // AI chat card
    g.fillStyle = '#121620';
    g.fillRect(640, oy + 312, 350, 290);
    g.fillStyle = '#1c2230';
    g.fillRect(660, oy + 336, 230, 46);
    g.fillStyle = COLORS.tech;
    g.fillRect(740, oy + 400, 230, 46);
    g.fillStyle = '#1c2230';
    g.fillRect(660, oy + 464, 260, 70);
    g.fillStyle = '#9aa3b5';
    g.font = '500 20px system-ui, sans-serif';
    g.fillText('AI assistant', 660, oy + 580);
  };
  draw(0);
  draw(640);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 0.5);
  tex.anisotropy = 8;
  return tex;
}

function Keyboard() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cols = 14;
  const rows = 5;
  const geo = useMemo(() => new RoundedBoxGeometry(0.15, 0.035, 0.15, 2, 0.025), []);
  const count = cols * rows;

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set(-1.235 + c * 0.19, BASE_H / 2 + 0.012, -0.86 + r * 0.19);
        // the bottom row's middle keys merge into a space bar
        const isSpace = r === rows - 1 && c >= 4 && c <= 9;
        dummy.scale.set(isSpace ? (c === 6 ? 7.2 : 0.0001) : 1, 1, 1);
        if (isSpace && c === 6) dummy.position.x = -1.235 + 6.5 * 0.19;
        dummy.updateMatrix();
        m.setMatrixAt(i++, dummy.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      {/* blue backlight that shows between the keys */}
      <mesh position={[0, BASE_H / 2 + 0.002, -0.48]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.66, 0.94]} />
        <meshStandardMaterial color="#05070d" emissive={COLORS.tech} emissiveIntensity={1.4} />
      </mesh>
      <instancedMesh ref={ref} args={[geo, undefined, count]} castShadow>
        <meshPhysicalMaterial color="#17181c" roughness={0.42} metalness={0.1} clearcoat={0.3} />
      </instancedMesh>
    </group>
  );
}

/** `open` is 0 (closed) to 1 (open). Pass `openRef` instead to drive it every frame without re-rendering. */
export function Laptop({ open = 1, openRef }: { open?: number; openRef?: { current: number } }) {
  const lid = useRef<THREE.Group>(null);
  const screen = useMemo(() => makeScreenTexture(), []);
  const openNow = useRef(open);
  openNow.current = openRef ? openRef.current : open;

  useFrame((_, dt) => {
    if (openRef) openNow.current = openRef.current;
    if (lid.current) {
      const target = -OPEN_ANGLE * THREE.MathUtils.clamp(openNow.current, 0, 1);
      lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, target, 4, dt);
    }
    screen.offset.y = (screen.offset.y + dt * 0.03) % 1; // slow scroll of the code
  });

  return (
    <group>
      {/* base */}
      <RoundedBox args={[W, BASE_H, D]} radius={0.05} smoothness={5} castShadow receiveShadow>
        <Aluminium />
      </RoundedBox>
      {/* keyboard well */}
      <mesh position={[0, BASE_H / 2 + 0.001, -0.48]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 1.08]} />
        <meshStandardMaterial color="#0b0c0f" roughness={0.8} />
      </mesh>
      <Keyboard />
      {/* trackpad */}
      <RoundedBox args={[1.0, 0.006, 0.62]} radius={0.003} smoothness={2} position={[0, BASE_H / 2, 0.52]}>
        <meshPhysicalMaterial color="#b9bdc4" metalness={0.9} roughness={0.22} clearcoat={0.6} />
      </RoundedBox>
      {/* front notch */}
      <mesh position={[0, 0.01, D / 2 + 0.001]}>
        <boxGeometry args={[0.5, 0.02, 0.004]} />
        <meshStandardMaterial color="#8d9198" metalness={1} roughness={0.3} />
      </mesh>

      {/* lid, hinged at the back edge */}
      <group ref={lid} position={[0, BASE_H / 2, -D / 2]}>
        <group position={[0, LID_H / 2 + 0.004, D / 2 - 0.02]}>
          <RoundedBox args={[W, LID_H, D - 0.04]} radius={0.04} smoothness={5} castShadow>
            <Aluminium />
          </RoundedBox>
          {/* screen bezel and display, on the inside face (underside when closed) */}
          <mesh position={[0, -LID_H / 2 - 0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W - 0.12, D - 0.16]} />
            <meshPhysicalMaterial color="#030405" roughness={0.08} clearcoat={1} />
          </mesh>
          <mesh position={[0, -LID_H / 2 - 0.002, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W - 0.3, D - 0.36]} />
            <meshStandardMaterial
              color="#000000"
              emissive="#ffffff"
              emissiveMap={screen}
              emissiveIntensity={1.15}
              roughness={0.15}
              metalness={0}
            />
          </mesh>
          {/* logo on the back of the lid */}
          <mesh position={[0, LID_H / 2 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.12, 0.17, 48]} />
            <meshStandardMaterial color="#e9ecf2" metalness={1} roughness={0.05} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
