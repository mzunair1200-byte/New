/** One reversible timeline. The camera keeps travelling while scrolling,
 * slowing near each exhibit to keep the projected text readable. */
export type SpatialChapter = 'intro' | 'technology' | 'media' | 'work';

export const STATIONS = [
  { id: 'intro', label: 'Entrance', scroll: 0, camera: 0 },
  { id: 'technology', label: 'Technology', scroll: 0.28, camera: 0.36 },
  { id: 'media', label: 'Media', scroll: 0.57, camera: 0.60 },
  { id: 'work', label: 'Work', scroll: 0.84, camera: 0.84 },
] as const;

// Small but nonzero travel around every exhibit; faster movement between
// them. The middle key is the exact authored frame and navigation target.
const KEYS = [
  [0, 0], [0.08, 0.10],
  [0.20, 0.344], [0.28, 0.36], [0.36, 0.376],
  [0.49, 0.584], [0.57, 0.60], [0.65, 0.616],
  [0.77, 0.826], [0.84, 0.84], [0.91, 0.854], [1, 1],
] as const;

// Monotone cubic interpolation gives continuous velocity at the keys,
// without flat holds or restarting an ease animation at every chapter.
const SLOPES = KEYS.slice(1).map(([end, value], i) =>
  (value - KEYS[i][1]) / (end - KEYS[i][0]));
const TANGENTS = KEYS.map((_, i) => {
  if (i === 0) return SLOPES[0];
  if (i === KEYS.length - 1) return SLOPES[i - 1];
  const a = SLOPES[i - 1], b = SLOPES[i];
  return 2 * a * b / (a + b);
});

export function cameraProgress(scroll: number) {
  const p = Math.min(1, Math.max(0, scroll));
  for (let i = 1; i < KEYS.length; i++) {
    const [end, value] = KEYS[i];
    const [start, previous] = KEYS[i - 1];
    if (p <= end) {
      const length = end - start;
      const t = (p - start) / length;
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * previous
        + (t3 - 2 * t2 + t) * length * TANGENTS[i - 1]
        + (-2 * t3 + 3 * t2) * value
        + (t3 - t2) * length * TANGENTS[i];
    }
  }
  return 1;
}

const CHAPTER_BOUNDS = {
  intro: [0, 0.14],
  technology: [0.14, 0.425],
  media: [0.425, 0.71],
  work: [0.71, 1],
} as const;

export function spatialChapterAt(p: number): SpatialChapter {
  if (p < CHAPTER_BOUNDS.intro[1]) return 'intro';
  if (p < CHAPTER_BOUNDS.technology[1]) return 'technology';
  if (p < CHAPTER_BOUNDS.media[1]) return 'media';
  return 'work';
}

/** The progress bar indicates scroll distance remaining in a chapter, not
 * elapsed time. It reverses naturally when the visitor scrolls backwards. */
export function chapterProgress(p: number, id: SpatialChapter) {
  const [start, end] = CHAPTER_BOUNDS[id];
  return Math.max(0, Math.min(1, (p - start) / (end - start)));
}

/** Fade the outgoing station into the travel interval, rather than making
 * the text race past the eye while the camera is moving. */
export function stationOpacity(p: number, id: Exclude<SpatialChapter, 'intro'>) {
  const ranges = {
    technology: [0.14, 0.20, 0.36, 0.425],
    media: [0.425, 0.49, 0.65, 0.71],
    work: [0.71, 0.77, 0.91, 0.985],
  };
  const [start, inAt, outAt, end] = ranges[id];
  return Math.max(0, Math.min(1, (p - start) / (inAt - start), (end - p) / (end - outAt)));
}
