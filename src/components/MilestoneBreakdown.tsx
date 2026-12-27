import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Paperclip,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Assignment, Milestone, SubmissionRecord } from '../types/waypoint';
import { cn, formatCurrency, formatDate, formatRelativeTime } from '../lib/utils';
import { Button, StatusText, StripedProgressBar } from './ui/Primitives';
import { CountUpValue } from './ui/CountUpNumber';

interface MilestoneBreakdownProps {
  assignment: Assignment;
  milestonesOverride?: Milestone[];
  submissions?: SubmissionRecord[];
  isStudent: boolean;
  isBusiness: boolean;
  onRequestSignOff: (milestone: Milestone) => void;
  onApprove: (milestone: Milestone) => void;
  onRequestRevision: (milestone: Milestone) => void;
}

export function MilestoneBreakdown({
  assignment,
  milestonesOverride,
  submissions = [],
  isStudent,
  isBusiness,
  onRequestSignOff,
  onApprove,
  onRequestRevision,
}: MilestoneBreakdownProps) {
  const activeMilestones =
    milestonesOverride && milestonesOverride.length > 0
      ? milestonesOverride
      : assignment.milestones;

  const [expandedId, setExpandedId] = useState<string | null>(() => {
    const active = activeMilestones.find(
      (m) => m.status === 'submitted' || m.status === 'revision_requested' || m.status === 'in_progress'
    );
    return active?.id || activeMilestones[0]?.id || null;
  });

  const totals = useMemo(() => {
    let approved = 0;
    let awaitingReview = 0;
    let remaining = 0;
    let approvedCount = 0;
    activeMilestones.forEach((m) => {
      if (m.status === 'approved' || m.status === 'completed') {
        approved += m.amount;
        approvedCount += 1;
      } else if (m.status === 'submitted') {
        awaitingReview += m.amount;
      } else {
        remaining += m.amount;
      }
    });
    return { approved, awaitingReview, remaining, approvedCount };
  }, [activeMilestones]);

  return (
    <section className="wp-glass-card rounded-3xl overflow-hidden">
      <div className="p-5 border-b border-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">Milestone Breakdown</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {totals.approvedCount} of {activeMilestones.length} approved · Students submit deliverables before businesses can approve
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated border border-border px-3 py-1 text-xs font-semibold text-foreground font-mono tabular-nums">
            <CountUpValue value={`${assignment.progress}%`} /> done
          </span>
        </div>

        <div className="space-y-1.5">
          <StripedProgressBar
            percent={assignment.progress}
            variant={assignment.progress >= 100 ? 'success' : 'primary'}
            size="md"
          />
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-2xl bg-surface/70 border border-border px-3 py-2">
              <p className="text-[11px] text-subtle-foreground">Approved</p>
              <p className="mt-0.5 text-sm font-bold font-mono tabular-nums text-success">
                <CountUpValue value={formatCurrency(totals.approved)} />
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

      <div className="p-5">
        <div className="relative space-y-3">
          {activeMilestones.map((ms, idx) => {
            const isLast = idx === activeMilestones.length - 1;
            const expanded = expandedId === ms.id;
            const isApproved = ms.status === 'approved' || ms.status === 'completed';
            const isSubmitted = ms.status === 'submitted';
            const isActive = ms.status === 'in_progress' || ms.status === 'revision_requested';
            const overdue =
              !isApproved &&
              Boolean(ms.dueDate) &&
              new Date(ms.dueDate).getTime() + 86400000 < Date.now();
            // Strict state machine: students submit ONLY active/revision milestones
            const canStudentSubmit =
              isStudent && (ms.status === 'in_progress' || ms.status === 'revision_requested');
            const msSubs = submissions.filter((s) => s.milestoneId === ms.id);

            return (
              <div key={ms.id} className="relative flex gap-3.5">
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
                        {overdue && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-destructive-bg border border-destructive-border px-2 py-0.5 text-[10px] font-semibold text-destructive">
                            <AlertCircle className="w-3 h-3" />
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                        {ms.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 ml-auto">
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
                            Approved {formatRelativeTime(ms.approvedAt)}
                          </span>
                        )}
                        {!ms.approvedAt && ms.submittedAt && (
                          <span className="text-warning font-medium">
                            Submitted {formatRelativeTime(ms.submittedAt)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">{ms.description}</p>

                      {(ms.submissionNote || msSubs.length > 0) && (
                        <div className="rounded-xl bg-card/85 text-card-foreground border border-border p-3 text-xs space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle-foreground">
                            Deliverable Submission{msSubs.length > 1 ? `s (${msSubs.length})` : ''}
                          </p>
                          {ms.submissionNote && <p className="leading-relaxed">{ms.submissionNote}</p>}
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
                          {ms.submissionFileUrl && (
                            <div>
                              <a
                                href={ms.submissionFileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 font-medium text-link hover:underline"
                              >
                                <Paperclip className="w-3 h-3" />
                                {ms.submissionFileName || 'Download attached deliverable'}
                              </a>
                            </div>
                          )}
                        </div>
                      )}

                      {ms.revisionNote && ms.status === 'revision_requested' && (
                        <div className="rounded-xl bg-warning-bg border border-warning-border p-3 text-xs text-warning">
                          <span className="font-semibold">Revision feedback:</span> {ms.revisionNote}
                        </div>
                      )}

                      {/* Strict Role & State-Machine Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {canStudentSubmit && (
                          <Button
                            size="sm"
                            onClick={() => onRequestSignOff(ms)}
                            className="font-semibold"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {ms.status === 'revision_requested'
                              ? 'Resubmit Deliverable'
                              : 'Submit Deliverable for Review'}
                          </Button>
                        )}
                        {isStudent && ms.status === 'pending' && (
                          <span className="text-xs text-subtle-foreground">
                            Locked until the preceding milestone is approved.
                          </span>
                        )}
                        {isStudent && isSubmitted && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                            <Clock className="w-3.5 h-3.5" />
                            Waiting for business approval…
                          </span>
                        )}
                        {isBusiness && isSubmitted && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => onApprove(ms)}
                              className="font-semibold"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              Approve Milestone ({formatCurrency(ms.amount)})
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
                          <span className="text-xs text-subtle-foreground">
                            Approval unlocks once the student submits deliverables.
                          </span>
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
