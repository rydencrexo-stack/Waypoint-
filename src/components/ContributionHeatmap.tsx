import React, { useMemo, useState } from 'react';
import { Calendar, Eye, EyeOff, Lock } from 'lucide-react';
import type { ActivityLogRecord } from '../types/waypoint';
import { cn, formatDate } from '../lib/utils';

interface ContributionHeatmapProps {
  logs: ActivityLogRecord[];
  isOwner?: boolean;
  isPublic?: boolean;
  onToggleHeatmapPublic?: (next: boolean) => void;
  onToggleLogVisibility?: (logId: string, next: 'public' | 'private') => void;
  title?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

export function ContributionHeatmap({
  logs,
  isOwner = false,
  isPublic = true,
  onToggleHeatmapPublic,
  onToggleLogVisibility,
  title = 'Contribution Activity',
}: ContributionHeatmapProps) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [hovered, setHovered] = useState<{ date: string; count: number; items: string[] } | null>(null);

  const validLogs = useMemo(
    () =>
      logs.filter(
        (l) =>
          l.validContribution &&
          l.type !== 'admin_action' &&
          (isOwner || l.visibility === 'public')
      ),
    [logs, isOwner]
  );

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear - 1]);
    validLogs.forEach((l) => {
      const y = Number((l.dateKey || l.timestamp || '').slice(0, 4));
      if (y >= 2020 && y <= currentYear + 1) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [validLogs, currentYear]);

  const byDate = useMemo(() => {
    const map = new Map<string, ActivityLogRecord[]>();
    for (const log of validLogs) {
      const key = (log.dateKey || log.timestamp.slice(0, 10)).slice(0, 10);
      if (!key.startsWith(`${selectedYear}-`)) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(log);
    }
    return map;
  }, [validLogs, selectedYear]);

  const { weeks, monthLabels, totalYearContributions } = useMemo(() => {
    const jan1 = new Date(selectedYear, 0, 1);
    const dec31 = new Date(selectedYear, 11, 31);
    const start = new Date(jan1);
    start.setDate(start.getDate() - start.getDay()); // Sunday start

    const cols: { dateKey: string; inYear: boolean; count: number; items: string[] }[][] = [];
    const labels: { weekIndex: number; label: string }[] = [];
    let lastMonth = -1;
    let total = 0;

    const cursor = new Date(start);
    let weekIdx = 0;
    while (cursor <= dec31 || cols.length < 52) {
      const week: { dateKey: string; inYear: boolean; count: number; items: string[] }[] = [];
      for (let d = 0; d < 7; d++) {
        const y = cursor.getFullYear();
        const m = cursor.getMonth();
        const day = cursor.getDate();
        const dateKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const inYear = y === selectedYear;
        const dayLogs = inYear ? byDate.get(dateKey) || [] : [];
        if (inYear) {
          total += dayLogs.length;
          if (day === 1 && m !== lastMonth) {
            labels.push({ weekIndex: weekIdx, label: MONTHS[m] });
            lastMonth = m;
          }
        }
        week.push({
          dateKey,
          inYear,
          count: dayLogs.length,
          items: dayLogs.map((l) => l.label),
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(week);
      weekIdx += 1;
      if (weekIdx > 53) break;
    }

    return { weeks: cols, monthLabels: labels, totalYearContributions: total };
  }, [selectedYear, byDate]);

  const timelineGroups = useMemo(() => {
    const yearLogs = validLogs
      .filter((l) => (l.dateKey || l.timestamp).startsWith(`${selectedYear}-`))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const groups = new Map<string, ActivityLogRecord[]>();
    for (const log of yearLogs) {
      const d = new Date(log.timestamp);
      const label = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label)!.push(log);
    }
    return Array.from(groups.entries());
  }, [validLogs, selectedYear]);

  if (!isOwner && !isPublic) {
    return (
      <div className="wp-glass-card rounded-2xl p-6 text-center space-y-2">
        <Lock className="w-5 h-5 mx-auto text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">Activity Heatmap is Private</p>
        <p className="text-xs text-muted-foreground">
          This student chose to keep their contribution activity private.
        </p>
      </div>
    );
  }

  return (
    <div className="wp-glass-card rounded-2xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-card-foreground">{title}</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
            {totalYearContributions} genuine contribution{totalYearContributions === 1 ? '' : 's'} in {selectedYear}
            <span className="hidden sm:inline"> · Tracked from real projects, milestones, bids & assessments</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isOwner && onToggleHeatmapPublic && (
            <button
              type="button"
              onClick={() => onToggleHeatmapPublic(!isPublic)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer',
                isPublic
                  ? 'border-border bg-surface text-foreground hover:border-border-strong'
                  : 'border-warning-border bg-warning-bg text-warning'
              )}
            >
              {isPublic ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {isPublic ? 'Public' : 'Private'}
            </button>
          )}
          <div className="flex items-center gap-1 rounded-full border border-border bg-surface p-0.5">
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={cn(
                  'px-2.5 py-1 rounded-full text-xs font-mono tabular-nums transition-colors cursor-pointer',
                  selectedYear === yr
                    ? 'bg-selected-bg text-selected-fg font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable Heatmap Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px]">
          {/* Month labels row */}
          <div className="flex pl-8 mb-1.5 relative h-4 text-[10px] text-subtle-foreground font-medium">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.weekIndex}`}
                style={{ left: `${(m.weekIndex / weeks.length) * 100}%` }}
                className="absolute whitespace-nowrap"
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex gap-1.5">
            {/* Day labels column */}
            <div className="flex flex-col justify-between text-[10px] text-subtle-foreground pr-1 py-0.5 w-6 shrink-0">
              <span></span>
              <span>Mon</span>
              <span></span>
              <span>Wed</span>
              <span></span>
              <span>Fri</span>
              <span></span>
            </div>

            {/* Week columns */}
            <div className="grid gap-[3px] flex-1" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))` }}>
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((day) => {
                    const level = day.inYear ? getLevel(day.count) : 0;
                    return (
                      <div
                        key={day.dateKey}
                        onMouseEnter={() =>
                          day.inYear &&
                          setHovered({ date: day.dateKey, count: day.count, items: day.items })
                        }
                        onMouseLeave={() => setHovered(null)}
                        style={{
                          backgroundColor: day.inYear ? `var(--heat-${level})` : 'transparent',
                        }}
                        className={cn(
                          'w-full aspect-square rounded-[2px] transition-transform',
                          day.inYear && 'cursor-pointer hover:scale-125 hover:ring-1 hover:ring-border-strong'
                        )}
                        aria-label={
                          day.inYear ? `${day.count} contributions on ${day.dateKey}` : undefined
                        }
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Hover Tooltip & Less-More Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="min-h-[20px] text-muted-foreground">
              {hovered ? (
                <span>
                  <strong className="text-foreground font-mono">{hovered.count}</strong> contribution
                  {hovered.count === 1 ? '' : 's'} on{' '}
                  <span className="font-medium text-foreground">{formatDate(hovered.date)}</span>
                  {hovered.items.length > 0 && (
                    <span className="text-subtle-foreground"> — {hovered.items[0]}</span>
                  )}
                </span>
              ) : (
                <span className="text-subtle-foreground">
                  Hover any day square to inspect real contribution activity.
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-subtle-foreground">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className="w-3 h-3 rounded-[2px] inline-block border border-border/40"
                  style={{ backgroundColor: `var(--heat-${lvl})` }}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Activity Timeline Below */}
      <div className="pt-3 border-t border-border">
        <p className="text-xs font-semibold text-card-foreground mb-3">
          Activity Timeline · {selectedYear}
        </p>
        {timelineGroups.length === 0 ? (
          <p className="text-xs text-muted-foreground py-3">
            No verified marketplace activity recorded in {selectedYear} yet. Applying to projects,
            submitting deliverables, passing skill assessments, and completing projects automatically
            populate this timeline.
          </p>
        ) : (
          <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
            {timelineGroups.map(([monthLabel, items]) => (
              <div key={monthLabel} className="space-y-2">
                <p className="text-[11px] font-semibold text-subtle-foreground">{monthLabel}</p>
                <div className="space-y-1.5 border-l-2 border-border pl-3.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 text-xs py-1"
                    >
                      <div className="min-w-0">
                        <p className="text-card-foreground font-medium truncate">{item.label}</p>
                        <p className="text-[11px] text-subtle-foreground">
                          {formatDate(item.timestamp)} · {item.type.replace(/_/g, ' ')}
                        </p>
                      </div>
                      {isOwner && onToggleLogVisibility && (
                        <button
                          type="button"
                          onClick={() =>
                            onToggleLogVisibility(
                              item.id,
                              item.visibility === 'public' ? 'private' : 'public'
                            )
                          }
                          title={`Currently ${item.visibility} — click to toggle`}
                          className="shrink-0 text-[10px] px-2 py-0.5 rounded-full border border-border text-subtle-foreground hover:text-foreground cursor-pointer"
                        >
                          {item.visibility}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
