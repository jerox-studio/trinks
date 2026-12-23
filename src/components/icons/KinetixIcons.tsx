import React from 'react';

export interface IconProps {
  className?: string;
  size?: number;
  strokeWidth?: number;
}

/**
 * Minimal architectural brand mark for KINETIX.
 * Dual-bevel isometric triangular apex with electric green pivot axis.
 */
export const KinetixBrandMark: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M5 24L13.5 7H18.5L27 24H21.2L16 13.4L10.8 24H5Z"
      fill="currentColor"
    />
    <path d="M12 24L16 15.8L20 24H12Z" fill="currentColor" fillOpacity="0.22" />
    <circle cx="16" cy="21" r="2.6" fill="#ff5a0a" />
  </svg>
);

const BaseSvg: React.FC<IconProps & { children: React.ReactNode }> = ({
  className = '',
  size = 20,
  strokeWidth = 1.6,
  children,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="square"
    strokeLinejoin="miter"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const IconHome: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M3 10.5L12 3L21 10.5V20.5H14.5V14.5H9.5V20.5H3V10.5Z" />
    <path d="M12 3V20.5" strokeOpacity="0.2" />
  </BaseSvg>
);

export const IconCatalog: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <rect x="3" y="3" width="7.5" height="7.5" />
    <rect x="13.5" y="3" width="7.5" height="7.5" fill="currentColor" fillOpacity="0.12" />
    <rect x="3" y="13.5" width="7.5" height="7.5" fill="currentColor" fillOpacity="0.12" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" />
  </BaseSvg>
);

export const IconSearch: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <circle cx="10.5" cy="10.5" r="3" strokeOpacity="0.25" />
    <path d="M15.4 15.4L20.5 20.5" />
  </BaseSvg>
);

export const IconAccount: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <circle cx="12" cy="8" r="3.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M4.5 20.5C4.5 16.5 7.8 14 12 14C16.2 14 19.5 16.5 19.5 20.5" />
    <path d="M12 14V20.5" strokeOpacity="0.18" />
  </BaseSvg>
);

export const IconHeart: React.FC<IconProps & { filled?: boolean }> = ({
  filled = false,
  ...p
}) => (
  <BaseSvg {...p}>
    <path
      d="M12 20L4.4 12.6C2.4 10.6 2.4 7.4 4.4 5.4C6.4 3.4 9.6 3.4 11.6 5.4L12 5.8L12.4 5.4C14.4 3.4 17.6 3.4 19.6 5.4C21.6 7.4 21.6 10.6 19.6 12.6L12 20Z"
      fill={filled ? 'currentColor' : 'none'}
      fillOpacity={filled ? 1 : 0}
    />
  </BaseSvg>
);

export const IconCart: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M3 4.5H6L8.2 15H18.5L21 7H6.8" />
    <path d="M7.2 9.5H19.8" strokeOpacity="0.25" />
    <circle cx="9.5" cy="19" r="1.5" />
    <circle cx="17.5" cy="19" r="1.5" />
  </BaseSvg>
);

export const IconSettings: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <polygon
      points="12,3 19.5,7.5 19.5,16.5 12,21 4.5,16.5 4.5,7.5"
      fill="currentColor"
      fillOpacity="0.08"
    />
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3V9M12 15V21" strokeOpacity="0.22" />
  </BaseSvg>
);

export const IconFilter: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M3 6H21" />
    <path d="M6 12H18" />
    <path d="M9.5 18H14.5" />
    <rect x="14" y="4.5" width="3" height="3" fill="currentColor" />
    <rect x="7.5" y="10.5" width="3" height="3" fill="currentColor" />
  </BaseSvg>
);

export const IconMountain: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M2 19L9 6L14 14L17 9.5L22 19H2Z" fill="currentColor" fillOpacity="0.08" />
    <path d="M9 6L11.5 10.5L9 13L6.5 10.5L9 6Z" strokeOpacity="0.4" />
  </BaseSvg>
);

export const IconBicycle: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <circle cx="5.5" cy="16" r="3.5" />
    <circle cx="18.5" cy="16" r="3.5" />
    <path d="M5.5 16L10.5 9.5H15L18.5 16" />
    <path d="M10.5 9.5L11.8 16H5.5" />
    <path d="M14.2 7H16.8L18.5 16" />
    <path d="M9 9.5H11.5" />
  </BaseSvg>
);

export const IconSuspension: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <rect x="9.5" y="2.5" width="5" height="4" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 6.5V8.5M8.5 9.5L15.5 11.2L8.5 12.9L15.5 14.6L8.5 16.3L12 17.5" />
    <rect x="9.5" y="17.5" width="5" height="4" fill="currentColor" fillOpacity="0.14" />
  </BaseSvg>
);

export const IconWheel: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="6.2" strokeOpacity="0.24" />
    <circle cx="12" cy="12" r="2" fill="currentColor" fillOpacity="0.25" />
    <path d="M12 3V10M12 14V21M3 12H10M14 12H21" strokeOpacity="0.55" />
  </BaseSvg>
);

export const IconDelivery: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <polygon points="12,3 20.5,7.5 20.5,16.5 12,21 3.5,16.5 3.5,7.5" fill="currentColor" fillOpacity="0.06" />
    <path d="M3.5 7.5L12 12L20.5 7.5" />
    <path d="M12 12V21" />
    <path d="M7.8 5.2L16.2 9.8" strokeOpacity="0.35" />
  </BaseSvg>
);

export const IconSecurity: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M12 3L20 6.5V12C20 16.8 16.6 19.9 12 21.5C7.4 19.9 4 16.8 4 12V6.5L12 3Z" fill="currentColor" fillOpacity="0.07" />
    <path d="M8.5 12.2L11 14.7L15.8 9.8" />
  </BaseSvg>
);

export const IconContact: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <rect x="3" y="5" width="18" height="14" fill="currentColor" fillOpacity="0.06" />
    <path d="M3 5L12 13L21 5" />
    <path d="M3 19L9 13M21 19L15 13" strokeOpacity="0.28" />
  </BaseSvg>
);

export const IconCompare: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M4 7H17M13.5 3.5L17 7L13.5 10.5" />
    <path d="M20 17H7M10.5 13.5L7 17L10.5 20.5" />
  </BaseSvg>
);

export const IconCube3D: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <polygon points="12,2.5 20.5,7.2 20.5,16.8 12,21.5 3.5,16.8 3.5,7.2" fill="currentColor" fillOpacity="0.08" />
    <path d="M3.5 7.2L12 12L20.5 7.2" />
    <path d="M12 12V21.5" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </BaseSvg>
);

export const IconArrowRight: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M4 12H19" />
    <path d="M13 6L19 12L13 18" />
  </BaseSvg>
);

export const IconClose: React.FC<IconProps> = (p) => (
  <BaseSvg {...p}>
    <path d="M5 5L19 19M19 5L5 19" />
  </BaseSvg>
);
