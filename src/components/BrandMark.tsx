interface BrandProps {
  className?: string;
}

/**
 * Custom vector wordmark for Polyvia (uses currentColor for Dark/Light themes).
 * The `i` dot uses a slanted parallelogram cut echoing the geometric P mark.
 */
export function PolyviaWordmark({ className = 'h-[23px] w-auto' }: BrandProps) {
  return (
    <svg
      viewBox="0 0 288 74"
      fill="none"
      role="img"
      aria-label="Polyvia"
      className={className}
    >
      <g fill="currentColor">
        {/* P */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M2 8H25.5C37.5 8 44.5 14.3 44.5 24.7C44.5 35.1 37.5 41.4 25.5 41.4H12.2V58H2V8ZM12.2 16.8V32.6H24.2C30.8 32.6 34.4 29.7 34.4 24.7C34.4 19.7 30.8 16.8 24.2 16.8H12.2Z"
        />
        {/* o */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M72.8 59C59.1 59 50.2 50.7 50.2 38.5C50.2 26.3 59.1 18 72.8 18C86.5 18 95.4 26.3 95.4 38.5C95.4 50.7 86.5 59 72.8 59ZM72.8 50.5C80.5 50.5 85.4 45.7 85.4 38.5C85.4 31.3 80.5 26.5 72.8 26.5C65.1 26.5 60.2 31.3 60.2 38.5C60.2 45.7 65.1 50.5 72.8 50.5Z"
        />
        {/* l */}
        <path d="M104.5 5H114.5V58H104.5V5Z" />
        {/* y */}
        <path d="M122 19H132.8L146 46.8L159 19H169.5L148 61.8C144.6 68.5 140.2 71.5 132.6 71.5C130.3 71.5 128.1 71.2 126.5 70.6V62.3C128 62.7 129.6 63 131.3 63C135.4 63 137.7 61.2 139.7 57L140.4 55.6L122 19Z" />
        {/* v */}
        <path d="M172.6 19H183.4L196.2 47.2L208.9 19H219.3L201 58H191.2L172.6 19Z" />
        {/* i stem */}
        <path d="M227.2 19H237V58H227.2V19Z" />
        {/* a */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M264.2 59C253.3 59 246.4 53.7 246.4 46.1C246.4 38.4 252.6 34.1 264.7 33.4L275.2 32.8V31.6C275.2 27.6 272.2 25.5 266.4 25.5C261 25.5 257.6 27.2 256.2 30.2L247.6 27.9C250.1 21.4 256.6 17.8 266.8 17.8C278.3 17.8 284.8 23.1 284.8 33.1V58H275.6V52.5C273 56.6 269 59 264.2 59ZM266.2 51.6C271.6 51.6 275.2 48.2 275.2 43.2V39.6L266.1 40.2C259.4 40.6 256.4 42.5 256.4 46C256.4 49.5 259.7 51.6 266.2 51.6Z"
        />
      </g>
      {/* Slanted parallelogram `i` dot echoing the diagonal cut of the P mark */}
      <path d="M230.6 4.2H240.2L235.2 13.4H225.6L230.6 4.2Z" fill="var(--brand-primary)" />
    </svg>
  );
}

/**
 * Primary geometric folded P symbol with #82A9ED -> #5B7FD6 gradient.
 */
export function PolyviaLogo({
  className = 'h-7 w-7',
  mono = false,
}: BrandProps & { mono?: boolean }) {
  if (mono) {
    return (
      <svg viewBox="0 0 128 128" fill="none" aria-hidden="true" className={className}>
        <path
          d="M43 17 H72 A30.5 30.5 0 0 1 102.5 47.5 A30.5 30.5 0 0 1 72 78 H60 V56 H72 A9.5 9.5 0 0 0 72 37 H22 Z"
          fill="currentColor"
        />
        <path d="M43 52 H54.5 V76 L22 108.5 V73 Z" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 128 128" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="pm-arch" x1="22" y1="16" x2="103" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9BC3FA" />
          <stop offset="52%" stopColor="#82A9ED" />
          <stop offset="100%" stopColor="#5B7FD6" />
        </linearGradient>
        <linearGradient id="pm-fold" x1="56" y1="46" x2="92" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2D4C9E" />
          <stop offset="65%" stopColor="#476BC4" />
          <stop offset="100%" stopColor="#5B7FD6" />
        </linearGradient>
        <linearGradient id="pm-stem" x1="22" y1="112" x2="58" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8EB8F7" />
          <stop offset="55%" stopColor="#6B93E3" />
          <stop offset="100%" stopColor="#4C70C8" />
        </linearGradient>
      </defs>
      <path d="M56 54 H72 A10 10 0 0 0 82 47.5 H101 A29.5 29.5 0 0 1 72 78 H56 Z" fill="url(#pm-fold)" />
      <path d="M43 17 H72 A30.5 30.5 0 0 1 102.5 47.5 A30.5 30.5 0 0 1 72 78 H56 V56 H72 A9.5 9.5 0 0 0 72 37 H22 Z" fill="url(#pm-arch)" />
      <path d="M45 52 H58 V78 L22 112.5 V75 Z" fill="url(#pm-stem)" />
    </svg>
  );
}

export { PolyviaLogo as PolyviaMark };

/**
 * Tiny angled parallelogram slash mark matching the brand kit diagonal cut.
 */
function BrandSlashMark() {
  return (
    <svg
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      className="h-[8px] w-[8px] shrink-0 translate-y-[4px]"
    >
      <path d="M3.2 1H9.2L6.2 9H0.2L3.2 1Z" fill="var(--brand-primary)" />
    </svg>
  );
}

interface BrandHeadingProps {
  variant: 'study' | 'pyqs' | 'gag';
}

/**
 * Unified top-level header identity across all three main tabs.
 */
export function BrandHeading({ variant }: BrandHeadingProps) {
  if (variant === 'study') {
    return (
      <h1 className="flex items-center gap-2 text-[var(--text-primary)]">
        <PolyviaLogo className="h-[27px] w-[27px] shrink-0" />
        <PolyviaWordmark className="h-[23px] w-auto translate-y-[1px]" />
      </h1>
    );
  }

  const label = variant === 'pyqs' ? 'PYQs' : 'GAG';
  return (
    <h1 className="flex items-center gap-1.5 text-[26px] font-bold leading-none tracking-[-0.035em] text-[var(--text-primary)]">
      <span>{label}</span>
      <BrandSlashMark />
    </h1>
  );
}
