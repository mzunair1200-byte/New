import * as THREE from 'three';
import { STATIONS, stationOpacity, chapterProgress, type SpatialChapter } from './spatialTimeline';

type StationId = Exclude<SpatialChapter, 'intro'>;
type Track = { position: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3 };
type Plane = { id: StationId; origin: THREE.Vector3; dx: THREE.Vector3; dy: THREE.Vector3 };
export const EXHIBIT_WIDTH = 540;
export const EXHIBIT_HEIGHT = 430;

/**
 * Establish the station planes in world space from their authored camera
 * stops. This is done on a resize, not each scroll frame. They stay in the
 * same location as the visitor travels towards or away from them.
 */
export function makeExhibitPlanes(track: Track, width: number, height: number): Plane[] {
  const fov = 38;
  const distance = 5.5;
  const halfY = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * distance;
  const halfX = halfY * width / Math.max(1, height);
  const onScreenWidth = Math.min(540, width * 0.43, height * 0.76 * EXHIBIT_WIDTH / EXHIBIT_HEIGHT);
  const worldWidth = 2 * halfX * onScreenWidth / Math.max(1, width);
  const worldHeight = worldWidth * EXHIBIT_HEIGHT / EXHIBIT_WIDTH;
  const eye = new THREE.PerspectiveCamera(fov, width / Math.max(1, height));
  return STATIONS.slice(1).map((station) => {
    const id = station.id as StationId;
    eye.position.copy(track.position.getPoint(station.camera));
    eye.lookAt(track.look.getPoint(station.camera));
    eye.updateMatrixWorld(true);
    const side = id === 'media' ? 1 : -1;
    const center = eye.localToWorld(new THREE.Vector3(side * halfX * 0.48, halfY * 0.025, -distance));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(eye.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(eye.quaternion)
      .applyAxisAngle(up, side * 0.13);
    return {
      id,
      origin: center.clone().addScaledVector(right, -worldWidth / 2).addScaledVector(up, worldHeight / 2),
      dx: right.multiplyScalar(worldWidth / EXHIBIT_WIDTH),
      dy: up.multiplyScalar(-worldHeight / EXHIBIT_HEIGHT),
    };
  });
}

/** The exact projective transform from each world-space plane to HTML
 * pixels. A CSS homogeneous matrix keeps the perspective (including the
 * edges) consistent with the WebGL scene, while HTML remains clickable. */
export function createExhibitProjector() {
  const viewProjection = new THREE.Matrix4();
  const o = new THREE.Vector4(), x = new THREE.Vector4(), y = new THREE.Vector4();
  return (surface: HTMLDivElement, planes: Plane[], camera: THREE.Camera, width: number, height: number, progress: number) => {
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const mobile = width <= 980 || width <= height || height < 560;
    // Update the persistent chapter rails and the border of each projected
    // exhibit from the same scroll value as the camera. No extra timer.
    for (const station of STATIONS) {
      const fill = String(chapterProgress(progress, station.id));
      surface.querySelector<HTMLElement>(`[data-spatial-nav="${station.id}"]`)
        ?.style.setProperty('--chapter-progress', fill);
      surface.querySelector<HTMLElement>(`[data-spatial-plane="${station.id}"]`)
        ?.style.setProperty('--chapter-progress', fill);
    }
    for (const plane of planes) {
      const el = surface.querySelector<HTMLElement>(`[data-spatial-plane="${plane.id}"]`);
      if (!el) continue;
      const alpha = stationOpacity(progress, plane.id);
      el.style.setProperty('--station-opacity', String(alpha));
      if (mobile) {
        el.style.transform = '';
        el.dataset.projected = 'true';
        el.dataset.interactive = String(alpha > 0.7);
        continue;
      }
      // Direction vectors have w=0; translation affects only the origin.
      o.set(plane.origin.x, plane.origin.y, plane.origin.z, 1).applyMatrix4(viewProjection);
      x.set(plane.dx.x, plane.dx.y, plane.dx.z, 0).applyMatrix4(viewProjection);
      y.set(plane.dy.x, plane.dy.y, plane.dy.z, 0).applyMatrix4(viewProjection);
      const corners = [o.w, o.w + x.w * EXHIBIT_WIDTH, o.w + y.w * EXHIBIT_HEIGHT,
        o.w + x.w * EXHIBIT_WIDTH + y.w * EXHIBIT_HEIGHT];
      if (Math.min(...corners) < 0.25) {
        el.dataset.projected = 'false';
        el.dataset.interactive = 'false';
        continue;
      }
      const px = (v: THREE.Vector4) => (v.x + v.w) * width / 2 / o.w;
      const py = (v: THREE.Vector4) => (v.w - v.y) * height / 2 / o.w;
      const matrix = [
        px(x), py(x), 0, x.w / o.w,
        px(y), py(y), 0, y.w / o.w,
        0, 0, 1, 0,
        px(o), py(o), 0, 1,
      ];
      if (!matrix.every(Number.isFinite)) {
        el.dataset.projected = 'false';
        el.dataset.interactive = 'false';
        continue;
      }
      el.style.transform = `matrix3d(${matrix.join(',')})`;
      el.dataset.projected = 'true';
      el.dataset.interactive = String(alpha > 0.7);
    }
  };
}
