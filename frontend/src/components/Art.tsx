/**
 * Flat illustrations in the same shape language as the logo and the 3D scene.
 * Used on division cards, work placeholders and as the 3D fallback.
 */
import type { DivisionId } from '../lib/content';
import { asset } from '../three/quality';

export function DivisionArt({ id, className }: { id: DivisionId; className?: string }) {
  if (id === 'tech') {
    return (
      <svg className={className} viewBox="0 0 200 160" aria-hidden="true">
        <rect x="40" y="20" width="110" height="110" rx="24" fill="rgb(255 255 255 / 0.16)" />
        <rect x="70" y="50" width="110" height="110" rx="24" fill="rgb(255 255 255 / 0.28)" />
        <path d="M104 92l-14 13 14 13M146 92l14 13-14 13M131 86l-12 38" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
      <svg className={className} viewBox="0 0 200 160" aria-hidden="true">
        <circle cx="120" cy="100" r="74" fill="none" stroke="rgb(255 255 255 / 0.3)" strokeWidth="14" />
        <circle cx="120" cy="100" r="46" fill="rgb(255 255 255 / 0.22)" />
        <circle cx="120" cy="100" r="20" fill="#fff" />
        <circle cx="132" cy="88" r="6" fill="#ffae8a" />
      </svg>
  );
}

/** Generated cover art for portfolio slots that don't have a real image yet. */
export function CoverArt({ id, seed = 0 }: { id: DivisionId; seed?: number }) {
  const bg = { tech: '#9d93ff', media: '#ffae8a' }[id];
  const fg = 'rgb(255 255 255 / 0.2)';
  const shift = (seed % 3) * 30;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill={bg} />
      {id === 'tech' && (
        <g fill="none" stroke={fg} strokeWidth="2">
          {Array.from({ length: 9 }).map((_, i) => (
            <rect key={i} x={40 + i * 14 + shift} y={30 + i * 10} width="220" height="160" rx="18" />
          ))}
        </g>
      )}
      {id === 'media' && (
        <g fill="none" stroke={fg} strokeWidth="2">
          {Array.from({ length: 8 }).map((_, i) => (
            <circle key={i} cx={250 - shift} cy={150} r={20 + i * 22} />
          ))}
        </g>
      )}
    </svg>
  );
}

/**
 * Shown instead of the 3D scene when WebGL is off, motion is reduced or the
 * scene fails: a still render of the same glass objects, so nothing looks broken.
 */
export function StageFallbackArt({ focus }: { focus?: DivisionId }) {
  return <img className="stage-still" src={asset(`renders/${focus ?? 'both'}.webp`)} alt="" width={focus ? 960 : 1120} height={800} />;
}
