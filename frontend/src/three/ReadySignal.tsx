/**
 * Tells the page when the scene has actually drawn a few frames.
 *
 * The page keeps the still image on screen until then and cross-fades the
 * canvas in on top, so swapping the still for the live 3D never flashes an
 * empty (dark or transparent) canvas while shaders compile.
 * Place it inside the same <Suspense> as the scene's content.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

export function ReadySignal({ onReady, frames = 3 }: { onReady?: () => void; frames?: number }) {
  const count = useRef(0);
  useFrame(() => {
    if (count.current > frames) return;
    count.current += 1;
    if (count.current === frames) onReady?.();
  });
  return null;
}
