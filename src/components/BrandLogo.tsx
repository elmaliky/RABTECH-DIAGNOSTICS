import { useState } from 'react';

interface BrandLogoProps {
  logoUrl?: string | null;
  size?: number;
  variant?: 'default' | 'light';
}

export function BrandLogo({ logoUrl, size = 34, variant = 'default' }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (logoUrl && !imgError) {
    return (
      <img
        src={logoUrl}
        alt="Rabtech Diagnostics logo"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        style={{ width: size, height: size }}
        className="object-contain rounded-md shrink-0 bg-white/95 p-0.5"
      />
    );
  }

  const primary = variant === 'light' ? '#FFFFFF' : '#0B2545';
  const accent = variant === 'light' ? '#5EEAD4' : '#0D9488';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Precision clinical hexagon emblem */}
      <path
        d="M20 3L34.7224 11.5V28.5L20 37L5.27757 28.5V11.5L20 3Z"
        stroke={primary}
        strokeWidth="2.4"
        fill={variant === 'light' ? 'rgba(255,255,255,0.08)' : '#F3F7FB'}
      />
      {/* Stylized laboratory diagnostic cross & flask neck geometry */}
      <path
        d="M16.5 11.5H23.5M18 11.5V17.2L13.2 25.4C12.6 26.4 13.3 27.7 14.5 27.7H25.5C26.7 27.7 27.4 26.4 26.8 25.4L22 17.2V11.5"
        stroke={primary}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Precision meniscus / analytical wave */}
      <path
        d="M14.8 23.2H25.2"
        stroke={accent}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20.4" r="1.4" fill={accent} />
    </svg>
  );
}
