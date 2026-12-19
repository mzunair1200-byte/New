/**
 * Flat illustrations in the same shape language as the logo and the 3D scene.
 * Used on division cards, work placeholders and as the 3D fallback.
 */
import type { DivisionId } from '../lib/content';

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
  if (id === 'media') {
    return (
      <svg className={className} viewBox="0 0 200 160" aria-hidden="true">
        <circle cx="120" cy="100" r="74" fill="none" stroke="rgb(255 255 255 / 0.3)" strokeWidth="14" />
        <circle cx="120" cy="100" r="46" fill="rgb(255 255 255 / 0.22)" />
        <circle cx="120" cy="100" r="20" fill="#fff" />
        <circle cx="132" cy="88" r="6" fill="#ff5b3a" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 200 160" aria-hidden="true">
      <path d="M40 170a80 80 0 0 1 160 0z" fill="rgb(11 12 15 / 0.12)" />
      <path d="M72 170a48 48 0 0 1 96 0z" fill="rgb(255 255 255 / 0.55)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = Math.PI + (i / 6) * Math.PI;
        return <circle key={i} cx={120 + Math.cos(a) * 66} cy={170 + Math.sin(a) * 66} r="6" fill="#fff" />;
      })}
    </svg>
  );
}

/** Generated cover art for portfolio slots that don't have a real image yet. */
export function CoverArt({ id, seed = 0 }: { id: DivisionId; seed?: number }) {
  const bg = { tech: '#3157ff', media: '#ff5b3a', events: '#f5b400' }[id];
  const fg = id === 'events' ? 'rgb(11 12 15 / 0.16)' : 'rgb(255 255 255 / 0.2)';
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
      {id === 'events' && (
        <g fill={fg}>
          {Array.from({ length: 6 }).map((_, i) => (
            <path key={i} d={`M${60 + i * 50 - shift} 300a70 70 0 0 1 140 0z`} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Static composition shown instead of the 3D scene when WebGL is off or motion is reduced. */
export function StageFallbackArt({ focus }: { focus?: DivisionId }) {
  if (focus) {
    return (
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <ellipse cx="150" cy="262" rx="90" ry="10" fill="rgb(11 12 15 / 0.12)" />
        {focus === 'tech' && <rect x="80" y="70" width="140" height="140" rx="30" fill="#3157ff" />}
        {focus === 'media' && (
          <g>
            <circle cx="150" cy="140" r="70" fill="#ff5b3a" />
            <ellipse cx="150" cy="140" rx="100" ry="34" fill="none" stroke="#15171b" strokeWidth="8" />
          </g>
        )}
        {focus === 'events' && <ellipse cx="150" cy="140" rx="90" ry="54" fill="none" stroke="#f5b400" strokeWidth="40" />}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true">
      <ellipse cx="200" cy="360" rx="150" ry="14" fill="rgb(11 12 15 / 0.1)" />
      <rect x="60" y="90" width="110" height="110" rx="24" fill="#3157ff" transform="rotate(-12 115 145)" />
      <circle cx="290" cy="120" r="56" fill="#ff5b3a" />
      <ellipse cx="290" cy="120" rx="82" ry="26" fill="none" stroke="#15171b" strokeWidth="7" />
      <ellipse cx="205" cy="270" rx="70" ry="40" fill="none" stroke="#f5b400" strokeWidth="32" />
    </svg>
  );
}
