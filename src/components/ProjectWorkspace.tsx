import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Paperclip,
  Send,
} from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import type { Milestone } from '../types/waypoint';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/utils';
import { Button, Input, Label, Modal, StatusText, StripedProgressBar, Textarea } from './ui/Primitives';
import { CountUpValue } from './ui/CountUpNumber';
import { MilestoneBreakdown } from './MilestoneBreakdown';

interface ProjectWorkspaceProps {
  assignmentId: string;
  onBack: () => void;
}

export function ProjectWorkspace({ assignmentId, onBack }: ProjectWorkspaceProps) {
  const {
    currentUser,
    assignments,
    messages,
    submitMilestone,
    reviewMilestone,
    sendMessage,
    createDispute,
  } = useWaypoint();

  const assignment = assignments.find((a) => a.id === assignmentId);
  const [submitModal, setSubmitModal] = useState<Milestone | null>(null);
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionLink, setSubmissionLink] = useState('');

  const [reviseModal, setReviseModal] = useState<Milestone | null>(null);
  const [revisionNote, setRevisionNote] = useState('');

  const [chatText, setChatText] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeCategory, setDisputeCategory] = useState('Scope & Revision Disagreement');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeEvidence, setDisputeEvidence] = useState('');

  if (!assignment || !currentUser) {
    return (
      <div className="p-8 border border-border bg-surface rounded-md">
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
      <div className="p-8 border border-destructive-border bg-destructive-bg rounded-md">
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
  const thread = messages.filter((m) => m.assignmentId === assignment.id);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendMessage(assignment.id, chatText, attachmentName || undefined);
    setChatText('');
    setAttachmentName('');
  };

  const handleSubmitDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitModal || !submissionNote.trim()) return;
    submitMilestone(assignment.id, submitModal.id, submissionNote, submissionLink);
    setSubmitModal(null);
    setSubmissionNote('');
    setSubmissionLink('');
  };

  const handleRequestRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviseModal || !revisionNote.trim()) return;
    reviewMilestone(assignment.id, reviseModal.id, false, revisionNote);
    setReviseModal(null);
    setRevisionNote('');
  };

  const handleRaiseDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeDesc.trim()) return;
    createDispute({
      assignmentId: assignment.id,
      category: disputeCategory,
      description: disputeDesc,
      evidence: disputeEvidence,
    });
    setDisputeOpen(false);
    setDisputeDesc('');
    setDisputeEvidence('');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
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
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {assignment.projectTitle}
            </h2>
            <StatusText status={assignment.status} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {assignment.businessName} · Student: {assignment.studentName} ({assignment.studentCollege})
          </p>
        </div>

        {(isStudent || isBusiness) && assignment.status === 'active' && (
          <Button variant="danger" size="sm" onClick={() => setDisputeOpen(true)}>
            <AlertTriangle className="w-3.5 h-3.5" />
            Report Dispute
          </Button>
        )}
      </div>

      {/* Summary metrics strip */}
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
            <CountUpValue value={assignment.milestones.filter((m) => m.status === 'approved').length} /> /{' '}
            {assignment.milestones.length}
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
        {/* Left: Requirements, Milestones, Activity */}
        <div className="lg:col-span-7 space-y-4">
          <section className="wp-glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-foreground">Project Requirements</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {assignment.requirements}
            </p>
          </section>

          <MilestoneBreakdown
            assignment={assignment}
            isStudent={isStudent}
            isBusiness={isBusiness}
            onRequestSignOff={(ms) => setSubmitModal(ms)}
            onInstantApprove={(ms) => reviewMilestone(assignment.id, ms.id, true)}
            onRequestRevision={(ms) => setReviseModal(ms)}
          />

          <section className="wp-glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-foreground">Activity Timeline</h3>
            <div className="mt-3 divide-y divide-border">
              {assignment.activities.map((ev) => (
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

        {/* Right: Linked Workspace Chat */}
        <section className="lg:col-span-5 wp-glass-card rounded-2xl overflow-hidden flex flex-col h-[520px]">
          <div className="px-5 py-3.5 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Workspace Messages</h3>
            <p className="text-xs text-subtle-foreground mt-0.5">Private to project participants</p>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-background">
            {thread.length === 0 ? (
              <p className="text-xs text-subtle-foreground text-center py-10">
                No messages yet. Start the kickoff conversation.
              </p>
            ) : (
              thread.map((msg) => {
                const mine = msg.senderId === currentUser.uid;
                return (
                  <div key={msg.id} className={mine ? 'flex flex-col items-end' : 'flex flex-col items-start'}>
                    <div className="flex items-center gap-2 text-[11px] text-subtle-foreground mb-1">
                      <span>{msg.senderName}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(msg.createdAt)}</span>
                    </div>
                    <div
                      className={
                        mine
                          ? 'max-w-[85%] rounded-md bg-primary text-primary-foreground px-3.5 py-2.5 text-sm'
                          : 'max-w-[85%] rounded-md bg-card border border-border text-card-foreground px-3.5 py-2.5 text-sm'
                      }
                    >
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.attachmentName && (
                        <p className="mt-2 text-[11px] inline-flex items-center gap-1 opacity-80">
                          <Paperclip className="w-3 h-3" />
                          {msg.attachmentName}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-4 border-t border-border bg-surface space-y-2">
            <div className="flex items-center gap-2">
              <Input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Write a message..."
                className="flex-1"
              />
              <Button type="submit" size="sm">
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <Input
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              placeholder="Optional file name note (e.g. build-v2.pdf)"
              className="text-xs py-1.5"
            />
          </form>
        </section>
      </div>

      {/* Modals */}
      <Modal
        open={Boolean(submitModal)}
        onClose={() => setSubmitModal(null)}
        title={`Submit: ${submitModal?.title || ''}`}
        description="Share a concise summary and link to your deliverable."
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
            <Label>Deliverable link (GitHub, Figma, Drive, live URL)</Label>
            <Input
              value={submissionLink}
              onChange={(e) => setSubmissionLink(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setSubmitModal(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Submit for Approval
            </Button>
          </div>
        </form>
      </Modal>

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
    </div>
  );
}
