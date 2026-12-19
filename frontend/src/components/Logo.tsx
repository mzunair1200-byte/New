import { COMPANY } from '../lib/content';

/** The logo mark: one shape per division (square = Tech, circle = Media, arch = Events). */
export function LogoMark({ size = 30, ring = '#0b0c0f' }: { size?: number; ring?: string }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" rx="4.5" fill="#3157ff" />
      <circle cx="30" cy="10" r="8" fill="#ff5b3a" />
      <path d="M2 34a8 8 0 0 1 16 0z" fill="#f5b400" />
      <rect x="22" y="22" width="16" height="16" rx="8" fill="none" stroke={ring} strokeWidth="3.2" />
    </svg>
  );
}

/** Mark + company name. The name is flagged while it is still a placeholder. */
export function Logo({ ring }: { ring?: string }) {
  return (
    <>
      <LogoMark ring={ring} />
      <span className={COMPANY.nameIsPlaceholder ? 'ph' : undefined} title={COMPANY.nameIsPlaceholder ? 'Placeholder: company name not decided yet' : undefined}>
        {COMPANY.name}
      </span>
    </>
  );
}
