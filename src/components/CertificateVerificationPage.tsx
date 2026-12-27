import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { WaypointLogo } from './ui/WaypointLogo';
import { WaypointBadge } from './ui/WaypointBadge';
import { QrCodeDisplay } from './ui/QrCodeDisplay';
import { useWaypoint } from '../services/dataStore';
import { EXAM_CATALOG, getExamById } from '../data/examCatalog';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import type { BadgeTier, CertificateRecord } from '../types/waypoint';

interface CertificateVerificationPageProps {
  onBack: () => void;
}

export function CertificateVerificationPage({ onBack }: CertificateVerificationPageProps) {
  const { verifyCertificateById, certificates } = useWaypoint();
  const [certId, setCertId] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<CertificateRecord | null>(null);
  const [downloading, setDownloading] = useState(false);

  const performLookup = async (rawId: string) => {
    const trimmed = rawId.trim().toUpperCase();
    if (!trimmed) return;
    setCertId(trimmed);
    setLoading(true);
    setSearched(true);
    try {
      const localMatch = certificates.find(
        (c) => c.verificationId.toUpperCase() === trimmed || c.id.toUpperCase() === trimmed
      );
      const found = localMatch || (await verifyCertificateById(trimmed));
      setResult(found);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx >= 0) {
      const params = new URLSearchParams(hash.slice(qIdx + 1));
      const id = params.get('id');
      if (id) {
        void performLookup(id);
      }
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(certId);
  };

  const meta = result
    ? (result.examId && getExamById(result.examId)) ||
      EXAM_CATALOG.find(
        (e) =>
          e.skill.toLowerCase() === result.skill.toLowerCase() ||
          e.name.toLowerCase() === result.skill.toLowerCase()
      )
    : undefined;

  const tier: BadgeTier = result
    ? result.badgeTier ||
      (result.difficulty === 'Advanced'
        ? 'Expert'
        : result.difficulty === 'Intermediate'
        ? 'Professional'
        : 'Foundation')
    : 'Foundation';

  const verifyUrl = result
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/#/verify-certificate?id=${result.verificationId}`
    : '';

  const handleDownload = async () => {
    if (!result) return;
    setDownloading(true);
    try {
      await downloadCertificatePdf(result);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen wp-fintech-canvas flex flex-col">
      <header className="border-b border-sky-400/15 bg-slate-950/60 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to WAYPOINT
          </button>
          <WaypointLogo size="sm" />
          <div className="text-[11px] text-sky-300/90 font-medium hidden sm:flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> Public Ledger Verification
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
            <Sparkles className="w-3.5 h-3.5" /> Credential Registry
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            Verify a WAYPOINT Credential
          </h1>
          <p className="text-sm text-slate-300/80 max-w-xl mx-auto">
            Enter the unique credential ID printed on any WAYPOINT digital badge or certificate (e.g.,{' '}
            <span className="font-mono text-sky-300">WP-CERT-2026-XXXXXX</span>) to confirm authenticity directly against Firestore.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="wp-fintech-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={certId}
              onChange={(e) => setCertId(e.target.value.toUpperCase())}
              placeholder="Enter Verification ID (e.g., WP-CERT-2026-AB12CD)"
              className="w-full h-11 pl-10 pr-4 rounded-2xl bg-slate-950/70 border border-sky-400/20 text-white placeholder:text-slate-500 text-sm font-mono focus:outline-none focus:border-sky-400 transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !certId.trim()}
            className="h-11 px-6 rounded-2xl wp-fintech-glow-btn text-sm font-semibold disabled:opacity-50 shrink-0 cursor-pointer"
          >
            {loading ? 'Verifying...' : 'Verify Credential'}
          </button>
        </form>

        {loading && (
          <div className="wp-fintech-card rounded-3xl p-10 text-center text-sm text-slate-300 animate-pulse">
            Checking the public WAYPOINT credential ledger...
          </div>
        )}

        {!loading && searched && result && (
          <div className="wp-fintech-card rounded-3xl overflow-hidden border border-emerald-400/35">
            <div className="bg-gradient-to-r from-emerald-600/25 via-sky-500/20 to-blue-600/25 border-b border-emerald-400/20 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-emerald-300">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-semibold">Authentic Verified Credential · Active</span>
              </div>
              <span className="font-mono text-xs text-sky-200 bg-slate-950/50 border border-sky-400/25 px-3 py-1 rounded-full">
                {result.verificationId}
              </span>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                <WaypointBadge
                  title={result.certificationTitle || `${result.skill} Certification`}
                  skill={result.skill}
                  difficulty={result.difficulty}
                  tier={tier}
                  motif={meta?.badgeMotif || 'waves'}
                  palette={meta?.palette}
                  verificationId={result.verificationId}
                  size="lg"
                />

                <div className="flex-1 text-center md:text-left space-y-2.5">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400 font-medium">
                    Awarded To
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white">{result.studentName}</h2>
                  <p className="text-base font-semibold text-sky-300">
                    {result.certificationTitle || `${result.skill} Certification`}
                  </p>
                  <p className="text-xs text-slate-300">
                    Issued by <strong className="text-white">{result.issuer || 'WAYPOINT'}</strong> · {result.category} · Lifetime Validity
                  </p>

                  <div className="flex flex-wrap justify-center md:justify-start gap-1.5 pt-1">
                    {(result.verifiedSkills?.length ? result.verifiedSkills : [result.skill]).map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-200"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-center shrink-0">
                  <QrCodeDisplay value={verifyUrl} size={112} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1.5">
                    Scan to Verify
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10">
                <div className="bg-slate-950/50 rounded-2xl p-3 border border-white/5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Exam Score</p>
                  <p className="text-lg font-bold text-emerald-400 tabular-nums mt-0.5">
                    {result.score}%
                    {typeof result.correctCount === 'number' && typeof result.totalQuestions === 'number' && (
                      <span className="text-xs text-slate-400 font-medium ml-1">
                        ({result.correctCount}/{result.totalQuestions})
                      </span>
                    )}
                  </p>
                </div>
                <div className="bg-slate-950/50 rounded-2xl p-3 border border-white/5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Level & Tier</p>
                  <p className="text-sm font-semibold text-white mt-1">
                    {result.difficulty} · {tier}
                  </p>
                </div>
                <div className="bg-slate-950/50 rounded-2xl p-3 border border-white/5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Format</p>
                  <p className="text-sm font-semibold text-white mt-1">
                    {result.assessmentType === 'coding'
                      ? 'Coding Challenge'
                      : result.assessmentType === 'exam'
                      ? 'Proctored Exam'
                      : 'Skill MCQ Exam'}
                  </p>
                </div>
                <div className="bg-slate-950/50 rounded-2xl p-3 border border-white/5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Issued On</p>
                  <p className="text-sm font-semibold text-white mt-1">
                    {new Date(result.issuedAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-[11px] text-slate-400">
                  No private contact information (email/phone) is stored on public credential records.
                </p>
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl wp-fintech-glow-btn text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloading ? 'Generating PDF...' : 'Download PDF Certificate'}
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && searched && !result && (
          <div className="wp-fintech-card rounded-3xl p-8 text-center border border-rose-400/25 space-y-2.5">
            <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto" />
            <h3 className="text-base font-semibold text-white">No credential found for “{certId}”</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Double-check the verification ID format (for example, WP-CERT-2026-XXXXXX). Only credentials issued after passing a WAYPOINT examination appear here.
            </p>
          </div>
        )}

        <div className="wp-fintech-card rounded-2xl p-4 flex items-center justify-between gap-3 text-xs text-slate-400">
          <span>Issued by WAYPOINT Skill Verification Arena. Beginner: 14/20 · Intermediate: 35/50 · Advanced: 60/70.</span>
          <a
            href="#/landing"
            onClick={(e) => {
              e.preventDefault();
              onBack();
            }}
            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-medium shrink-0"
          >
            Platform Home <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </main>
    </div>
  );
}
