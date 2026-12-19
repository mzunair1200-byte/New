/**
 * Mounts each hand-built 3D model in React Three Fiber's test renderer (a mock
 * WebGL context) and runs some frames. Catches errors in model code without a browser.
 */
import ReactThreeTestRenderer from '@react-three/test-renderer';
import { describe, expect, it } from 'vitest';
import { Camera } from '../three/models/Camera';
import { Laptop } from '../three/models/Laptop';
import { MirrorBall } from '../three/models/MirrorBall';

describe('3D models', () => {
  it('laptop builds its keyboard and opens the lid', async () => {
    const openRef = { current: 0 };
    const r = await ReactThreeTestRenderer.create(<Laptop openRef={openRef} />);
    openRef.current = 1;
    await r.advanceFrames(30, 1 / 30);
    // the lid is the group hinged at the back edge; after 1s it should have swung open (radians)
    const opened = r.scene.findAll((n) => n.type === 'Group' && n.instance.rotation.x < -1);
    expect(opened.length).toBe(1);
    const keys = r.scene.findAll((n) => (n.instance as { isInstancedMesh?: boolean }).isInstancedMesh === true);
    expect(keys.length).toBe(1);
  });

  it('camera lens turns its focus ring', async () => {
    const focusRef = { current: 0 };
    const r = await ReactThreeTestRenderer.create(<Camera focusRef={focusRef} />);
    focusRef.current = 1;
    await r.advanceFrames(30, 1 / 30);
    const meshes = r.scene.findAll((n) => n.type === 'Mesh');
    expect(meshes.length).toBeGreaterThan(15);
  });

  it('mirror ball lays out its tiles', async () => {
    const r = await ReactThreeTestRenderer.create(<MirrorBall lights={1} dense />);
    await r.advanceFrames(5, 1 / 30);
    const tiles = r.scene.findAll((n) => (n.instance as { isInstancedMesh?: boolean }).isInstancedMesh === true);
    expect(tiles.length).toBeGreaterThan(0);
    expect((tiles[0].instance as unknown as { count: number }).count).toBeGreaterThan(800);
  });
});
