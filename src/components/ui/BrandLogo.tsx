import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  light?: boolean;
  isAdmin?: boolean;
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
    {/* Outer Triangle Profile in Brand Orange */}
    <path
      d="M3 41 25 3l22 38H34l-9-16-9 16H3Z"
      className="fill-[#FF6B18] transition-colors duration-300 group-hover:fill-[#FF8238]"
    />
    {/* Inner Mountain Ridge in Steel Slate */}
    <path
      d="m16 41 9-16 9 16"
      className={`stroke-[2.75] ${ridgeClassName}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  light = false,
  isAdmin = false,
  className = '',
  showSubtitle = true,
}) => {
  return (
    <Link to={isAdmin ? '/admin' : '/'} className={`group flex items-center gap-2.5 sm:gap-3.5 select-none ${className}`}>
      {/* Geometric Mountain / Mining Peak Icon (50:46 natural ratio preserved) */}
      <div className="relative w-9 h-[33px] sm:w-10 sm:h-9 flex-shrink-0 transition-transform duration-300 group-hover:scale-105">
        <BrandMark ridgeClassName={light ? 'stroke-[#B9C0C9]' : 'stroke-[#4B5563]'} />
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`font-extrabold text-sm sm:text-base tracking-widest uppercase font-sans whitespace-nowrap ${
            light ? 'text-[#F5F5F2]' : 'text-[#171717]'
          }`}
        >
          TRIMURTI
        </span>
        {showSubtitle && (
          <span
            className={`text-[8.5px] sm:text-[9.5px] font-bold tracking-[0.2em] uppercase mt-1 group-hover:text-[#FF6B18] transition-colors whitespace-nowrap ${
              light ? 'text-[#B9C0C9]' : 'text-[#626B75]'
            }`}
          >
            {isAdmin ? 'ADMINISTRATION' : 'MINING & INFRASTRUCTURE'}
          </span>
        )}
      </div>
    </Link>
  );
};
