import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Compass,
  Hash,
  Search,
  User,
  X,
} from 'lucide-react';
import { useWaypoint } from '../../services/dataStore';
import { cn, formatCurrency } from '../../lib/utils';

export interface SearchNavItem {
  id: string;
  label: string;
  section?: string;
}

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
  navItems?: SearchNavItem[];
  onSelectNav?: (id: string) => void;
  onSelectProject?: (projectId: string) => void;
  onSelectStudent?: (studentId: string) => void;
}

interface SearchResult {
  key: string;
  kind: 'Page' | 'Project' | 'Student' | 'Business' | 'Community';
  title: string;
  subtitle: string;
  meta?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

const COMMUNITY_CHANNELS = [
  { id: 'general', name: '# general', desc: 'Announcements, introductions, and marketplace chat' },
  { id: 'developers', name: '# developers', desc: 'React, APIs, code reviews, and technical help' },
  { id: 'designers', name: '# designers', desc: 'Figma critiques, UI/UX feedback, and showcases' },
  { id: 'project-leads', name: '# project-leads', desc: 'Scope tips, milestones, and hiring best practices' },
];

export function CommandSearchModal({
  open,
  onClose,
  navItems = [],
  onSelectNav,
  onSelectProject,
  onSelectStudent,
}: CommandSearchProps) {
  const { projects, students, businesses } = useWaypoint();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    // Navigation items
    navItems.forEach((nav) => {
      if (!q || nav.label.toLowerCase().includes(q) || nav.id.toLowerCase().includes(q)) {
        list.push({
          key: `nav-${nav.id}`,
          kind: 'Page',
          title: nav.label,
          subtitle: nav.section || 'Go to section',
          icon: Compass,
          onSelect: () => {
            onSelectNav?.(nav.id);
            onClose();
          },
        });
      }
    });

    // Projects
    projects.forEach((p) => {
      const hay = `${p.title} ${p.businessName} ${p.category} ${p.requiredSkills.join(' ')}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          key: `proj-${p.id}`,
          kind: 'Project',
          title: p.title,
          subtitle: `${p.businessName} · ${p.category} · ${p.workMode}`,
          meta: formatCurrency(p.budget),
          icon: Briefcase,
          onSelect: () => {
            if (onSelectProject) onSelectProject(p.id);
            else onSelectNav?.('explore');
            onClose();
          },
        });
      }
    });

    // Students
    students.forEach((s) => {
      const hay = `${s.fullName} ${s.college} ${s.specialisation} ${s.skills.join(' ')}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          key: `stu-${s.userId}`,
          kind: 'Student',
          title: s.fullName,
          subtitle: `${s.college} · ${s.skills.slice(0, 3).join(', ')}`,
          meta: `${s.rating.toFixed(1)}★`,
          icon: User,
          onSelect: () => {
            if (onSelectStudent) onSelectStudent(s.userId);
            else onSelectNav?.('students');
            onClose();
          },
        });
      }
    });

    // Businesses
    businesses.forEach((b) => {
      const hay = `${b.businessName} ${b.industry} ${b.location}`.toLowerCase();
      if (q && hay.includes(q)) {
        list.push({
          key: `biz-${b.userId}`,
          kind: 'Business',
          title: b.businessName,
          subtitle: `${b.industry} · ${b.location}`,
          icon: Building2,
          onSelect: () => {
            onSelectNav?.('businesses');
            onClose();
          },
        });
      }
    });

    // Community channels
    COMMUNITY_CHANNELS.forEach((ch) => {
      if (!q || `${ch.name} ${ch.desc}`.toLowerCase().includes(q)) {
        list.push({
          key: `ch-${ch.id}`,
          kind: 'Community',
          title: ch.name,
          subtitle: ch.desc,
          icon: Hash,
          onSelect: () => {
            onSelectNav?.('messages');
            onClose();
          },
        });
      }
    });

    return q ? list.slice(0, 14) : list.slice(0, 10);
  }, [query, navItems, projects, students, businesses, onSelectNav, onSelectProject, onSelectStudent, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        results[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, results, activeIndex, onClose]);

  if (!open) return null;

  const previewChars = query.slice(-28).split('');

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[10vh] px-4 backdrop-blur-lg"
      style={{ backgroundColor: 'var(--overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Search WAYPOINT"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wp-pop-in w-full max-w-2xl space-y-3">
        {/* Curved glass-tempered search bar */}
        <div className="wp-glass-strong rounded-full px-5 py-3 flex items-center gap-3 ring-1 ring-border-strong">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, students, pages, or community channels..."
            className="flex-1 bg-transparent text-base text-foreground placeholder:text-subtle-foreground focus:outline-none min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="p-1 rounded-full text-subtle-foreground hover:text-foreground hover:bg-elevated cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center rounded-full border border-border bg-surface/80 px-2.5 py-0.5 text-[10px] font-mono text-subtle-foreground">
            ESC
          </kbd>
        </div>

        {/* Live letter-by-letter glass preview bar */}
        <div className="wp-glass rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            <span className="text-[11px] font-medium text-subtle-foreground shrink-0">
              Live preview:
            </span>
            <div className="flex items-center font-mono text-sm font-semibold text-foreground tracking-wide min-h-[22px] overflow-hidden">
              {previewChars.length === 0 ? (
                <span className="text-subtle-foreground font-normal text-xs">
                  Start typing to see live query preview...
                </span>
              ) : (
                previewChars.map((ch, idx) => (
                  <span
                    key={`${idx}-${ch}-${query.length > 28 ? query.length - 28 + idx : idx}`}
                    className="wp-letter-pop whitespace-pre"
                  >
                    {ch}
                  </span>
                ))
              )}
              <span className="wp-caret inline-block w-[2px] h-4 bg-primary ml-0.5 align-middle" />
            </div>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-subtle-foreground shrink-0">
            {results.length} matches
          </span>
        </div>

        {/* Results pane */}
        <div className="wp-glass-strong rounded-3xl overflow-hidden max-h-[52vh] flex flex-col">
          <div className="overflow-y-auto divide-y divide-border/70 p-2">
            {results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                No matches for <span className="font-semibold text-foreground">“{query}”</span>. Try
                searching for React, Design, IIT, or #general.
              </div>
            ) : (
              results.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={cn(
                      'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer border-0',
                      active
                        ? 'bg-selected-bg text-selected-fg'
                        : 'text-foreground hover:bg-surface-secondary/70'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-xl flex items-center justify-center shrink-0',
                          active ? 'bg-background/20' : 'bg-elevated'
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{item.title}</p>
                        <p
                          className={cn(
                            'text-xs truncate',
                            active ? 'opacity-80' : 'text-muted-foreground'
                          )}
                        >
                          {item.kind} · {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.meta && (
                        <span className="font-mono tabular-nums text-xs font-semibold">
                          {item.meta}
                        </span>
                      )}
                      <ArrowRight className={cn('w-3.5 h-3.5', active ? 'opacity-100' : 'opacity-40')} />
                    </div>
                  </button>
                );
              })
            )}
          </div>
          <div className="px-4 py-2 border-t border-border flex items-center justify-between text-[11px] text-subtle-foreground">
            <span>Use ↑ ↓ to navigate · Enter to open</span>
            <span className="font-mono">⌘K / Ctrl+K</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SearchTriggerButtonProps {
  onClick: () => void;
  compact?: boolean;
  className?: string;
}

export function SearchTriggerButton({ onClick, compact = false, className }: SearchTriggerButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open search (Cmd+K or Ctrl+K)"
      className={cn(
        'wp-glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-border-strong transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97]',
        className
      )}
    >
      <Search className="w-3.5 h-3.5 shrink-0" />
      {!compact && <span className="hidden md:inline">Search...</span>}
      <kbd className="hidden sm:inline-flex items-center rounded-full border border-border px-1.5 py-0.5 text-[10px] font-mono text-subtle-foreground">
        ⌘K
      </kbd>
    </button>
  );
}
