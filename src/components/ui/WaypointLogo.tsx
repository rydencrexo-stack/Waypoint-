import { cn } from '../../lib/utils';

interface WaypointLogoProps {
  className?: string;
  showWordmark?: boolean;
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
        </span>
      )}
    </span>
  );
}
