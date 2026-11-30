import React from 'react';
import { Link } from 'react-router-dom';
import trimurtiLogo from '../../assets/trimurti-loading-logo.png';

interface BrandLogoProps {
  light?: boolean;
  isAdmin?: boolean;
  size?: 'nav' | 'footer' | 'admin';
  className?: string;
  showSubtitle?: boolean;
}

interface BrandMarkProps {
  className?: string;
  ridgeClassName?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-full h-full',
  ridgeClassName = 'stroke-[#4B5563]',
}) => (
  <svg viewBox="0 0 50 46" aria-hidden="true" className={`fill-none ${className}`}>
    <path
      d="M3 41 25 3l22 38H34l-9-16-9 16H3Z"
      className="fill-[#FF6B18] transition-colors duration-300 group-hover:fill-[#FF8238]"
    />
    <path
      d="m16 41 9-16 9 16"
      className={`stroke-[2.75] ${ridgeClassName}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  isAdmin = false,
  size,
  className = '',
}) => {
  const effectiveSize = size ?? (isAdmin ? 'admin' : 'nav');
  const sizeClass =
    effectiveSize === 'footer'
      ? 'h-12 sm:h-14 max-w-[230px] sm:max-w-[260px]'
      : effectiveSize === 'admin'
        ? 'h-9 sm:h-10 max-w-[165px] sm:max-w-[190px]'
        : 'h-9 sm:h-10 xl:h-11 max-w-[155px] sm:max-w-[185px] xl:max-w-[205px]';

  return (
    <Link
      to={isAdmin ? '/admin' : '/'}
      className={`group inline-flex items-center gap-2.5 select-none flex-shrink-0 ${className}`}
      aria-label={
        isAdmin
          ? 'TRIMURTI MINING AND INFRASTRUCTURE Admin Portal'
          : 'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED'
      }
    >
      <img
        src={trimurtiLogo}
        alt="TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED"
        loading="eager"
        decoding="async"
        draggable={false}
        className={`${sizeClass} aspect-[1002/262] w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]`}
      />
      {isAdmin && (
        <span className="px-2 py-0.5 text-[9px] font-bold tracking-[0.18em] uppercase bg-[#FF6B18]/10 text-[#FF6B18] border border-[#FF6B18]/30 whitespace-nowrap">
          Admin
        </span>
      )}
    </Link>
  );
};
