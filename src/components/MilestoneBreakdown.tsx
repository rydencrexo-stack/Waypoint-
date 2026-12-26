import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Assignment, Milestone } from '../types/waypoint';
import { cn, formatCurrency, formatDate, formatRelativeTime } from '../lib/utils';
import { Button, StatusText, StripedProgressBar } from './ui/Primitives';
import { CountUpValue } from './ui/CountUpNumber';

interface MilestoneBreakdownProps {
  assignment: Assignment;
  isStudent: boolean;
  isBusiness: boolean;
  onRequestSignOff: (milestone: Milestone) => void;
  onInstantApprove: (milestone: Milestone) => void;
  onRequestRevision: (milestone: Milestone) => void;
}

export function MilestoneBreakdown({
  assignment,
  isStudent,
  isBusiness,
  onRequestSignOff,
  onInstantApprove,
  onRequestRevision,
}: MilestoneBreakdownProps) {
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    const active = assignment.milestones.find(
      (m) => m.status === 'submitted' || m.status === 'revision_requested' || m.status === 'in_progress'
    );
    return active?.id || assignment.milestones[0]?.id || null;
  });

  const totals = useMemo(() => {
    let released = 0;
    let awaitingReview = 0;
    let remaining = 0;
    let approvedCount = 0;
    assignment.milestones.forEach((m) => {
      if (m.status === 'approved') {
        released += m.amount;
        approvedCount += 1;
      } else if (m.status === 'submitted') {
        awaitingReview += m.amount;
      } else {
        remaining += m.amount;
      }
    });
    const pct =
      assignment.agreedBudget > 0
        ? Math.round((released / assignment.agreedBudget) * 100)
        : assignment.progress;
    return { released, awaitingReview, remaining, approvedCount, pct };
  }, [assignment]);

  return (
    <section className="wp-glass-card rounded-3xl overflow-hidden">
      {/* Header & Payout Summary Strip */}
      <div className="p-5 border-b border-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">Milestone Breakdown</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {totals.approvedCount} of {assignment.milestones.length} approved · Track deliverables &amp; instant INR sign-offs
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated border border-border px-3 py-1 text-xs font-semibold text-foreground font-mono tabular-nums">
            <CountUpValue value={`${assignment.progress}%`} /> done
          </span>
        </div>

        {/* Distinctive Striped Rounded Progress Bar */}
        <div className="space-y-1.5">
          <StripedProgressBar
            percent={assignment.progress}
            variant={assignment.progress >= 100 ? 'success' : 'primary'}
            size="md"
          />
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-2xl bg-surface/70 border border-border px-3 py-2">
              <p className="text-[11px] text-subtle-foreground">Released</p>
              <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-success">
                <CountUpValue value={formatCurrency(totals.released)} />
              </p>
            </div>
            <div className="rounded-2xl bg-surface/70 border border-border px-3 py-2">
              <p className="text-[11px] text-subtle-foreground">In Review</p>
              <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-warning">
                <CountUpValue value={formatCurrency(totals.awaitingReview)} />
              </p>
            </div>
            <div className="rounded-2xl bg-surface/70 border border-border px-3 py-2">
              <p className="text-[11px] text-subtle-foreground">Remaining</p>
              <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-foreground">
                <CountUpValue value={formatCurrency(totals.remaining)} />
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Vertical Connected Timeline inspired by schedule mockup */}
      <div className="p-5">
        <div className="relative space-y-3">
          {assignment.milestones.map((ms, idx) => {
            const isLast = idx === assignment.milestones.length - 1;
            const expanded = expandedId === ms.id;
            const isApproved = ms.status === 'approved';
            const isSubmitted = ms.status === 'submitted';
            const isActive = ms.status === 'in_progress' || ms.status === 'revision_requested';
            const canStudentSubmit =
              isStudent &&
              (ms.status === 'in_progress' ||
                ms.status === 'revision_requested' ||
                ms.status === 'pending');

            return (
              <div key={ms.id} className="relative flex gap-3.5">
                {/* Timeline node + vertical connector */}
                <div className="flex flex-col items-center shrink-0 pt-3">
                  <div
                    className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all shrink-0 z-10',
                      isApproved &&
                        'bg-success/18 border-success text-success shadow-[0_0_0_4px_color-mix(in_srgb,var(--success)_12%,transparent)]',
                      isSubmitted &&
                        'bg-primary border-primary text-primary-foreground shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_20%,transparent)]',
                      isActive &&
                        'bg-surface border-info text-info shadow-[0_0_0_4px_color-mix(in_srgb,var(--info)_14%,transparent)]',
                      !isApproved &&
                        !isSubmitted &&
                        !isActive &&
                        'bg-elevated border-border-strong text-subtle-foreground'
                    )}
                  >
                    {isApproved ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : isSubmitted ? (
                      <Sparkles className="w-3.5 h-3.5" />
                    ) : (
                      <span className="text-[11px] font-mono font-bold">{idx + 1}</span>
                    )}
                  </div>
                  {!isLast && (
                    <div
                      className={cn(
                        'w-0.5 flex-1 min-h-[28px] mt-1.5 rounded-full transition-colors',
                        isApproved ? 'bg-success/60' : 'bg-border'
                      )}
                    />
                  )}
                </div>

                {/* Milestone Card */}
                <div
                  className={cn(
                    'flex-1 min-w-0 rounded-2xl border transition-all duration-200 overflow-hidden',
                    isSubmitted
                      ? 'bg-surface border-primary/60 shadow-[0_10px_28px_-14px_color-mix(in_srgb,var(--primary)_45%,transparent)]'
                      : isApproved
                        ? 'bg-surface/65 border-success/30'
                        : 'bg-surface/80 border-border hover:border-border-strong'
                  )}
                >
                  {/* Clickable summary row */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : ms.id)}
                    className="w-full p-4 flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono font-semibold text-subtle-foreground">
                          0{idx + 1}
                        </span>
                        <h4 className="text-sm font-bold text-foreground truncate">{ms.title}</h4>
                        <StatusText status={ms.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                        {ms.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                      {/* Right-aligned date pill + bold INR price */}
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-elevated border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {formatDate(ms.dueDate)}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-bold font-mono tabular-nums',
                          isSubmitted
                            ? 'bg-primary text-primary-foreground'
                            : isApproved
                              ? 'bg-success/15 text-success'
                              : 'bg-elevated text-foreground border border-border'
                        )}
                      >
                        {formatCurrency(ms.amount)}
                      </span>
                      <ChevronDown
                        className={cn(
                          'w-4 h-4 text-subtle-foreground transition-transform duration-200',
                          expanded && 'rotate-180 text-foreground'
                        )}
                      />
                    </div>
                  </button>

                  {/* Expanded Body */}
                  {expanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-border/70 space-y-3 wp-fade-up">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-subtle-foreground" />
                          Due {formatDate(ms.dueDate)}
                        </span>
                        {ms.approvedAt && (
                          <span className="inline-flex items-center gap-1 text-success font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Signed off {formatRelativeTime(ms.approvedAt)}
                          </span>
                        )}
                        {!ms.approvedAt && ms.submittedAt && (
                          <span className="text-warning font-medium">
                            Sign-off requested {formatRelativeTime(ms.submittedAt)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {ms.description}
                      </p>

                      {ms.submissionNote && (
                        <div className="rounded-xl bg-card/85 text-card-foreground border border-border p-3 text-xs space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle-foreground">
                            Latest Deliverable Submission
                          </p>
                          <p className="leading-relaxed">{ms.submissionNote}</p>
                          {ms.submissionLink && (
                            <a
                              href={ms.submissionLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-link hover:underline"
                            >
                              {ms.submissionLink}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}

                      {ms.revisionNote && ms.status === 'revision_requested' && (
                        <div className="rounded-xl bg-warning-bg border border-warning-border p-3 text-xs text-warning">
                          <span className="font-semibold">Revision feedback:</span> {ms.revisionNote}
                        </div>
                      )}

                      {/* Direct Action Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {canStudentSubmit && (
                          <Button
                            size="sm"
                            onClick={() => onRequestSignOff(ms)}
                            className="font-semibold"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {ms.status === 'revision_requested'
                              ? 'Resubmit Sign-Off Request'
                              : 'Request Milestone Sign-Off'}
                          </Button>
                        )}
                        {isStudent && isSubmitted && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                            <Clock className="w-3.5 h-3.5" />
                            Waiting for business sign-off…
                          </span>
                        )}
                        {isBusiness && isSubmitted && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => onInstantApprove(ms)}
                              className="font-semibold"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              Approve &amp; Release {formatCurrency(ms.amount)}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => onRequestRevision(ms)}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Request Revision
                            </Button>
                          </>
                        )}
                        {isBusiness && (isActive || ms.status === 'pending') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onInstantApprove(ms)}
                          >
                            <Check className="w-3.5 h-3.5" />
                            Instant Approve ({formatCurrency(ms.amount)})
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
