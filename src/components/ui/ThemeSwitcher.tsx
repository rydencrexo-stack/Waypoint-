import React, { useState } from 'react';
import { Check, ChevronDown, Moon, Palette, Sun } from 'lucide-react';
import { THEME_OPTIONS, useTheme, type ThemeId } from '../../services/themeStore';
import { cn } from '../../lib/utils';

interface ThemeMenuButtonProps {
  compact?: boolean;
  className?: string;
}

const SHORT_THEME_LABELS: Record<ThemeId, string> = {
  dark: 'Dark',
  brown: 'Brown',
  sage: 'Sage',
};

export function ThemeMenuButton({ compact = false, className }: ThemeMenuButtonProps) {
  const { theme, setTheme, themeMeta } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Switch theme"
        aria-expanded={open}
        className="wp-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-foreground hover:border-border-strong transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97]"
      >
        {theme === 'dark' ? (
          <Moon className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Sun className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className={compact ? 'hidden sm:inline' : 'inline'}>
          {SHORT_THEME_LABELS[theme]}
        </span>
        <span className="flex items-center gap-0.5" aria-hidden="true">
          {themeMeta.swatches.map((hex, i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full border border-border-strong"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
        <ChevronDown
          className={cn(
            'w-3 h-3 text-muted-foreground transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="wp-pop-in wp-glass-strong fixed right-4 top-14 sm:absolute sm:right-0 sm:top-auto sm:mt-2.5 w-[272px] z-50 rounded-2xl overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <span className="inline-flex items-center gap-2">
                <Palette className="w-3.5 h-3.5" />
                Switch Theme
              </span>
              <span className="text-[10px] font-mono text-subtle-foreground">
                {SHORT_THEME_LABELS[theme]}
              </span>
            </div>
            <div className="p-2 space-y-1">
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTheme(opt.id as ThemeId);
                      setOpen(false);
                    }}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer',
                      active
                        ? 'bg-elevated border-border-strong text-foreground shadow-sm'
                        : 'bg-transparent border-transparent text-muted-foreground hover:bg-surface-secondary/70 hover:text-foreground'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {SHORT_THEME_LABELS[opt.id]} · {opt.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-subtle-foreground truncate mt-0.5">
                        {opt.mode} · {opt.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="flex items-center gap-0.5" aria-hidden="true">
                        {opt.swatches.map((hex, idx) => (
                          <span
                            key={idx}
                            className="w-3 h-3 rounded-full border border-border-strong"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-foreground" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-foreground">Appearance</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Choose between Obsidian Dark and two curated light palettes. Changes apply instantly
          across every page and persist across visits.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-3.5">
        {THEME_OPTIONS.map((opt) => {
          const active = theme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              aria-pressed={active}
              className={cn(
                'wp-glass-card text-left rounded-2xl p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-3.5',
                active
                  ? 'border-border-strong ring-2 ring-accent'
                  : 'hover:border-border-strong'
              )}
            >
              {/* Miniature Live UI Preview */}
              <div
                className="w-full rounded-xl p-3 border flex flex-col gap-2"
                style={{
                  backgroundColor: opt.previewBg,
                  borderColor: opt.previewBorder,
                }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="h-2 w-14 rounded-full"
                    style={{ backgroundColor: opt.previewText, opacity: 0.85 }}
                  />
                  <div
                    className="h-3.5 w-10 rounded-full"
                    style={{ backgroundColor: opt.previewAccent }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className="rounded-lg p-2 border"
                    style={{
                      backgroundColor: opt.previewCard,
                      borderColor: opt.previewBorder,
                    }}
                  >
                    <div
                      className="h-1.5 w-8 rounded-full mb-1.5"
                      style={{ backgroundColor: opt.previewText, opacity: 0.6 }}
                    />
                    <div
                      className="h-2.5 w-10 rounded-full"
                      style={{ backgroundColor: opt.previewText }}
                    />
                  </div>
                  <div
                    className="rounded-lg p-2 border"
                    style={{
                      backgroundColor: opt.previewCard,
                      borderColor: opt.previewBorder,
                    }}
                  >
                    <div
                      className="h-1.5 w-9 rounded-full mb-1.5"
                      style={{ backgroundColor: opt.previewText, opacity: 0.6 }}
                    />
                    <div
                      className="h-2.5 w-8 rounded-full"
                      style={{ backgroundColor: opt.previewText }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-card-foreground">
                    {SHORT_THEME_LABELS[opt.id]} · {opt.name}
                  </span>
                  {active && <Check className="w-4 h-4 text-card-foreground shrink-0" />}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {opt.mode} · {opt.subtitle}
                </p>

                <div className="mt-2.5 flex items-center gap-1.5">
                  {opt.swatches.map((hex, i) => (
                    <span
                      key={i}
                      className="w-4 h-4 rounded-full border border-border-strong shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <span className="text-[11px] font-mono text-subtle-foreground ml-1">
                    {active ? 'Selected' : 'Select'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
