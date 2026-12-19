/**
 * Lets a real glTF model replace a built-in one without touching scene code.
 *
 * Export a model from Blender as .glb, compress it (see public/models/README.md),
 * put it in public/models/ and add its path to MODEL_FILES below. Until a file
 * is listed, the hand-built model is shown.
 */
import { Clone, useGLTF } from '@react-three/drei';
import type { ReactNode } from 'react';
import type { DivisionId } from '../../lib/content';
import { asset } from '../quality';

/** Example: { media: 'models/camera.glb' }. Paths are relative to /public. */
export const MODEL_FILES: Partial<Record<DivisionId, string>> = {};

function Gltf({ src }: { src: string }) {
  // Meshopt compression is decoded in JavaScript, so no extra decoder files are needed.
  const { scene } = useGLTF(asset(src), false, true);
  return <Clone object={scene} castShadow receiveShadow />;
}

export function Replaceable({ id, children }: { id: DivisionId; children: ReactNode }) {
  const src = MODEL_FILES[id];
  return src ? <Gltf src={src} /> : <>{children}</>;
}
