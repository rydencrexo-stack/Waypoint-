import React, { useState } from 'react';
import { Ban, Flag, ShieldAlert } from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import type { UserReport } from '../types/waypoint';
import { Button, Input, Modal, Textarea } from './ui/Primitives';
import { formatDate } from '../lib/utils';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: UserReport['targetType'];
  targetId: string;
  targetLabel?: string;
}

const REPORT_REASONS = [
  'Spam or misleading information',
  'Fraud or payment scam attempt',
  'Harassment or abusive conduct',
  'Intellectual property / plagiarism',
  'Fake profile or impersonation',
  'Other policy violation',
];

export function ReportModal({ open, onClose, targetType, targetId, targetLabel }: ReportModalProps) {
  const { submitReport } = useWaypoint();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    const ok = await submitReport({
      targetType,
      targetId,
      targetLabel,
      reason,
      details,
    });
    setSubmitting(false);
    if (ok) {
      setDetails('');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Report ${targetType}`}
      description={
        targetLabel
          ? `Submit a safety report for "${targetLabel}". Administrators review every report.`
          : 'Submit a safety report for administrator review.'
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">Reason</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">
            Details / Evidence
          </label>
          <Textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe what happened so moderators can act accurately..."
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" disabled={submitting} onClick={handleSubmit}>
            <Flag className="w-3.5 h-3.5" />
            {submitting ? 'Submitting...' : 'Submit Report'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function BlockedUsersPanel() {
  const { currentUser, blockedUsers, unblockUser } = useWaypoint();
  const mine = blockedUsers.filter((b) => b.blockerId === currentUser?.uid);

  return (
    <div className="wp-glass-card rounded-2xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-card-foreground">Blocked Users</h3>
      </div>
      {mine.length === 0 ? (
        <p className="px-5 py-5 text-xs text-muted-foreground">
          You have not blocked anyone. Blocking a user immediately disables direct messaging between accounts.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {mine.map((b) => (
            <div key={b.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Ban className="w-3.5 h-3.5 text-destructive" />
                <div>
                  <p className="font-semibold text-card-foreground">{b.blockedName || b.blockedId}</p>
                  <p className="text-subtle-foreground">Blocked {formatDate(b.createdAt)}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => unblockUser(b.blockedId)}>
                Unblock
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VerificationSubmissionCard() {
  const { currentUser, verificationRequests, submitVerificationRequest } = useWaypoint();
  const [docType, setDocType] = useState(
    currentUser?.role === 'business' ? 'Company Registration / GST' : 'College ID Card'
  );
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const myReqs = verificationRequests.filter((r) => r.userId === currentUser?.uid);

  const handleSubmit = async () => {
    setSubmitting(true);
    const ok = await submitVerificationRequest({ documentType: docType, note, file });
    setSubmitting(false);
    if (ok) {
      setNote('');
      setFile(null);
    }
  };

  return (
    <div className="wp-glass-card rounded-2xl p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-card-foreground">Identity / Document Verification</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Status: {currentUser?.verified ? 'Verified Account' : 'Unverified — submit proof for admin review'}
        </p>
      </div>
      {!currentUser?.verified && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Document Type</label>
            <Input value={docType} onChange={(e) => setDocType(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Upload Document (PDF / Image, max 10MB)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-surface file:text-foreground file:cursor-pointer"
            />
          </div>
          <Textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (e.g. college roll number, official domain, website URL)"
          />
          <Button size="sm" disabled={submitting} onClick={handleSubmit}>
            {submitting ? 'Submitting...' : 'Submit Verification Request'}
          </Button>
        </div>
      )}
      {myReqs.length > 0 && (
        <div className="pt-3 border-t border-border space-y-2">
          <p className="text-[11px] font-medium text-subtle-foreground">Previous Submissions</p>
          {myReqs.map((r) => (
            <div key={r.id} className="text-xs flex items-center justify-between gap-2">
              <span className="text-card-foreground truncate">{r.documentType} · {formatDate(r.createdAt)}</span>
              <span className="font-mono uppercase text-[11px] text-muted-foreground">{r.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
