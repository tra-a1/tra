import React from 'react';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Original TraTube play-emblem logo:
 * - Black primary rounded badge on light theme (clean crisp inverted white badge on dark theme)
 * - Diagonal chamfer cut notch on top-right differentiates it clearly from YouTube's official logo
 * - Crisp bold geometric wordmark "TraTube"
 */
export const TraTubeLogo: React.FC<LogoProps> = ({ compact = false, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2 select-none shrink-0 ${className}`}>
      <svg
        width="34"
        height="24"
        viewBox="0 0 48 34"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="0"
          y="0"
          width="48"
          height="34"
          rx="10"
          className="fill-[#0F0F0F] dark:fill-white transition-colors"
        />
        <path
          d="M35 0H38C43.523 0 48 4.477 48 10V13L35 0Z"
          className="fill-[#2E2E2E] dark:fill-[#D4D4D4] transition-colors"
        />
        <path
          d="M19.2 10.6C19.2 9.42 20.48 8.68 21.5 9.28L32.2 15.68C33.2 16.28 33.2 17.72 32.2 18.32L21.5 24.72C20.48 25.32 19.2 24.58 19.2 23.4V10.6Z"
          className="fill-white dark:fill-[#0F0F0F] transition-colors"
        />
      </svg>
      {!compact && (
        <span className="text-[19px] font-extrabold tracking-[-0.04em] leading-none text-[#0F0F0F] dark:text-white">
          TraTube
        </span>
      )}
    </span>
  );
};
