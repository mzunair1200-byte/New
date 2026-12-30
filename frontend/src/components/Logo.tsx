import { COMPANY } from '../lib/content';

/** Working KODE mark. Final vector artwork to be approved separately. */
export function LogoMark({ size = 30, ring = 'currentColor' }: { size?: number; ring?: string }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <g fill={ring}>
        <rect x="9" y="8" width="26" height="84" rx="2.5" />
        <path d="M37 34 L60 8 H94 Q96 8 94.5 10 L60 49 Z" />
        <path d="M37 66 L60 92 H94 Q96 92 94.5 90 L60 51 Z" />
      </g>
    </svg>
  );
}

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
