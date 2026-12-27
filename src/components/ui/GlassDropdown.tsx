import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface GlassDropdownOption<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
}

interface GlassDropdownProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: GlassDropdownOption<T>[];
  prefix?: string;
  ariaLabel?: string;
  align?: 'left' | 'right';
  className?: string;
  triggerClassName?: string;
}

/**
 * Curved glassmorphic dropdown menu with backdrop blur, smooth open/close
 * transitions, mobile-friendly tap targets, outside-click & Escape handling.
 */
export function GlassDropdown<T extends string>({
  value,
  onChange,
  options,
  prefix,
  ariaLabel,
  align = 'right',
  className,
  triggerClassName,
}: GlassDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'h-10 px-3.5 rounded-full border border-sky-400/25 bg-[#081328]/75 hover:bg-[#0c1d3b]/85 hover:border-sky-400/50 backdrop-blur-xl text-xs font-semibold text-white inline-flex items-center justify-between gap-2.5 shadow-[0_8px_24px_rgba(2,132,199,0.14)] transition-all duration-200 cursor-pointer active:scale-[0.97] whitespace-nowrap',
          open && 'border-sky-400 ring-2 ring-sky-400/25 bg-[#0c1d3b]/95',
          triggerClassName
        )}
      >
        <span className="truncate">
          {prefix && <span className="text-slate-400 font-medium mr-1">{prefix}:</span>}
          <span>{selected?.label}</span>
        </span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-sky-300 shrink-0 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      <div
        role="listbox"
        aria-label={ariaLabel}
        className={cn(
          'absolute top-[calc(100%+8px)] z-50 min-w-[180px] max-w-[calc(100vw-2rem)] rounded-2xl border border-sky-400/30 bg-[#071226]/92 backdrop-blur-2xl p-1.5 shadow-[0_18px_48px_rgba(2,6,23,0.65)] origin-top transition-all duration-200 ease-out',
          align === 'right' ? 'right-0' : 'left-0',
          open
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-95 -translate-y-1.5 pointer-events-none'
        )}
      >
        <div className="max-h-60 overflow-y-auto space-y-0.5 wp-no-scrollbar">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'w-full px-3 py-2.5 rounded-xl text-left text-xs flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer',
                  active
                    ? 'bg-sky-500/22 text-white font-bold border border-sky-400/35'
                    : 'text-slate-300 hover:bg-white/[0.08] hover:text-white border border-transparent'
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate">{opt.label}</span>
                  {opt.sublabel && (
                    <span className="block text-[10px] text-slate-400 truncate mt-0.5">
                      {opt.sublabel}
                    </span>
                  )}
                </span>
                {active && <Check className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
