<<<<<<< HEAD
import { useId } from 'react';
=======
>>>>>>> origin/main
import { cn } from '../../lib/utils';

interface WaypointLogoProps {
  className?: string;
  showWordmark?: boolean;
<<<<<<< HEAD
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Geometric Waypoint brand mark: layered rounded prism with an electric blue-cyan
 * compass chevron beacon representing directional student career milestones.
 */
export function WaypointLogo({
  className,
  showWordmark = true,
  showTagline = false,
  size = 'md',
}: WaypointLogoProps) {
  const gradId = useId();
  const sheenId = useId();
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-[13px]' : size === 'lg' ? 'text-xl' : 'text-[15px]';

  return (
    <span
      className={cn(
        'group/logo inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 text-foreground',
        className
      )}
    >
      <span className="relative inline-flex items-center justify-center shrink-0">
        <span
          className="absolute inset-0 rounded-xl bg-gradient-to-br from-sky-500/30 via-cyan-400/20 to-blue-600/30 blur-md opacity-70 transition-opacity duration-300 group-hover/logo:opacity-100"
          aria-hidden="true"
        />
        <svg
          className={cn(
            iconDim,
            'relative shrink-0 transition-transform duration-300 ease-out group-hover/logo:scale-105'
          )}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="50%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
            <linearGradient id={sheenId} x1="8" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {/* Rounded obsidian-navy emblem base */}
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#081020" />
          <rect x="2.75" y="2.75" width="34.5" height="34.5" rx="10.25" stroke={`url(#${gradId})`} strokeWidth="1.6" />
          {/* Soft internal diagonal sheen */}
          <rect x="5" y="5" width="30" height="30" rx="8" fill={`url(#${sheenId})`} />
          {/* Stylized W-compass wings */}
          <path
            d="M10.5 23.5L15.2 13L20 21.5L24.8 13L29.5 23.5"
            stroke="#f8fafc"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Forward waypoint beacon pointer */}
          <path
            d="M20 25.5L23.5 29.5L20 28.1L16.5 29.5L20 25.5Z"
            fill={`url(#${gradId})`}
          />
          {/* Glowing zenith node */}
          <circle cx="20" cy="10.5" r="2" fill="#38bdf8" />
        </svg>
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={cn(textSize, 'font-bold tracking-[0.16em] uppercase flex items-center gap-0.5')}>
            <span>WAY</span>
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              POINT
            </span>
          </span>
          {showTagline && (
            <span className="text-[9px] font-medium tracking-[0.22em] uppercase text-muted-foreground mt-0.5">
              Talent · Projects
            </span>
          )}
=======
  size?: 'sm' | 'md' | 'lg';
}

export function WaypointLogo({
  className,
  showWordmark = true,
  size = 'md',
}: WaypointLogoProps) {
  const iconDim = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-[15px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 text-foreground', className)}>
      <svg
        className={cn(iconDim, 'shrink-0')}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M14 2.5L25.5 14L14 25.5L2.5 14L14 2.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M14 7.5L18.5 15.5L14 13.75L9.5 15.5L14 7.5Z"
          fill="currentColor"
        />
        <circle cx="14" cy="20" r="1.25" fill="currentColor" />
      </svg>
      {showWordmark && (
        <span className={cn(textSize, 'font-semibold tracking-[0.14em] uppercase')}>
          Waypoint
>>>>>>> origin/main
        </span>
      )}
    </span>
  );
}
