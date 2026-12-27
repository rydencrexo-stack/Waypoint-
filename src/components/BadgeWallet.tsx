import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { BadgeTier, CertificateRecord } from '../types/waypoint';
import { getExamById, EXAM_CATALOG } from '../data/examCatalog';
import { WaypointBadge, downloadBadgePng } from './ui/WaypointBadge';
import { QrCodeDisplay } from './ui/QrCodeDisplay';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { ModalPortal } from './ui/ModalPortal';
import { cn } from '../lib/utils';

interface BadgeWalletProps {
  certificates: CertificateRecord[];
  studentName?: string;
  onOpenArena?: () => void;
  title?: string;
  compact?: boolean;
  className?: string;
}

function resolveExamMeta(cert: CertificateRecord) {
  if (cert.examId) {
    const byId = getExamById(cert.examId);
    if (byId) return byId;
  }
  const lower = cert.skill.toLowerCase();
  return EXAM_CATALOG.find(
    (e) => e.skill.toLowerCase() === lower || e.name.toLowerCase() === lower
  );
}

function resolveTier(cert: CertificateRecord): BadgeTier {
  if (cert.badgeTier) return cert.badgeTier;
  if (cert.difficulty === 'Advanced') return 'Expert';
  if (cert.difficulty === 'Intermediate') return 'Professional';
  return 'Foundation';
}

function formatIssued(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Issued recently';
  return `Issued ${d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })}`;
}

