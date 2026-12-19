/**
 * What sits behind the hero objects: giant serif words, soft coloured glows
 * and a few drifting specks of dust.
 *
 * The words are real 3D text inside the scene (not HTML), so the glass in
 * front actually refracts and magnifies them. That bending of the letters is
 * the detail that makes people look twice.
 */
import { Sparkles, Text } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import { asset, type Quality } from './quality';

const FONT = asset('fonts/instrument-serif-italic.woff');

/** A soft radial glow, drawn once into a small canvas texture. */
function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    if (g) {
      const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      // Eased falloff (no visible ring where the glow ends).
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        grad.addColorStop(t, `rgba(255,255,255,${Math.pow(1 - t, 2.2).toFixed(4)})`);
      }
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

export function Glow({ color, position, scale = 6, opacity = 0.55 }: { color: string; position: [number, number, number]; scale?: number; opacity?: number }) {
  const map = useGlowTexture();
  return (
    <mesh position={position} scale={scale}>
      <planeGeometry />
      <meshBasicMaterial map={map} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

interface WordProps {
  children: string;
  position: [number, number, number];
  size?: number;
  color?: string;
  opacity?: number;
}

export function BigWord({ children, position, size = 2.6, color = '#ecebe6', opacity = 1 }: WordProps) {
  return (
    <Text font={FONT} fontSize={size} position={position} anchorX="center" anchorY="middle" letterSpacing={-0.02} color={color} fillOpacity={opacity}>
      {children}
    </Text>
  );
}

export function Dust({ quality }: { quality: Quality }) {
  if (quality !== 'high') return null;
  return <Sparkles count={70} scale={[14, 7, 6]} position={[0, 0.5, -1]} size={1.6} speed={0.25} opacity={0.35} color="#ffffff" noise={0.6} />;
}
