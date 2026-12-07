import React from 'react';

interface AtlasLogoProps {
  size?: number;
  className?: string;
}

/**
 * Atlas Brand Emblem:
 * Pure black canvas with solid white globe sphere and solid white geometric 'A'
 * separated by a crisp black apex outline, matching the user's logo geometry.
 */
export const AtlasLogo: React.FC<AtlasLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Atlas Logo"
    >
      {/* Pure black background */}
      <rect width="100" height="100" rx="22" fill="#000000" />

      {/* Solid white sphere behind the apex */}
      <circle cx="50" cy="40" r="24" fill="#FFFFFF" />

      {/* Crisp black separation wedge around the A's outer apex */}
      <path d="M50 28L75 74H25L50 28Z" fill="#000000" />

      {/* Solid white geometric 'A' */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M50 37L75 82H62.5L57 71.5H43L37.5 82H25L50 37ZM50 54.5L45.5 63.5H54.5L50 54.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};