export function CredentialDetailModal({
  cert,
  onClose,
}: {
  cert: CertificateRecord;
  onClose: () => void;
}) {
  const badgeContainerRef = useRef<HTMLDivElement>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copied, setCopied] = useState(false);

  const meta = resolveExamMeta(cert);
  const tier = resolveTier(cert);
  const certTitle = cert.certificationTitle || meta?.certificationTitle || `${cert.skill} Certification`;
  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#/verify-certificate?id=${cert.verificationId}`
      : `#/verify-certificate?id=${cert.verificationId}`;
  const verifiedSkills = cert.verifiedSkills?.length ? cert.verifiedSkills : [cert.skill];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      toast.success('Verification link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy link automatically.');
    }
  };

  const handleShare = async () => {
    const shareText = `I earned the WAYPOINT ${certTitle} (${tier}) verified credential! Verify ID: ${cert.verificationId}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `WAYPOINT — ${certTitle}`,
          text: shareText,
          url: verifyUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable -> copy fallback
      }
    }
    await handleCopyLink();
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadCertificatePdf(cert);
      toast.success('Certificate PDF downloaded.');
    } catch {
      toast.error('Failed to generate certificate PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadPng = () => {
    const svg = badgeContainerRef.current?.querySelector('svg') ?? null;
    if (!svg) {
      toast.error('Badge artwork is not ready yet.');
      return;
    }
    downloadBadgePng(svg, `${cert.skill}_${cert.difficulty}_${cert.verificationId}`);
    toast.success('Badge PNG downloaded.');
  };

  return (
    <ModalPortal onClose={onClose} ariaLabel={certTitle}>
      <div
        className="w-full max-w-3xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-y-auto rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200"
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 sm:px-7 py-4 bg-white/95 backdrop-blur border-b border-slate-100 rounded-t-3xl">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-600" />
            <span className="text-sm font-bold text-slate-900">Verified Credential Details</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Close credential modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Hero: Badge Artwork + Title + Status */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div ref={badgeContainerRef} className="shrink-0">
              <WaypointBadge
                title={certTitle}
                skill={cert.skill}
                difficulty={cert.difficulty}
                tier={tier}
                motif={meta?.badgeMotif || 'waves'}
                palette={meta?.palette}
                verificationId={cert.verificationId}
                size="lg"
              />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified & Active Credential
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                {certTitle}
              </h2>
              <p className="text-sm text-slate-600">
                Awarded to <span className="font-bold text-slate-900">{cert.studentName}</span>
              </p>
              <p className="text-xs text-slate-500">
                Issued by <span className="font-semibold text-slate-800">{cert.issuer || 'WAYPOINT'}</span> · {formatIssued(cert.issuedAt)} · Lifetime Validity
              </p>

              {/* Verified Skills */}
              <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-1">
                {verifiedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200/80 text-[11px] font-semibold text-sky-800"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Metadata + QR grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="sm:col-span-2 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Credential ID</p>
                <p className="text-xs sm:text-sm font-mono font-bold text-sky-700 mt-1 break-all">
                  {cert.verificationId}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Level & Tier</p>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  {cert.difficulty} · {tier}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exam Score</p>
                <p className="text-sm font-extrabold text-emerald-600 tabular-nums mt-1">
                  {cert.score}%
                  {typeof cert.correctCount === 'number' && typeof cert.totalQuestions === 'number' && (
                    <span className="text-xs font-medium text-slate-500 ml-1">
                      ({cert.correctCount}/{cert.totalQuestions})
                    </span>
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Category</p>
                <p className="text-sm font-semibold text-slate-800 mt-1">{cert.category}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col items-center justify-center text-center">
              <QrCodeDisplay value={verifyUrl} size={112} />
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-2">
                Scan to Verify Online
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60 transition-colors"
            >
              <Download className="w-4 h-4" />
              {downloadingPdf ? 'Generating PDF...' : 'Download Certificate PDF'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
              Download Badge PNG
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
            <a
              href={`#/verify-certificate?id=${cert.verificationId}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold ml-auto transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Verification
            </a>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

/**
 * Clean white professional Badge Wallet matching the Cisco/Credly-style
 * reference interface with a rounded top-left tab header and crisp 2-column grid.
 */
export function BadgeWallet({
  certificates,
  onOpenArena,
  title = 'Badge Wallet',
  compact = false,
  className,
}: BadgeWalletProps) {
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  const sortedCerts = useMemo(
    () =>
      [...certificates].sort(
        (a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()
      ),
    [certificates]
  );

  return (
    <section className={cn('w-full', className)} aria-label={title}>
      {/* Reference-style rounded white container with top tab header */}
      <div className="rounded-3xl bg-white text-slate-900 border border-slate-200/90 shadow-lg overflow-hidden">
        {/* Top tab strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 pt-5 pb-4 border-b border-slate-200/80 bg-gradient-to-b from-slate-50/90 to-white">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-t-2xl rounded-b-lg bg-white border border-slate-200 shadow-sm">
            <Award className="w-4 h-4 text-sky-600" />
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              {title}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-bold text-sky-700 tabular-nums">
              {sortedCerts.length}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <a
              href="#/verify-certificate"
              className="inline-flex items-center gap-1 text-slate-600 hover:text-sky-700 font-medium transition-colors"
            >
              Verify Registry <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {onOpenArena && (
              <button
                type="button"
                onClick={onOpenArena}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold shadow-sm cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Earn Badges
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 bg-slate-50/50">
          {sortedCerts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">No verified badges yet</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Pass any Beginner, Intermediate, or Advanced proctored examination in the Skill Arena to unlock official WAYPOINT digital badges and QR-verified PDF certificates here.
                </p>
              </div>
              {onOpenArena && (
                <button
                  type="button"
                  onClick={onOpenArena}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Open Skill Arena
                </button>
              )}
            </div>
          ) : (
            <div
              className={cn(
                'grid gap-4',
                compact
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2'
              )}
            >
              {sortedCerts.map((cert) => {
                const meta = resolveExamMeta(cert);
                const tier = resolveTier(cert);
                const certTitle =
                  cert.certificationTitle ||
                  meta?.certificationTitle ||
                  `${cert.skill} Certification`;

                return (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => setSelectedCert(cert)}
                    className="group text-left rounded-2xl bg-white border border-slate-200/95 hover:border-sky-400 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all hover:shadow-[0_12px_30px_rgba(2,132,199,0.12)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  >
                    {/* Badge Artwork centered cleanly like reference */}
                    <div className="flex items-center justify-center py-2">
                      <WaypointBadge
                        title={certTitle}
                        skill={cert.skill}
                        difficulty={cert.difficulty}
                        tier={tier}
                        motif={meta?.badgeMotif || 'waves'}
                        palette={meta?.palette}
                        verificationId={cert.verificationId}
                        size={compact ? 'sm' : 'md'}
                        className="transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03]"
                      />
                    </div>

                    {/* Certification details below artwork */}
                    <div className="space-y-1.5 border-t border-slate-100 pt-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-base font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors">
                          {certTitle}
                        </h4>
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-600">
                        {cert.issuer || 'WAYPOINT'} · {cert.difficulty} ({tier})
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                        <span>{formatIssued(cert.issuedAt)}</span>
                        <span className="font-mono text-[11px] font-semibold text-sky-700">
                          {cert.score}%
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {selectedCert && (
        <CredentialDetailModal
          cert={selectedCert}
          onClose={() => setSelectedCert(null)}
        />
      )}
    </section>
  );
}
