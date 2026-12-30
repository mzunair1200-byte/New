import { describe, expect, it } from 'vitest';
import { cameraProgress, spatialChapterAt, STATIONS, stationOpacity, chapterProgress } from '../three/spatialTimeline';

describe('reversible spatial timeline', () => {
  it('stays on the original camera path and travels monotonically', () => {
    expect(cameraProgress(0)).toBe(0);
    expect(cameraProgress(1)).toBe(1);
    for (let i = 1; i <= 1000; i++) {
      expect(cameraProgress(i / 1000)).toBeGreaterThan(cameraProgress((i - 1) / 1000));
    }
  });

  it.each([
    ['technology', 0.20, 0.36],
    ['media', 0.49, 0.65],
    ['work', 0.77, 0.91],
  ] as const)('keeps the %s camera moving gently around its reading station', (id, start, end) => {
    const station = STATIONS.find((s) => s.id === id)!;
    expect(cameraProgress(start)).toBeLessThan(station.camera);
    expect(cameraProgress(end)).toBeGreaterThan(station.camera);
    expect(cameraProgress(end) - cameraProgress(start)).toBeLessThan(0.04);
    expect(cameraProgress(station.scroll)).toBeCloseTo(station.camera);
    expect(spatialChapterAt(station.scroll)).toBe(id);
    expect(stationOpacity(station.scroll, id)).toBe(1);
  });

  it('fills each chapter rail according to real scroll progress', () => {
    expect(chapterProgress(0, 'intro')).toBe(0);
    expect(chapterProgress(0.07, 'intro')).toBeCloseTo(0.5);
    expect(chapterProgress(0.14, 'intro')).toBe(1);
    expect(chapterProgress(0.14, 'technology')).toBe(0);
    expect(chapterProgress(0.2825, 'technology')).toBeCloseTo(0.5);
    expect(chapterProgress(0.425, 'technology')).toBe(1);
    expect(chapterProgress(0.425, 'media')).toBe(0);
    expect(chapterProgress(0.71, 'work')).toBe(0);
    expect(chapterProgress(1, 'work')).toBe(1);
  });

  it('fades between content ranges without exposing the wrong chapter', () => {
    expect(stationOpacity(0.425, 'technology')).toBe(0);
    expect(stationOpacity(0.425, 'media')).toBe(0);
    expect(stationOpacity(0.71, 'media')).toBe(0);
    expect(stationOpacity(1, 'work')).toBe(0);
  });
});
