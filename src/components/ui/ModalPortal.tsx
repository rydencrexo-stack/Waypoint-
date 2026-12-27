import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';

interface ModalPortalProps {
  onClose?: () => void;
  closeDisabled?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Renders a dialog directly into document.body so it is NEVER trapped inside
 * transformed/animated dashboard containers. Locks background scrolling,
 * supports Escape to close, and centers strictly inside the visible viewport.
 */
export function ModalPortal({
  onClose,
  closeDisabled = false,
  ariaLabel,
  children,
  className,
}: ModalPortalProps) {
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose && !closeDisabled) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, closeDisabled]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[120] h-[100dvh] w-screen flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md overscroll-contain',
        className
      )}
      onClick={() => {
        if (onClose && !closeDisabled) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        className="w-full flex items-center justify-center max-h-full wp-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
