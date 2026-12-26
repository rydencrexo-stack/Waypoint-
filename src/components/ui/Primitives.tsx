import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { CountUpValue } from './CountUpNumber';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-primary text-primary-foreground hover:bg-primary-hover border border-transparent font-semibold wp-btn-primary active:scale-[0.97]',
    secondary:
      'bg-secondary text-secondary-foreground hover:opacity-95 border border-border font-medium wp-btn-secondary active:scale-[0.97]',
    outline:
      'bg-surface/65 backdrop-blur-md text-foreground hover:bg-surface-secondary border border-border hover:border-border-strong font-medium wp-btn-outline active:scale-[0.98]',
    ghost:
      'bg-transparent text-muted-foreground hover:text-foreground hover:bg-surface-secondary/75 border border-transparent font-medium active:scale-[0.98]',
    danger:
      'bg-destructive-bg text-destructive hover:bg-destructive-hover border border-destructive-border font-semibold wp-btn-danger active:scale-[0.97]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-sm',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none disabled:shadow-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-xl bg-input-bg backdrop-blur-md border border-border px-3.5 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground transition-all focus:border-border-strong focus:outline-none disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl bg-input-bg backdrop-blur-md border border-border px-3.5 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground transition-all focus:border-border-strong focus:outline-none disabled:opacity-50 resize-y min-h-[96px]',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-xl bg-input-bg backdrop-blur-md border border-border px-3.5 py-2.5 text-sm text-foreground transition-all focus:border-border-strong focus:outline-none disabled:opacity-50 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export interface GlassSelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: GlassSelectOption[];
  placeholder?: string;
  labelPrefix?: string;
  className?: string;
  menuClassName?: string;
}

export function GlassSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  labelPrefix,
  className,
  menuClassName,
}: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selected = options.find((opt) => opt.value === value);

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'wp-glass w-full flex items-center justify-between gap-2.5 rounded-2xl px-4 py-2.5 text-sm text-foreground transition-all duration-200 cursor-pointer active:scale-[0.99]',
          open ? 'border-border-strong ring-2 ring-primary/20' : 'hover:border-border-strong'
        )}
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          {labelPrefix && (
            <span className="text-xs font-medium text-subtle-foreground shrink-0">{labelPrefix}</span>
          )}
          <span className="font-medium truncate">{selected?.label || placeholder}</span>
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-200',
            open && 'rotate-180 text-foreground'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            'wp-pop-in wp-glass-strong absolute left-0 right-0 mt-2 z-40 rounded-2xl p-1.5 max-h-[260px] overflow-y-auto',
            menuClassName
          )}
        >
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
                  'w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-left transition-all cursor-pointer',
                  active
                    ? 'bg-primary text-primary-foreground font-semibold wp-btn-primary'
                    : 'text-foreground hover:bg-surface-secondary/80'
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate">{opt.label}</span>
                  {opt.hint && (
                    <span
                      className={cn(
                        'block text-[11px] truncate',
                        active ? 'opacity-80' : 'text-subtle-foreground'
                      )}
                    >
                      {opt.hint}
                    </span>
                  )}
                </span>
                {active && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface StripedProgressBarProps {
  percent: number;
  variant?: 'primary' | 'success';
  size?: 'sm' | 'md';
  className?: string;
}

export function StripedProgressBar({
  percent,
  variant = 'primary',
  size = 'md',
  className,
}: StripedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={cn(
        'w-full rounded-full overflow-hidden wp-striped-track',
        size === 'sm' ? 'h-2.5' : 'h-4',
        className
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          'h-full rounded-full transition-all duration-500 ease-out',
          variant === 'success' ? 'wp-striped-fill-success' : 'wp-striped-fill'
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-xs font-medium text-muted-foreground mb-1.5', className)}
      {...props}
    />
  );
}

interface StatusTextProps {
  status: string;
  className?: string;
}

const STATUS_LABEL_MAP: Record<string, { label: string; color: string }> = {
  open: { label: 'Open', color: 'text-success' },
  active: { label: 'Active', color: 'text-success' },
  accepted: { label: 'Accepted', color: 'text-success' },
  approved: { label: 'Approved', color: 'text-success' },
  completed: { label: 'Completed', color: 'text-success' },
  verified: { label: 'Verified', color: 'text-success' },
  resolved: { label: 'Resolved', color: 'text-success' },
  shortlisted: { label: 'Shortlisted', color: 'text-info' },
  in_progress: { label: 'In Progress', color: 'text-info' },
  escrow: { label: 'In Escrow', color: 'text-info' },
  submitted: { label: 'Submitted', color: 'text-warning' },
  under_review: { label: 'Under Review', color: 'text-warning' },
  pending: { label: 'Pending', color: 'text-warning' },
  pending_review: { label: 'Pending Review', color: 'text-warning' },
  reviewing: { label: 'Under Review', color: 'text-warning' },
  negotiating: { label: 'Negotiating', color: 'text-info' },
  awaiting_gateway: { label: 'Awaiting Gateway', color: 'text-warning' },
  pending_configuration: { label: 'Pending Setup', color: 'text-warning' },
  requested: { label: 'Requested', color: 'text-warning' },
  processing: { label: 'Processing', color: 'text-info' },
  revision_requested: { label: 'Revision Requested', color: 'text-warning' },
  draft: { label: 'Draft', color: 'text-muted-foreground' },
  closed: { label: 'Closed', color: 'text-muted-foreground' },
  withdrawn: { label: 'Withdrawn', color: 'text-subtle-foreground' },
  dismissed: { label: 'Dismissed', color: 'text-muted-foreground' },
  action_taken: { label: 'Action Taken', color: 'text-success' },
  rejected: { label: 'Rejected', color: 'text-destructive' },
  suspended: { label: 'Suspended', color: 'text-destructive' },
  disputed: { label: 'Disputed', color: 'text-destructive' },
  failed: { label: 'Failed', color: 'text-destructive' },
  refunded: { label: 'Refunded', color: 'text-muted-foreground' },
};

export function StatusText({ status, className }: StatusTextProps) {
  const meta = STATUS_LABEL_MAP[status] ?? {
    label: status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    color: 'text-muted-foreground',
  };
  return (
    <span className={cn('text-xs font-semibold whitespace-nowrap', meta.color, className)}>
      {meta.label}
    </span>
  );
}

export const StatusBadge = StatusText;

interface StatCellProps {
  label: string;
  value: string | number;
  helper?: string;
}

export function StatCell({ label, value, helper }: StatCellProps) {
  return (
    <div className="wp-glass-card wp-glass-card-hover text-card-foreground rounded-2xl p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold text-card-foreground tracking-tight font-mono tabular-nums">
        <CountUpValue value={value} />
      </p>
      {helper && <p className="mt-1 text-xs text-subtle-foreground">{helper}</p>}
    </div>
  );
}

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: ModalProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
      style={{ backgroundColor: 'var(--overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'wp-pop-in wp-glass-strong w-full rounded-3xl text-foreground overflow-hidden max-h-[90vh] flex flex-col',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-3.5">
          <div>
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-subtle-foreground hover:text-foreground hover:bg-elevated transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="wp-glass-card rounded-2xl px-5 py-9 text-center">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className,
  fallbackLabel,
}: ImageWithFallbackProps) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    const initials = (fallbackLabel || alt || 'W')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-elevated text-foreground font-semibold select-none border border-border',
          className
        )}
        aria-label={alt}
      >
        {initials || 'WP'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
