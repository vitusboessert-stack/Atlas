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
    <span
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-[22%] overflow-hidden bg-black shrink-0 select-none ${className}`}
    >
      <img
        src={`${import.meta.env.BASE_URL}assets/aistudio/image_3254c5e2.png`}
        alt="Atlas Logo"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-cover"
      />
    </span>
  );
};
