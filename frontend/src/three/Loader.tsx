/** Small "Loading the studio 64%" counter shown while the 3D assets load. */
import { useProgress } from '@react-three/drei';
import { useEffect, useState } from 'react';

export function Loader() {
  const { active, progress } = useProgress();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    // Done when every loader has finished (or when nothing needed loading at all).
    if (!active) {
      const t = setTimeout(() => setGone(true), 400);
      return () => clearTimeout(t);
    }
  }, [active, progress]);
  if (gone) return null;
  return (
    <div className={`story-loader${!active ? ' is-done' : ''}`} aria-hidden="true">
      <span>Loading the studio</span>
      <strong>{Math.round(progress)}%</strong>
      <i style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}
