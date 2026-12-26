import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Flag,
  Paperclip,
  Send,
  Star,
  Users,
} from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import type { ChatMessage, Milestone } from '../types/waypoint';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/utils';
import { Button, Input, Label, Modal, StatusText, StripedProgressBar, Textarea } from './ui/Primitives';
import { CountUpValue } from './ui/CountUpNumber';
import { MilestoneBreakdown } from './MilestoneBreakdown';
import { ReportModal } from './ReportsAndSafety';

interface ProjectWorkspaceProps {
  assignmentId: string;
  onBack: () => void;
}

export function ProjectWorkspace({ assignmentId, onBack }: ProjectWorkspaceProps) {
  const {
    currentUser,
    assignments,
    milestones,
    submissions,
    conversations,
    reviews,
    submitMilestone,
    reviewMilestone,
    getOrCreateConversation,
    subscribeConversationMessages,
    sendMessage,
    createDispute,
    submitReview,
    isUserBlocked,
  } = useWaypoint();

  const assignment = assignments.find((a) => a.id === assignmentId);
  const [submitModal, setSubmitModal] = useState<Milestone | null>(null);
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionLink, setSubmissionLink] = useState('');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reviseModal, setReviseModal] = useState<Milestone | null>(null);
  const [revisionNote, setRevisionNote] = useState('');

  const [chatText, setChatText] = useState('');
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [convId, setConvId] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeCategory, setDisputeCategory] = useState('Scope & Revision Disagreement');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeEvidence, setDisputeEvidence] = useState('');

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [reportOpen, setReportOpen] = useState(false);

  const existingConv = conversations.find((c) => c.assignmentId === assignmentId);

  useEffect(() => {
    if (existingConv) {
      setConvId(existingConv.id);
      return;
    }
    if (assignment && currentUser && currentUser.role !== 'admin') {
      const otherId =
        currentUser.uid === assignment.studentId ? assignment.businessId : assignment.studentId;
      const otherName =
        currentUser.uid === assignment.studentId
          ? assignment.businessName
          : assignment.studentName;
      getOrCreateConversation({
        otherUserId: otherId,
        otherUserName: otherName,
        assignmentId: assignment.id,
        projectId: assignment.projectId,
        projectTitle: assignment.projectTitle,
      }).then((c) => {
        if (c) setConvId(c.id);
      });
    }
  }, [existingConv?.id, assignment?.id, currentUser?.uid]);

  useEffect(() => {
    if (!convId) return;
    setChatError(null);
    const unsub = subscribeConversationMessages(
      convId,
      (msgs) => setThread(msgs),
      (msg) => setChatError(msg)
    );
    return () => unsub();
  }, [convId, subscribeConversationMessages]);

  if (!assignment || !currentUser) {
    return (
      <div className="p-8 border border-border bg-surface rounded-2xl">
        <p className="text-sm text-muted-foreground">Workspace not found or access restricted.</p>
        <Button className="mt-4" variant="outline" size="sm" onClick={onBack}>
          Go Back
        </Button>
      </div>
    );
  }

  const authorized =
    currentUser.role === 'admin' ||
    currentUser.uid === assignment.studentId ||
    currentUser.uid === assignment.businessId;

  if (!authorized) {
    return (
      <div className="p-8 border border-destructive-border bg-destructive-bg rounded-2xl">
        <h2 className="text-base font-semibold text-foreground">Access Restricted</h2>
        <p className="mt-1.5 text-sm text-destructive">
          Only the assigned student, hiring business, and authorized administrators may view this
          workspace.
        </p>
        <Button className="mt-4" variant="outline" size="sm" onClick={onBack}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  const isStudent = currentUser.uid === assignment.studentId;
  const isBusiness = currentUser.uid === assignment.businessId;
  const otherUserId = isStudent ? assignment.businessId : assignment.studentId;
  const otherUserName = isStudent ? assignment.businessName : assignment.studentName;
  const blocked = isUserBlocked(otherUserId);

  const normalizedMs = milestones
    .filter((m) => m.assignmentId === assignment.id)
    .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  const displayMilestones = normalizedMs.length > 0 ? normalizedMs : assignment.milestones;
  const assignmentSubs = submissions.filter((s) => s.assignmentId === assignment.id);

  const alreadyReviewed = reviews.some(
    (r) => r.assignmentId === assignment.id && r.reviewerId === currentUser.uid
  );

  const overdue =
    assignment.status === 'active' &&
    Boolean(assignment.deadline) &&
    new Date(assignment.deadline).getTime() + 86400000 < Date.now();

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convId || (!chatText.trim() && !chatFile) || blocked) return;
    const ok = await sendMessage(convId, chatText, chatFile);
    if (ok) {
      setChatText('');
      setChatFile(null);
    }
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitModal || !submissionNote.trim()) return;
    setSubmitting(true);
    const ok = await submitMilestone(
      assignment.id,
      submitModal.id,
      submissionNote,
      submissionLink,
      submissionFile
    );
    setSubmitting(false);
    if (ok) {
      setSubmitModal(null);
      setSubmissionNote('');
      setSubmissionLink('');
      setSubmissionFile(null);
    }
  };

  const handleRequestRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviseModal || !revisionNote.trim()) return;
    const ok = await reviewMilestone(assignment.id, reviseModal.id, false, revisionNote);
    if (ok) {
      setReviseModal(null);
      setRevisionNote('');
    }
  };

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeDesc.trim()) return;
    const ok = await createDispute({
      assignmentId: assignment.id,
      category: disputeCategory,
      description: disputeDesc,
      evidence: disputeEvidence,
    });
    if (ok) {
      setDisputeOpen(false);
      setDisputeDesc('');
      setDisputeEvidence('');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmitting(true);
    const ok = await submitReview({
      assignmentId: assignment.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    setSubmitting(false);
    if (ok) {
      setReviewOpen(false);
      setReviewComment('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to projects
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {assignment.projectTitle}
            </h2>
            <StatusText status={assignment.status} />
            {overdue && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-destructive-bg text-destructive border border-destructive-border">
                Deadline Overdue
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground flex flex-wrap items-center gap-2">
            <span>
              {assignment.businessName} · Student: {assignment.studentName} ({assignment.studentCollege})
            </span>
            {assignment.roleName && (
              <span className="inline-flex items-center gap-1 text-primary font-medium">
                <Users className="w-3 h-3" />
                Role: {assignment.roleName}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isStudent || isBusiness) && assignment.status === 'completed' && !alreadyReviewed && (
            <Button size="sm" onClick={() => setReviewOpen(true)}>
              <Star className="w-3.5 h-3.5" />
              Leave Verified Review
            </Button>
          )}
          {(isStudent || isBusiness) && (
            <Button variant="outline" size="sm" onClick={() => setReportOpen(true)}>
              <Flag className="w-3.5 h-3.5" />
              Report
            </Button>
          )}
          {(isStudent || isBusiness) && assignment.status === 'active' && (
            <Button variant="danger" size="sm" onClick={() => setDisputeOpen(true)}>
              <AlertTriangle className="w-3.5 h-3.5" />
              Report Dispute
            </Button>
          )}
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="wp-glass-card text-card-foreground rounded-2xl p-4">
          <p className="text-xs text-muted-foreground">Agreed Budget</p>
          <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-card-foreground">
            <CountUpValue value={formatCurrency(assignment.agreedBudget)} />
          </p>
        </div>
        <div className="wp-glass-card text-card-foreground rounded-2xl p-4">
          <p className="text-xs text-muted-foreground">Deadline</p>
          <p className="mt-1 font-mono text-lg font-semibold text-card-foreground">
            {formatDate(assignment.deadline)}
          </p>
        </div>
        <div className="wp-glass-card text-card-foreground rounded-2xl p-4">
          <p className="text-xs text-muted-foreground">Milestones</p>
          <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-card-foreground">
            <CountUpValue
              value={displayMilestones.filter((m) => m.status === 'approved' || m.status === 'completed').length}
            />{' '}
            / {displayMilestones.length}
          </p>
        </div>
        <div className="wp-glass-card text-card-foreground rounded-2xl p-4">
          <p className="text-xs text-muted-foreground">Completion</p>
          <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-card-foreground">
            <CountUpValue value={`${assignment.progress}%`} />
          </p>
          <div className="mt-2">
            <StripedProgressBar
              percent={assignment.progress}
              variant={assignment.progress >= 100 ? 'success' : 'primary'}
              size="sm"
            />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-4">
          <section className="wp-glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-foreground">Project Requirements</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {assignment.requirements}
            </p>
          </section>

          <MilestoneBreakdown
            assignment={assignment}
            milestonesOverride={displayMilestones}
            submissions={assignmentSubs}
            isStudent={isStudent}
            isBusiness={isBusiness}
            onRequestSignOff={(ms) => setSubmitModal(ms)}
            onApprove={(ms) => reviewMilestone(assignment.id, ms.id, true)}
            onRequestRevision={(ms) => setReviseModal(ms)}
          />

          <section className="wp-glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-foreground">Activity Timeline</h3>
            <div className="mt-3 divide-y divide-border">
              {(assignment.activities || []).map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <p className="text-foreground">{ev.text}</p>
                    <p className="text-subtle-foreground mt-0.5">{ev.actor}</p>
                  </div>
                  <span className="text-subtle-foreground shrink-0">
                    {formatRelativeTime(ev.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Real-time Firestore Linked Chat */}
        <section className="lg:col-span-5 wp-glass-card rounded-2xl overflow-hidden flex flex-col h-[540px]">
          <div className="px-5 py-3.5 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Workspace Messages</h3>
            <p className="text-xs text-subtle-foreground mt-0.5">
              Synced live via Cloud Firestore · Participants only
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-background">
            {chatError && (
              <p className="text-xs text-destructive bg-destructive-bg border border-destructive-border rounded-xl p-3">
                {chatError}
              </p>
            )}
            {thread.length === 0 ? (
              <p className="text-xs text-subtle-foreground text-center py-10">
                No messages yet. Start the project kickoff conversation.
              </p>
            ) : (
              thread.map((msg) => {
                const mine = msg.senderId === currentUser.uid;
                return (
                  <div
                    key={msg.id}
                    className={mine ? 'flex flex-col items-end' : 'flex flex-col items-start'}
                  >
                    <div className="flex items-center gap-2 text-[11px] text-subtle-foreground mb-1">
                      <span>{msg.senderName}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(msg.createdAt)}</span>
                    </div>
                    <div
                      className={
                        mine
                          ? 'max-w-[85%] rounded-2xl bg-primary text-primary-foreground px-3.5 py-2.5 text-sm'
                          : 'max-w-[85%] rounded-2xl bg-card border border-border text-card-foreground px-3.5 py-2.5 text-sm'
                      }
                    >
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.attachmentUrl ? (
                        <a
                          href={msg.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 text-[11px] inline-flex items-center gap-1 underline opacity-90"
                        >
                          <Paperclip className="w-3 h-3" />
                          {msg.attachmentName || 'Download attachment'}
                        </a>
                      ) : msg.attachmentName ? (
                        <p className="mt-2 text-[11px] inline-flex items-center gap-1 opacity-80">
                          <Paperclip className="w-3 h-3" />
                          {msg.attachmentName}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-4 border-t border-border bg-surface space-y-2">
            {blocked ? (
              <p className="text-xs text-destructive text-center py-2">
                Messaging disabled — a block is active between these accounts.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1"
                  />
                  <Button type="submit" size="sm" disabled={!convId || (!chatText.trim() && !chatFile)}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <input
                  type="file"
                  onChange={(e) => setChatFile(e.target.files?.[0] || null)}
                  className="block w-full text-[11px] text-muted-foreground file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-border file:bg-background file:text-foreground file:cursor-pointer"
                />
              </>
            )}
          </form>
        </section>
      </div>

      {/* Deliverable Submission Modal */}
      <Modal
        open={Boolean(submitModal)}
        onClose={() => setSubmitModal(null)}
        title={`Submit Deliverable: ${submitModal?.title || ''}`}
        description="Share a summary, link, and/or upload a file via Firebase Storage."
      >
        <form onSubmit={handleSubmitDeliverable} className="space-y-4">
          <div>
            <Label>Work summary</Label>
            <Textarea
              value={submissionNote}
              onChange={(e) => setSubmissionNote(e.target.value)}
              placeholder="Summarize what you completed and how to review it..."
              required
            />
          </div>
          <div>
            <Label>Deliverable link (optional)</Label>
            <Input
              value={submissionLink}
              onChange={(e) => setSubmissionLink(e.target.value)}
              placeholder="https://github.com/..., Figma, Drive, or live URL"
            />
          </div>
          <div>
            <Label>Upload deliverable file (optional, max 15MB)</Label>
            <input
              type="file"
              onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-surface file:text-foreground file:cursor-pointer"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setSubmitModal(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? 'Uploading...' : 'Submit for Approval'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Revision Modal */}
      <Modal
        open={Boolean(reviseModal)}
        onClose={() => setReviseModal(null)}
        title={`Request Revision: ${reviseModal?.title || ''}`}
      >
        <form onSubmit={handleRequestRevision} className="space-y-4">
          <div>
            <Label>Specific updates needed</Label>
            <Textarea
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="Detail the exact items to refine before approval..."
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setReviseModal(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Send Feedback
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dispute Modal */}
      <Modal
        open={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        title="Open Moderation Dispute"
        description="An administrator will review this workspace and evidence."
      >
        <form onSubmit={handleRaiseDispute} className="space-y-4">
          <div>
            <Label>Category</Label>
            <Input value={disputeCategory} onChange={(e) => setDisputeCategory(e.target.value)} required />
          </div>
          <div>
            <Label>Issue description</Label>
            <Textarea
              value={disputeDesc}
              onChange={(e) => setDisputeDesc(e.target.value)}
              placeholder="Explain what happened factually..."
              required
            />
          </div>
          <div>
            <Label>Evidence reference</Label>
            <Input
              value={disputeEvidence}
              onChange={(e) => setDisputeEvidence(e.target.value)}
              placeholder="Milestone name, message date, or link"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setDisputeOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm">
              Submit Dispute
            </Button>
          </div>
        </form>
      </Modal>

      {/* Two-Way Verified Review Modal */}
      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title={`Review ${otherUserName}`}
        description="Verified post-completion review recorded permanently in Firestore."
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <Label>Rating</Label>
            <div className="flex items-center gap-2 mt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= reviewRating ? 'text-warning fill-warning' : 'text-subtle-foreground'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Review Comment</Label>
            <Textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share clear, constructive feedback about communication, quality, and timeliness..."
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setReviewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Publish Verified Review'}
            </Button>
          </div>
        </form>
      </Modal>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType={isStudent ? 'business' : 'student'}
        targetId={otherUserId}
        targetLabel={otherUserName}
      />
    </div>
  );
}
