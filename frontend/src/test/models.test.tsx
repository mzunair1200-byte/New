/**
 * Mounts each hand-built 3D object in React Three Fiber's test renderer (a mock
 * WebGL context) and runs some frames. Catches errors in model code without a browser.
 */
import ReactThreeTestRenderer from '@react-three/test-renderer';
import { describe, expect, it } from 'vitest';
import { GlassCube } from '../three/models/GlassCube';
import { Lens } from '../three/models/Lens';

const instanced = (n: { instance: unknown }) => (n.instance as { isInstancedMesh?: boolean }).isInstancedMesh === true;

describe('3D models', () => {
  it('glass cube pulls its data blocks into a tight grid', async () => {
    const assembleRef = { current: 0 };
    const r = await ReactThreeTestRenderer.create(<GlassCube quality="low" assembleRef={assembleRef} />);
    await r.advanceFrames(2, 1 / 30);
    const blocks = r.scene.findAll(instanced);
    expect(blocks.length).toBe(1);
    const mesh = blocks[0].instance as unknown as { count: number; getMatrixAt: (i: number, m: unknown) => void };
    expect(mesh.count).toBe(27);
    // The corner block sits further out when loose than when assembled.
    const { Matrix4, Vector3 } = await import('three');
    const corner = () => {
      const m = new Matrix4();
      mesh.getMatrixAt(0, m);
      return new Vector3().setFromMatrixPosition(m).length();
    };
    const loose = corner();
    assembleRef.current = 1;
    await r.advanceFrames(2, 1 / 30);
    expect(corner()).toBeLessThan(loose);
  });

  it('lens builds its barrel and turns the focus ring', async () => {
    const focusRef = { current: 0 };
    const r = await ReactThreeTestRenderer.create(<Lens quality="low" focusRef={focusRef} />);
    focusRef.current = 1;
    await r.advanceFrames(30, 1 / 30);
    const ridges = r.scene.findAll(instanced);
    expect(ridges.length).toBe(1);
    const ring = r.scene.findAll((n) => n.type === 'Group' && n.instance.rotation.z > 0.5);
    expect(ring.length).toBe(1);
  });
});
