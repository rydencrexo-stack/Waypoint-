import React from 'react';
import { cn } from '../../lib/utils';

interface SidebarIconProps {
  id: string;
  active?: boolean;
  className?: string;
}

/**
 * Custom animated duotone SVG icons inspired by Flaticon duotone vectors and
 * Uiverse hover/active motion. Self-contained inline SVGs guarantee zero broken
 * external images, CORS issues, or CDN downtime.
 */
export function SidebarIcon({ id, active = false, className }: SidebarIconProps) {
  const baseClass = cn(
    'w-[19px] h-[19px] shrink-0 wp-nav-icon transition-transform duration-300 ease-out',
    active && 'wp-nav-icon-active scale-105',
    className
  );
  const accentFill = active ? 'currentColor' : 'currentColor';
  const softOpacity = active ? 0.28 : 0.14;

  const renderGlyph = (): React.ReactNode => {
    switch (id) {
      case 'overview':
        return (
          <>
            <rect x="3" y="3" width="8" height="8" rx="2.5" fill={accentFill} fillOpacity={softOpacity} />
            <rect x="3" y="3" width="8" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.65" />
            <rect x="13" y="3" width="8" height="5" rx="2" stroke="currentColor" strokeWidth="1.65" className="wp-icon-part-1" />
            <rect x="13" y="10" width="8" height="11" rx="2.5" fill={accentFill} fillOpacity={softOpacity} />
            <rect x="13" y="10" width="8" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.65" />
            <rect x="3" y="13" width="8" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.65" className="wp-icon-part-2" />
          </>
        );
      case 'discover':
      case 'talent':
        return (
          <>
            <circle cx="11" cy="11" r="7" fill={accentFill} fillOpacity={softOpacity} />
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.65" />
            <path d="M16.5 16.5L20.5 20.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="wp-icon-part-1" />
            <path d="M11 8V11L13 12.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'active':
      case 'projects':
        return (
          <>
            <rect x="3" y="7" width="18" height="13" rx="3" fill={accentFill} fillOpacity={softOpacity} />
            <rect x="3" y="7" width="18" height="13" rx="3" stroke="currentColor" strokeWidth="1.65" />
            <path d="M8.5 7V5.5C8.5 4.67 9.17 4 10 4H14C14.83 4 15.5 4.67 15.5 5.5V7" stroke="currentColor" strokeWidth="1.65" className="wp-icon-part-1" />
            <path d="M3 12.5H21" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.65" />
            <circle cx="12" cy="12.5" r="1.5" fill="currentColor" />
          </>
        );
      case 'post':
        return (
          <>
            <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill={accentFill} fillOpacity={softOpacity} />
            <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.65" />
            <path d="M12 8V16M8 12H16" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="wp-icon-part-1" />
          </>
        );
      case 'applications':
      case 'applicants':
      case 'approvals':
        return (
          <>
            <path d="M6 3.5H15L19 7.5V19C19 20.1 18.1 21 17 21H6C4.9 21 4 20.1 4 19V5.5C4 4.4 4.9 3.5 6 3.5Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M6 3.5H15L19 7.5V19C19 20.1 18.1 21 17 21H6C4.9 21 4 20.1 4 19V5.5C4 4.4 4.9 3.5 6 3.5Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
            <path d="M8.5 13L11 15.5L15.5 10.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'saved':
        return (
          <>
            <path d="M6.5 4H17.5C18.33 4 19 4.67 19 5.5V20L12 15.8L5 20V5.5C5 4.67 5.67 4 6.5 4Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M6.5 4H17.5C18.33 4 19 4.67 19 5.5V20L12 15.8L5 20V5.5C5 4.67 5.67 4 6.5 4Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
            <circle cx="12" cy="9.5" r="1.4" fill="currentColor" className="wp-icon-part-1" />
          </>
        );
      case 'portfolio':
        return (
          <>
            <rect x="3" y="4" width="18" height="16" rx="3" fill={accentFill} fillOpacity={softOpacity} />
            <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.65" />
            <circle cx="8.5" cy="9.5" r="1.8" stroke="currentColor" strokeWidth="1.5" />
            <path d="M5 17L9.5 12.8L13 16L16.2 13L19 16.2" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'matching':
        return (
          <>
            <path d="M12 3L14.3 9.2L20.5 11.5L14.3 13.8L12 20L9.7 13.8L3.5 11.5L9.7 9.2L12 3Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M12 3L14.3 9.2L20.5 11.5L14.3 13.8L12 20L9.7 13.8L3.5 11.5L9.7 9.2L12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'messages':
        return (
          <>
            <path d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V14.5C20 15.88 18.88 17 17.5 17H9.5L5 20.5V17H6.5C5.12 17 4 15.88 4 14.5V6.5Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V14.5C20 15.88 18.88 17 17.5 17H9.5L5 20.5V17" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="9" cy="10.5" r="1.1" fill="currentColor" className="wp-icon-part-1" />
            <circle cx="12.5" cy="10.5" r="1.1" fill="currentColor" />
            <circle cx="16" cy="10.5" r="1.1" fill="currentColor" className="wp-icon-part-2" />
          </>
        );
      case 'earnings':
      case 'payments':
      case 'transactions':
        return (
          <>
            <rect x="2.8" y="5" width="18.4" height="14" rx="3.2" fill={accentFill} fillOpacity={softOpacity} />
            <rect x="2.8" y="5" width="18.4" height="14" rx="3.2" stroke="currentColor" strokeWidth="1.65" />
            <path d="M3 9.2H21" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.7" />
            <rect x="14.5" y="12.5" width="5" height="3.2" rx="1.2" fill="currentColor" className="wp-icon-part-1" />
            <path d="M6.5 14.2H10" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
          </>
        );
      case 'reviews':
        return (
          <>
            <path d="M12 3.5L14.6 8.8L20.5 9.6L16.2 13.7L17.3 19.5L12 16.7L6.7 19.5L7.8 13.7L3.5 9.6L9.4 8.8L12 3.5Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M12 3.5L14.6 8.8L20.5 9.6L16.2 13.7L17.3 19.5L12 16.7L6.7 19.5L7.8 13.7L3.5 9.6L9.4 8.8L12 3.5Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'profile':
      case 'students':
      case 'businesses':
        return (
          <>
            <circle cx="12" cy="8.2" r="3.6" fill={accentFill} fillOpacity={softOpacity} />
            <circle cx="12" cy="8.2" r="3.6" stroke="currentColor" strokeWidth="1.65" className="wp-icon-part-1" />
            <path d="M5 19.5C5.6 15.8 8.5 13.6 12 13.6C15.5 13.6 18.4 15.8 19 19.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
          </>
        );
      case 'safety':
      case 'disputes':
      case 'reports':
        return (
          <>
            <path d="M12 3.8L20.5 18.8H3.5L12 3.8Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M12 3.8L20.5 18.8H3.5L12 3.8Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
            <path d="M12 9.5V13.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="wp-icon-part-1" />
            <circle cx="12" cy="16" r="1" fill="currentColor" />
          </>
        );
      case 'settings':
      case 'audit':
        return (
          <>
            <circle cx="12" cy="12" r="3.2" fill={accentFill} fillOpacity={softOpacity} />
            <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.65" />
            <path
              d="M12 3V5.2M12 18.8V21M3 12H5.2M18.8 12H21M5.6 5.6L7.2 7.2M16.8 16.8L18.4 18.4M18.4 5.6L16.8 7.2M7.2 16.8L5.6 18.4"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              className="wp-icon-spin"
            />
          </>
        );
      case 'analytics':
        return (
          <>
            <rect x="4" y="13" width="3.8" height="7" rx="1.4" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.5" />
            <rect x="10.1" y="7" width="3.8" height="13" rx="1.4" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.5" className="wp-icon-part-1" />
            <rect x="16.2" y="10" width="3.8" height="10" rx="1.4" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.5" className="wp-icon-part-2" />
          </>
        );
      case 'hired':
        return (
          <>
            <circle cx="9.5" cy="8.5" r="3.2" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" />
            <path d="M3.5 19C4.1 15.8 6.4 14 9.5 14C11.4 14 13 14.7 14.1 15.9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
            <path d="M15.2 13.5L17.2 15.5L21 11.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'explore':
        return (
          <>
            <circle cx="12" cy="12" r="8.2" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" />
            <path d="M15.4 8.6L13.6 13.6L8.6 15.4L10.4 10.4L15.4 8.6Z" fill="currentColor" fillOpacity="0.85" className="wp-icon-part-1" />
          </>
        );
      case 'completed':
        return (
          <>
            <circle cx="12" cy="12" r="8.2" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" />
            <path d="M8.5 12.2L11 14.7L15.8 9.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'skills':
      case 'arena':
      case 'verification':
        return (
          <>
            <path d="M12 2.8L19.5 6V12C19.5 16.8 16.2 20.1 12 21.4C7.8 20.1 4.5 16.8 4.5 12V6L12 2.8Z" fill={accentFill} fillOpacity={softOpacity} />
            <path d="M12 2.8L19.5 6V12C19.5 16.8 16.2 20.1 12 21.4C7.8 20.1 4.5 16.8 4.5 12V6L12 2.8Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
            <path d="M9 12.2L11.2 14.5L15.4 9.8" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className="wp-icon-part-1" />
          </>
        );
      case 'my-projects':
        return (
          <>
            <path d="M3.5 7C3.5 5.62 4.62 4.5 6 4.5H9.5L11.5 7H18C19.38 7 20.5 8.12 20.5 9.5V17.5C20.5 18.88 19.38 20 18 20H6C4.62 20 3.5 18.88 3.5 17.5V7Z" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
            <path d="M8.5 13.5H15.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" className="wp-icon-part-1" />
          </>
        );
      case 'collections':
        return (
          <>
            <path d="M6.5 4H17.5C18.33 4 19 4.67 19 5.5V20L12 15.8L5 20V5.5C5 4.67 5.67 4 6.5 4Z" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
            <circle cx="12" cy="9.5" r="1.4" fill="currentColor" className="wp-icon-part-1" />
          </>
        );
      case 'history':
        return (
          <>
            <path d="M4.5 12C4.5 7.86 7.86 4.5 12 4.5C16.14 4.5 19.5 7.86 19.5 12C19.5 16.14 16.14 19.5 12 19.5C9.4 19.5 7.1 18.18 5.76 16.17" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
            <path d="M4.5 7.5V12H9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="wp-icon-part-1" />
            <path d="M12 8.2V12.2L14.8 13.8" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
          </>
        );
      case 'logs':
        return (
          <>
            <rect x="4.5" y="3.5" width="15" height="17" rx="3" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" />
            <path d="M8.5 8.5H15.5M8.5 12H15.5M8.5 15.5H12.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" className="wp-icon-part-1" />
          </>
        );
      case 'workspace':
      case 'workspaces':
        return (
          <>
            <rect x="3" y="4" width="18" height="16" rx="3" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" />
            <path d="M3 9H21M9 9V20" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.8" />
            <path d="M12.5 13.5H17.5M12.5 16.5H15.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" className="wp-icon-part-1" />
          </>
        );
      default:
        return (
          <>
            <circle cx="12" cy="12" r="7.5" fill={accentFill} fillOpacity={softOpacity} stroke="currentColor" strokeWidth="1.65" />
            <circle cx="12" cy="12" r="2" fill="currentColor" className="wp-icon-part-1" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={baseClass}
      aria-hidden="true"
    >
      {renderGlyph()}
    </svg>
  );
}
