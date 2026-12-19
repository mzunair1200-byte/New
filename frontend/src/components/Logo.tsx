import { useId } from 'react';
import { COMPANY } from '../lib/content';

/** The logo mark: one shape per division (square = Tech, circle = Media), overlapping like the two teams. */
export function LogoMark({ size = 30, ring = 'currentColor' }: { size?: number; ring?: string }) {
  const clip = `lm-${useId().replace(/:/g, '')}`;
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x="2" y="2" width="22" height="22" rx="6" />
        </clipPath>
      </defs>
      <rect x="2" y="2" width="22" height="22" rx="6" fill="#9d93ff" />
      <circle cx="26" cy="26" r="12" fill="#ffae8a" />
      {/* Where the two shapes overlap: the part both teams share. */}
      <circle cx="26" cy="26" r="12" fill={ring} clipPath={`url(#${clip})`} />
    </svg>
  );
}

/** Mark + company name. The name is flagged while it is still a placeholder. */
export function Logo() {
  return (
    <>
      <LogoMark />
      <span className={COMPANY.nameIsPlaceholder ? 'ph' : undefined} title={COMPANY.nameIsPlaceholder ? 'Placeholder: company name not decided yet' : undefined}>
        {COMPANY.name}
      </span>
    </>
  );
}
