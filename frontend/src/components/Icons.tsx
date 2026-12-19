/** Small line icons (inline SVG, no icon font). */
type P = { size?: number };

export const Arrow = ({ size = 18 }: P) => (
  <svg className="arrow" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
    <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Close = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
    <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const Send = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
    <path d="M3 10l14-6-6 14-2-6-6-2z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
  </svg>
);

export const Spark = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z" fill="currentColor" />
    <circle cx="19" cy="4.5" r="1.6" fill="currentColor" />
  </svg>
);

/** Icons for services, keyed loosely by service title. */
export function ServiceIcon({ title, color }: { title: string; color: string }) {
  const t = title.toLowerCase();
  const strokeColor = color.toLowerCase() === '#f5b400' ? '#0b0c0f' : '#fff';
  const stroke = { fill: 'none', stroke: strokeColor, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let path = <circle cx="12" cy="12" r="5" {...stroke} />;
  if (t.includes('website')) path = <><rect x="3.5" y="5" width="17" height="14" rx="2.5" {...stroke} /><path d="M3.5 9h17" {...stroke} /></>;
  else if (t.includes('app')) path = <><rect x="7" y="3" width="10" height="18" rx="2.5" {...stroke} /><path d="M11 17.5h2" {...stroke} /></>;
  else if (t.includes('ai')) path = <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" {...stroke} />;
  else if (t.includes('automation')) path = <><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" {...stroke} /><path d="M18 3v4h-4M6 21v-4h4" {...stroke} /></>;
  else if (t.includes('photo')) path = <><rect x="3" y="7" width="18" height="13" rx="2.5" {...stroke} /><circle cx="12" cy="13.5" r="3.5" {...stroke} /><path d="M8.5 7l1.5-3h4l1.5 3" {...stroke} /></>;
  else if (t.includes('video')) path = <><rect x="3" y="6" width="13" height="12" rx="2.5" {...stroke} /><path d="M16 10l5-3v10l-5-3" {...stroke} /></>;
  else if (t.includes('edit')) path = <><path d="M4 20l4-1 11-11-3-3L5 16z" {...stroke} /></>;
  else if (t.includes('decor')) path = <><path d="M12 21c-4-3-7-6-7-10a7 7 0 0 1 14 0c0 4-3 7-7 10z" {...stroke} /><circle cx="12" cy="11" r="2.5" {...stroke} /></>;
  else if (t.includes('management')) path = <><rect x="4" y="5" width="16" height="15" rx="2.5" {...stroke} /><path d="M4 10h16M9 3v4M15 3v4" {...stroke} /></>;
  else if (t.includes('corporate')) path = <><path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" {...stroke} /></>;
  return (
    <span className="icon" style={{ background: color }}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{path}</svg>
    </span>
  );
}
