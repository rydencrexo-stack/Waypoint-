<<<<<<< HEAD
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Database,
  Download,
  ExternalLink,
  EyeOff,
  Filter,
  Flag,
  History,
  Image as ImageIcon,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DIFFICULTY_LIST,
  EXAM_CATALOG,
  EXAM_CATEGORIES,
  EXAM_DIFFICULTY_CONFIG,
  getExamById,
} from '../data/examCatalog';
import type {
  CertificateRecord,
  ExamCategory,
  ExamGradeResult,
  ExamQuestionPublic,
  ExamSessionResponse,
  ExamSpec,
  SkillAssessmentAttempt,
  SkillDifficulty,
} from '../types/waypoint';
import { useWaypoint } from '../services/dataStore';
import { BadgeWallet, CredentialDetailModal } from './BadgeWallet';
import { WaypointBadge, downloadBadgePng } from './ui/WaypointBadge';
import { ModalPortal } from './ui/ModalPortal';
import { GlassDropdown } from './ui/GlassDropdown';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { cn } from '../lib/utils';

type ArenaTab = 'available' | 'completed' | 'history' | 'wallet';
type SortOption = 'popular' | 'alpha' | 'recent';

const EXAMS_PER_PAGE = 9;

function buildPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 8) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

function PaginationBar({
  page,
  totalPages,
  totalItems,
  perPage,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
  onChange: (next: number) => void;
}) {
  if (totalItems === 0 || totalPages <= 1) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(totalItems, page * perPage);
  const items = buildPageNumbers(page, totalPages);

  return (
    <div className="rounded-2xl border border-sky-400/20 bg-[#081328]/80 backdrop-blur-xl px-3.5 sm:px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-[0_10px_30px_rgba(2,132,199,0.1)]">
      <p className="text-[11px] sm:text-xs text-slate-300 tabular-nums">
        Showing <span className="font-bold text-white">{from}–{to}</span> of{' '}
        <span className="font-bold text-sky-300">{totalItems}</span> exams
      </p>

      <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Exam pagination">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="h-9 px-3 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] hover:border-sky-400/40 text-xs font-semibold text-white inline-flex items-center gap-1 disabled:opacity-35 disabled:pointer-events-none transition-all duration-150 cursor-pointer active:scale-95"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden min-[420px]:inline">Prev</span>
        </button>

        {items.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-1.5 text-xs text-slate-500 select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onChange(item)}
              aria-current={item === page ? 'page' : undefined}
              className={cn(
                'h-9 min-w-[36px] px-2.5 rounded-xl text-xs font-bold tabular-nums border transition-all duration-200 cursor-pointer active:scale-95',
                item === page
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-sky-300/70 shadow-[0_6px_18px_rgba(14,165,233,0.4)] scale-[1.04]'
                  : 'bg-white/[0.04] text-slate-300 border-white/10 hover:bg-sky-500/15 hover:border-sky-400/40 hover:text-white'
              )}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="h-9 px-3 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] hover:border-sky-400/40 text-xs font-semibold text-white inline-flex items-center gap-1 disabled:opacity-35 disabled:pointer-events-none transition-all duration-150 cursor-pointer active:scale-95"
        >
          <span className="hidden min-[420px]:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </nav>
    </div>
  );
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDurationShort(totalSeconds?: number): string {
  if (!totalSeconds || totalSeconds <= 0) return '—';
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatAttemptDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function diffBadgeTone(difficulty: SkillDifficulty): string {
  if (difficulty === 'Advanced') return 'bg-amber-500/15 text-amber-300 border-amber-400/35';
  if (difficulty === 'Intermediate') return 'bg-sky-500/15 text-sky-300 border-sky-400/35';
  return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35';
}

export function SkillVerificationArena() {
  const { currentUser, skillAssessments, certificates, recordExamAttempt } = useWaypoint();

  const [tab, setTab] = useState<ArenaTab>('available');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ExamCategory>('All');
  const [selectedDifficultyFilter, setSelectedDifficultyFilter] = useState<'All' | SkillDifficulty>('All');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  // Independent per-exam difficulty selection on cards
  const [cardDifficulty, setCardDifficulty] = useState<Record<string, SkillDifficulty>>({});

  // Pre-exam rules modal
  const [pendingExam, setPendingExam] = useState<{ exam: ExamSpec; difficulty: SkillDifficulty } | null>(null);
  const [startingSession, setStartingSession] = useState(false);

  // Active exam runner state
  const [session, setSession] = useState<ExamSessionResponse | null>(null);
  const [activeExamSpec, setActiveExamSpec] = useState<ExamSpec | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [integrityWarning, setIntegrityWarning] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const [grading, setGrading] = useState(false);

  // Result view
  const [lastResult, setLastResult] = useState<{
    exam: ExamSpec;
    grade: ExamGradeResult;
    certificate: CertificateRecord | null;
    alreadyCertified: boolean;
    tabSwitches: number;
  } | null>(null);
  const resultBadgeRef = useRef<HTMLDivElement>(null);

  // Credential modal & history attempt modal
  const [modalCert, setModalCert] = useState<CertificateRecord | null>(null);
  const [selectedAttempt, setSelectedAttempt] = useState<SkillAssessmentAttempt | null>(null);

  // Test History filters
  const [historyStatus, setHistoryStatus] = useState<'All' | 'Passed' | 'Failed'>('All');
  const [historyDiff, setHistoryDiff] = useState<'All' | SkillDifficulty>('All');
  const [historyCategory, setHistoryCategory] = useState<'All' | ExamCategory>('All');
  const [historyDateRange, setHistoryDateRange] = useState<'all' | '7d' | '30d' | '90d'>('all');

  // Pagination state
  const [availablePage, setAvailablePage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);

  const submitLockRef = useRef(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const examListTopRef = useRef<HTMLDivElement>(null);

  const myAttempts = useMemo(
    () =>
      skillAssessments
        .filter((a) => a.userId === currentUser?.uid)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [skillAssessments, currentUser?.uid]
  );

  const myCertificates = useMemo(
    () =>
      certificates
        .filter((c) => c.userId === currentUser?.uid)
        .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()),
    [certificates, currentUser?.uid]
  );

  // Map of passed `(examId|skill_lower, difficulty) -> CertificateRecord | true`
  const passedLookup = useMemo(() => {
    const map = new Map<string, CertificateRecord | null>();
    for (const c of myCertificates) {
      if (c.examId) map.set(`${c.examId}::${c.difficulty}`, c);
      map.set(`skill:${c.skill.toLowerCase()}::${c.difficulty}`, c);
    }
    for (const a of myAttempts) {
      if (!a.passed) continue;
      const diff = a.difficulty || 'Intermediate';
      if (a.examId && !map.has(`${a.examId}::${diff}`)) map.set(`${a.examId}::${diff}`, null);
      if (!map.has(`skill:${a.skill.toLowerCase()}::${diff}`)) {
        map.set(`skill:${a.skill.toLowerCase()}::${diff}`, null);
      }
    }
    return map;
  }, [myCertificates, myAttempts]);

  const getPassedCert = useCallback(
    (exam: ExamSpec, diff: SkillDifficulty): { passed: boolean; cert: CertificateRecord | null } => {
      if (passedLookup.has(`${exam.id}::${diff}`)) {
        return { passed: true, cert: passedLookup.get(`${exam.id}::${diff}`) || null };
      }
      if (passedLookup.has(`skill:${exam.skill.toLowerCase()}::${diff}`)) {
        return { passed: true, cert: passedLookup.get(`skill:${exam.skill.toLowerCase()}::${diff}`) || null };
      }
      return { passed: false, cert: null };
    },
    [passedLookup]
  );

  const getCardDiff = (examId: string): SkillDifficulty => {
    if (selectedDifficultyFilter !== 'All') return selectedDifficultyFilter;
    return cardDifficulty[examId] || 'Beginner';
  };

  // Close search dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Live search matches & suggestions
  const matchesQuery = useCallback((exam: ExamSpec, raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return true;
    if (exam.name.toLowerCase().includes(q)) return true;
    if (exam.skill.toLowerCase().includes(q)) return true;
    if (exam.category.toLowerCase().includes(q)) return true;
    if (exam.description.toLowerCase().includes(q)) return true;
    if (exam.keywords.some((k) => k.toLowerCase().includes(q))) return true;
    if (exam.verifiedSkills.some((s) => s.toLowerCase().includes(q))) return true;
    return false;
  }, []);

  const searchSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return EXAM_CATALOG.slice(0, 6);
    return EXAM_CATALOG.filter((e) => matchesQuery(e, searchQuery)).slice(0, 7);
  }, [searchQuery, matchesQuery]);

  // Filtered & sorted exams for Available tab
  const availableExams = useMemo(() => {
    const list = EXAM_CATALOG.filter((exam) => {
      if (selectedCategory !== 'All' && exam.category !== selectedCategory) return false;
      if (!matchesQuery(exam, searchQuery)) return false;

      if (selectedDifficultyFilter !== 'All') {
        return !getPassedCert(exam, selectedDifficultyFilter).passed;
      }
      // Show in Available if at least one of the 3 difficulties is not yet passed
      return DIFFICULTY_LIST.some((d) => !getPassedCert(exam, d).passed);
    });

    if (sortBy === 'alpha') return list.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'recent') return list.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    return list.sort((a, b) => b.popularity - a.popularity);
  }, [selectedCategory, searchQuery, selectedDifficultyFilter, sortBy, matchesQuery, getPassedCert]);

  // Completed entries (each passed exam + difficulty tracked independently)
  const completedEntries = useMemo(() => {
    const entries: {
      key: string;
      exam: ExamSpec;
      difficulty: SkillDifficulty;
      cert: CertificateRecord | null;
      bestScore: number;
      date: string;
    }[] = [];

    for (const exam of EXAM_CATALOG) {
      if (selectedCategory !== 'All' && exam.category !== selectedCategory) continue;
      if (!matchesQuery(exam, searchQuery)) continue;

      for (const diff of DIFFICULTY_LIST) {
        if (selectedDifficultyFilter !== 'All' && diff !== selectedDifficultyFilter) continue;
        const { passed, cert } = getPassedCert(exam, diff);
        if (!passed) continue;

        const matchingAttempt = myAttempts.find(
          (a) =>
            a.passed &&
            (a.examId === exam.id || a.skill.toLowerCase() === exam.skill.toLowerCase()) &&
            (a.difficulty || 'Intermediate') === diff
        );
        entries.push({
          key: `${exam.id}_${diff}`,
          exam,
          difficulty: diff,
          cert,
          bestScore: cert?.score ?? matchingAttempt?.score ?? 100,
          date: cert?.issuedAt ?? matchingAttempt?.createdAt ?? new Date().toISOString(),
        });
      }
    }

    if (sortBy === 'alpha') return entries.sort((a, b) => a.exam.name.localeCompare(b.exam.name));
    return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [selectedCategory, searchQuery, selectedDifficultyFilter, sortBy, matchesQuery, getPassedCert, myAttempts]);

  // Reset pagination whenever search query or filters change
  useEffect(() => {
    setAvailablePage(1);
    setCompletedPage(1);
  }, [searchQuery, selectedCategory, selectedDifficultyFilter, sortBy]);

  const availableTotalPages = Math.max(1, Math.ceil(availableExams.length / EXAMS_PER_PAGE));
  const completedTotalPages = Math.max(1, Math.ceil(completedEntries.length / EXAMS_PER_PAGE));

  useEffect(() => {
    if (availablePage > availableTotalPages) setAvailablePage(availableTotalPages);
  }, [availablePage, availableTotalPages]);

  useEffect(() => {
    if (completedPage > completedTotalPages) setCompletedPage(completedTotalPages);
  }, [completedPage, completedTotalPages]);

  const paginatedAvailable = useMemo(
    () =>
      availableExams.slice(
        (availablePage - 1) * EXAMS_PER_PAGE,
        availablePage * EXAMS_PER_PAGE
      ),
    [availableExams, availablePage]
  );

  const paginatedCompleted = useMemo(
    () =>
      completedEntries.slice(
        (completedPage - 1) * EXAMS_PER_PAGE,
        completedPage * EXAMS_PER_PAGE
      ),
    [completedEntries, completedPage]
  );

  const scrollToExamListTop = () => {
    if (examListTopRef.current) {
      examListTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Filtered Test History
  const filteredHistory = useMemo(() => {
    const nowMs = Date.now();
    return myAttempts.filter((a) => {
      if (historyStatus === 'Passed' && !a.passed) return false;
      if (historyStatus === 'Failed' && a.passed) return false;
      if (historyDiff !== 'All' && (a.difficulty || 'Intermediate') !== historyDiff) return false;
      if (historyCategory !== 'All' && (a.category || '') !== historyCategory) return false;
      if (historyDateRange !== 'all') {
        const days = historyDateRange === '7d' ? 7 : historyDateRange === '30d' ? 30 : 90;
        const ageMs = nowMs - new Date(a.createdAt).getTime();
        if (ageMs > days * 86_400_000) return false;
      }
      return true;
    });
  }, [myAttempts, historyStatus, historyDiff, historyCategory, historyDateRange]);

  const submitExam = useCallback(
    async (isAuto = false) => {
      if (!session || !activeExamSpec || submitLockRef.current) return;
      submitLockRef.current = true;
      setShowSubmitModal(false);
      setGrading(true);
      try {
        const res = await fetch('/api/exams/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionToken: session.sessionToken,
            answers,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data?.error || 'Could not grade exam on server.');
          submitLockRef.current = false;
          return;
        }
        const grade = data as ExamGradeResult;
        const saved = await recordExamAttempt({
          gradeResult: grade,
          certificationTitle: activeExamSpec.certificationTitle,
          verifiedSkills: activeExamSpec.verifiedSkills,
          tabSwitchCount: tabSwitches,
        });
        setLastResult({
          exam: activeExamSpec,
          grade,
          certificate: saved?.certificate || null,
          alreadyCertified: saved?.alreadyCertified || false,
          tabSwitches,
        });
        setSession(null);
        setActiveExamSpec(null);
        if (isAuto) {
          toast.info('Time expired — your exam was submitted and graded automatically.');
        }
      } catch {
        toast.error('Network error while grading exam. Please retry submitting.');
        submitLockRef.current = false;
      } finally {
        setGrading(false);
      }
    },
    [session, activeExamSpec, answers, tabSwitches, recordExamAttempt]
  );

  // Countdown timer during active exam
  useEffect(() => {
    if (!session || grading) return;
    if (secondsLeft <= 0) {
      void submitExam(true);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, secondsLeft, grading, submitExam]);

  // Exam integrity listeners (tab-switch warning, focus-loss tracking, beforeunload)
  useEffect(() => {
    if (!session) return;
    const onVisibility = () => {
      if (document.hidden) {
        setTabSwitches((n) => n + 1);
        setIntegrityWarning('Tab switch detected. Stay on the exam window; switches are logged with your attempt.');
      }
    };
    const onBlur = () => {
      setTabSwitches((n) => n + 1);
      setIntegrityWarning('Window focus lost. Switching away is recorded in your attempt summary.');
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [session]);

  const startExamSession = async (exam: ExamSpec, difficulty: SkillDifficulty) => {
    setStartingSession(true);
    submitLockRef.current = false;
    try {
      const res = await fetch('/api/exams/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: exam.id, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Could not start examination session.');
        return;
      }
      const sess = data as ExamSessionResponse;
      const initialAnswers: Record<string, number | string> = {};
      for (const q of sess.questions) {
        if ((q.type === 'coding' || q.type === 'sql') && q.starterCode) {
          initialAnswers[q.id] = q.starterCode;
        }
      }
      setSession(sess);
      setActiveExamSpec(exam);
      setAnswers(initialAnswers);
      setFlaggedIds({});
      setCurrentIdx(0);
      setSecondsLeft(sess.durationMinutes * 60);
      setTabSwitches(0);
      setIntegrityWarning(null);
      setPendingExam(null);
      setLastResult(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      toast.error('Could not reach exam server. Please ensure the server is running.');
    } finally {
      setStartingSession(false);
    }
  };

  // Summary metrics
  const totalPassedCount = completedEntries.length;
  const stats = useMemo(() => {
    const passedTotal = myAttempts.filter((a) => a.passed).length;
    const failedTotal = myAttempts.length - passedTotal;
    const avgScore =
      myAttempts.length > 0
        ? Math.round(myAttempts.reduce((acc, a) => acc + a.score, 0) / myAttempts.length)
        : 0;
    return {
      totalExams: EXAM_CATALOG.length,
      badgesEarned: myCertificates.length,
      passedTotal,
      failedTotal,
      avgScore,
    };
  }, [myAttempts, myCertificates]);

  // =================== ACTIVE EXAM RUNNER VIEW ===================
  if (session && activeExamSpec) {
    const q: ExamQuestionPublic = session.questions[currentIdx];
    const isCodeLike = q.type === 'coding' || q.type === 'sql';
    const currentAns = answers[q.id];
    const answeredCount = session.questions.filter((item) => {
      const val = answers[item.id];
      if (item.type === 'coding' || item.type === 'sql') {
        return typeof val === 'string' && val.trim() !== (item.starterCode || '').trim() && val.trim().length > 0;
      }
      return typeof val === 'number';
    }).length;
    const flaggedCount = Object.values(flaggedIds).filter(Boolean).length;
    const unansweredCount = session.totalQuestions - answeredCount;
    const urgentTime = secondsLeft <= 300;

    return (
      <div className="space-y-4">
        {/* Top Sticky Exam Bar */}
        <div className="sticky top-2 z-30 rounded-2xl border border-sky-400/25 bg-[#081226]/95 backdrop-blur-xl px-4 sm:px-5 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-extrabold text-white truncate">
                {activeExamSpec.name}
              </span>
              <span className={cn('px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase', diffBadgeTone(session.difficulty))}>
                {session.difficulty} · {session.tier}
              </span>
              <span className="hidden md:inline text-[11px] text-sky-300/80 font-medium">
                Pass: {session.passCorrect}/{session.totalQuestions}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Question {currentIdx + 1} of {session.totalQuestions} · {answeredCount} answered
              {flaggedCount > 0 && ` · ${flaggedCount} flagged`}
              {tabSwitches > 0 && (
                <span className="text-amber-400 font-semibold ml-2">
                  · {tabSwitches} focus warning{tabSwitches > 1 ? 's' : ''}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Red curved-square countdown timer */}
            <div
              className={cn(
                'px-3.5 py-2 rounded-xl bg-red-600 text-white font-mono text-sm sm:text-base font-extrabold tracking-wide shadow-[0_0_20px_rgba(220,38,38,0.45)] flex items-center gap-1.5',
                urgentTime && 'animate-pulse bg-red-700'
              )}
            >
              <Clock className="w-4 h-4" />
              {formatClock(secondsLeft)}
            </div>

            <button
              type="button"
              onClick={() => setShowPaletteMobile((v) => !v)}
              className="lg:hidden px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-white text-xs font-semibold cursor-pointer"
            >
              Questions
            </button>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              disabled={grading}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-lg cursor-pointer transition-colors"
            >
              {grading ? 'Grading...' : 'Submit Exam'}
            </button>
          </div>
        </div>

        {/* Integrity warning banner */}
        {integrityWarning && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/12 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{integrityWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setIntegrityWarning(null)}
              className="text-amber-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Workspace: Question Surface + Palette */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Question Card (copy/cut/context-menu disabled on prompt surface) */}
          <div className="lg:col-span-8 xl:col-span-9 rounded-3xl border border-sky-400/20 bg-[#0a162e]/95 backdrop-blur-xl p-5 sm:p-7 space-y-5 shadow-2xl">
            <div
              className="space-y-4 select-none"
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-extrabold tabular-nums">
                    Q{currentIdx + 1}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 text-[11px] font-bold uppercase tracking-wider">
                    {q.type === 'coding' ? (
                      <>
                        <Code2 className="w-3.5 h-3.5 text-cyan-400" /> Code Writing
                      </>
                    ) : q.type === 'sql' ? (
                      <>
                        <Database className="w-3.5 h-3.5 text-emerald-400" /> SQL Query
                      </>
                    ) : q.type === 'output' ? (
                      'Output Prediction'
                    ) : q.type === 'debug' ? (
                      'Debugging & Fix'
                    ) : (
                      'Multiple Choice'
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFlaggedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors',
                    flaggedIds[q.id]
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  )}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {flaggedIds[q.id] ? 'Marked for Review' : 'Mark for Review'}
                </button>
              </div>

              <h2 className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                {q.prompt}
              </h2>

              {q.codeSnippet && (
                <pre className="rounded-2xl bg-[#040a17] border border-sky-400/20 p-4 text-xs sm:text-sm font-mono text-sky-100 overflow-x-auto leading-relaxed">
                  <code>{q.codeSnippet}</code>
                </pre>
              )}

              {q.schemaHint && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 p-3.5 text-xs text-emerald-200 font-mono">
                  <span className="font-bold uppercase tracking-wider text-emerald-300 block mb-1">
                    Database Schema
                  </span>
                  {q.schemaHint}
                </div>
              )}

              {q.examples && q.examples.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Examples
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.examples.map((ex, idx) => (
                      <div key={idx} className="rounded-xl bg-[#040a17] border border-white/10 p-3 text-xs font-mono space-y-1">
                        <p className="text-slate-400">Input: <span className="text-white">{ex.input}</span></p>
                        <p className="text-slate-400">Output: <span className="text-cyan-300">{ex.output}</span></p>
                        {ex.explanation && <p className="text-slate-500 font-sans text-[11px]">{ex.explanation}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Answer Area: MCQ Options OR Code/SQL Editor */}
            {!isCodeLike && q.options && (
              <div className="space-y-2.5 pt-1">
                {q.options.map((opt, idx) => {
                  const chosen = currentAns === idx;
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      className={cn(
                        'w-full text-left rounded-2xl border p-4 flex items-start gap-3.5 transition-all cursor-pointer select-none',
                        chosen
                          ? 'bg-sky-500/20 border-sky-400 text-white shadow-[0_0_20px_rgba(14,165,233,0.18)]'
                          : 'bg-[#060f22] border-white/10 text-slate-200 hover:border-sky-400/40 hover:bg-white/[0.04]'
                      )}
                    >
                      <span
                        className={cn(
                          'w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5',
                          chosen
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-white/10 text-slate-300'
                        )}
                      >
                        {letter}
                      </span>
                      <span className="text-sm leading-relaxed font-medium">{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {isCodeLike && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-sky-300 uppercase tracking-wider">
                    {q.type === 'sql' ? 'SQL Query Editor' : `${(q.language || 'javascript').toUpperCase()} Editor`}
                  </span>
                  <span>
                    {q.type === 'sql'
                      ? 'Evaluated for safe SQL structure & clauses on the server'
                      : q.language === 'javascript'
                      ? 'Executed against hidden test cases in isolated Node VM'
                      : 'Evaluated by server-side structural verification'}
                  </span>
                </div>
                <textarea
                  value={typeof currentAns === 'string' ? currentAns : q.starterCode || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      const target = e.currentTarget;
                      const start = target.selectionStart;
                      const end = target.selectionEnd;
                      const val = target.value;
                      const next = val.slice(0, start) + '  ' + val.slice(end);
                      setAnswers((prev) => ({ ...prev, [q.id]: next }));
                      window.setTimeout(() => {
                        target.selectionStart = target.selectionEnd = start + 2;
                      }, 0);
                    }
                  }}
                  spellCheck={false}
                  rows={q.type === 'sql' ? 8 : 13}
                  placeholder={q.type === 'sql' ? 'Write your SQL query here...' : 'Write your solution code here...'}
                  className="w-full rounded-2xl bg-[#030812] border border-sky-400/25 focus:border-sky-400 focus:outline-none p-4 font-mono text-xs sm:text-sm text-cyan-100 leading-relaxed resize-y"
                />
                {q.testCases && q.testCases.length > 0 && (
                  <div className="rounded-xl bg-[#050c1d] border border-white/10 p-3 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Sample Test Cases ({q.testCases.length})
                    </p>
                    {q.testCases.map((tc, i) => (
                      <div key={i} className="text-xs font-mono text-slate-300 flex flex-wrap gap-3">
                        <span className="text-slate-500">#{i + 1}</span>
                        <span>in: <span className="text-white">{tc.input}</span></span>
                        <span>out: <span className="text-emerald-300">{tc.hidden ? 'Hidden' : tc.expectedOutput}</span></span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>

              <span className="hidden sm:inline text-xs text-slate-400 tabular-nums">
                {currentIdx + 1} / {session.totalQuestions}
              </span>

              {currentIdx < session.totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(session.totalQuestions - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-lg"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-lg"
                >
                  <Send className="w-4 h-4" /> Review & Submit
                </button>
              )}
            </div>
          </div>

          {/* Question Palette Sidebar */}
          <aside
            className={cn(
              'lg:col-span-4 xl:col-span-3 rounded-3xl border border-sky-400/20 bg-[#0a162e]/95 backdrop-blur-xl p-4 sm:p-5 space-y-4 shadow-xl',
              showPaletteMobile ? 'block' : 'hidden lg:block'
            )}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Question Palette
              </h3>
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                {answeredCount}/{session.totalQuestions}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-5 gap-1.5 max-h-[360px] overflow-y-auto pr-1">
              {session.questions.map((item, idx) => {
                const val = answers[item.id];
                const isAnswered =
                  item.type === 'coding' || item.type === 'sql'
                    ? typeof val === 'string' &&
                      val.trim() !== (item.starterCode || '').trim() &&
                      val.trim().length > 0
                    : typeof val === 'number';
                const isFlagged = !!flaggedIds[item.id];
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowPaletteMobile(false);
                    }}
                    className={cn(
                      'h-9 rounded-lg text-xs font-bold tabular-nums border transition-all cursor-pointer',
                      isCurrent
                        ? 'bg-sky-400 text-slate-950 border-white ring-2 ring-sky-300/60'
                        : isFlagged
                        ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                        : isAnswered
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 pt-2 border-t border-white/10">
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-emerald-500/60" /> Answered ({answeredCount})</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-amber-400/70" /> Flagged ({flaggedCount})</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-sky-400" /> Current</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-white/15" /> Unanswered ({unansweredCount})</div>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed flex items-start gap-1.5">
              <EyeOff className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
              Copy/cut/right-click are blocked on questions and focus switches are logged. Browser tools cannot completely prevent OS-level screenshots or external cameras.
            </p>
          </aside>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitModal && (
          <ModalPortal
            onClose={() => setShowSubmitModal(false)}
            ariaLabel="Submit Final Exam Confirmation"
          >
            <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-sky-400/25 bg-[#0b1730] p-5 sm:p-6 space-y-4 shadow-2xl text-white">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-sky-400" />
                <h3 className="text-lg font-bold">Submit Final Exam?</h3>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 p-3">
                  <p className="text-xl font-extrabold text-emerald-300 tabular-nums">{answeredCount}</p>
                  <p className="text-[10px] uppercase text-emerald-200/80">Answered</p>
                </div>
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/25 p-3">
                  <p className="text-xl font-extrabold text-amber-300 tabular-nums">{flaggedCount}</p>
                  <p className="text-[10px] uppercase text-amber-200/80">Flagged</p>
                </div>
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/25 p-3">
                  <p className="text-xl font-extrabold text-rose-300 tabular-nums">{unansweredCount}</p>
                  <p className="text-[10px] uppercase text-rose-200/80">Blank</p>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your answers are submitted to the WAYPOINT server for independent grading. Passing requires{' '}
                <strong className="text-white">{session.passCorrect} correct answers</strong> out of {session.totalQuestions}.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Continue Exam
                </button>
                <button
                  type="button"
                  onClick={() => void submitExam(false)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Confirm & Grade
                </button>
              </div>
            </div>
          </ModalPortal>
        )}
      </div>
    );
  }

  // =================== POST-EXAM RESULT VIEW ===================
  if (lastResult) {
    const { exam, grade, certificate, alreadyCertified } = lastResult;
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div
          className={cn(
            'rounded-3xl border p-6 sm:p-8 shadow-2xl space-y-6',
            grade.passed
              ? 'bg-gradient-to-br from-[#07192f] via-[#0a213d] to-[#051120] border-emerald-400/35'
              : 'bg-gradient-to-br from-[#190c14] via-[#13162b] to-[#090d1a] border-rose-400/30'
          )}
        >
          <div className="flex flex-col md:flex-row items-center gap-6">
            {grade.passed ? (
              <div ref={resultBadgeRef} className="shrink-0">
                <WaypointBadge
                  title={exam.certificationTitle}
                  skill={exam.skill}
                  difficulty={grade.difficulty}
                  tier={grade.tier}
                  motif={exam.badgeMotif}
                  palette={exam.palette}
                  size="lg"
                />
              </div>
            ) : (
              <div className="w-28 h-28 rounded-3xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center shrink-0">
                <XCircle className="w-14 h-14 text-rose-400" />
              </div>
            )}

            <div className="flex-1 text-center md:text-left space-y-2.5">
              <div
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border',
                  grade.passed
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                    : 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                )}
              >
                {grade.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {grade.passed ? 'Server-Verified Pass — Credential Issued' : 'Not Passed — Attempt Logged'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {exam.name} · {grade.difficulty}
              </h2>
              <p className="text-sm text-slate-300">
                {grade.passed
                  ? alreadyCertified
                    ? 'You passed again! Your existing unique credential remains active without duplicates.'
                    : `Congratulations! Your ${grade.tier} badge, verified skills, and downloadable PDF certificate are now live in your Badge Wallet and Profile.`
                  : `You scored ${grade.correctCount}/${grade.totalQuestions} (${grade.score}%). You need ${grade.passRequired} correct answers to pass. Review the breakdown and retake whenever ready.`}
              </p>
            </div>
          </div>

          {/* Score Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Score</p>
              <p className={cn('text-2xl font-extrabold tabular-nums mt-1', grade.passed ? 'text-emerald-400' : 'text-rose-400')}>
                {grade.score}%
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Correct / Wrong</p>
              <p className="text-xl font-extrabold text-white tabular-nums mt-1">
                <span className="text-emerald-400">{grade.correctCount}</span> / <span className="text-rose-400">{grade.incorrectCount}</span>
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Time Taken</p>
              <p className="text-xl font-extrabold text-sky-300 tabular-nums mt-1">
                {formatDurationShort(grade.durationSeconds)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Focus Alerts</p>
              <p className="text-xl font-extrabold text-amber-300 tabular-nums mt-1">
                {lastResult.tabSwitches}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            {grade.breakdown.mcqTotal > 0 && (
              <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                MCQ / Debug / Output: <strong className="text-white">{grade.breakdown.mcqCorrect}/{grade.breakdown.mcqTotal}</strong>
              </span>
            )}
            {grade.breakdown.codingTotal > 0 && (
              <span className="px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-400/20 text-cyan-200">
                Coding: <strong className="text-white">{grade.breakdown.codingCorrect}/{grade.breakdown.codingTotal}</strong>
              </span>
            )}
            {grade.breakdown.sqlTotal > 0 && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-emerald-200">
                SQL Queries: <strong className="text-white">{grade.breakdown.sqlCorrect}/{grade.breakdown.sqlTotal}</strong>
              </span>
            )}
            <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 font-mono text-[11px] text-sky-300">
              Sig: {grade.verificationSignature.slice(0, 12)}…
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
            {grade.passed && certificate && (
              <>
                <button
                  type="button"
                  onClick={() => void downloadCertificatePdf(certificate)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download Certificate PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const svg = resultBadgeRef.current?.querySelector('svg') ?? null;
                    downloadBadgePng(svg, `${exam.id}_${grade.difficulty}`);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" /> Download Badge PNG
                </button>
                <button
                  type="button"
                  onClick={() => setModalCert(certificate)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 text-xs font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" /> View Credential & QR
                </button>
              </>
            )}

            {!grade.passed && (
              <button
                type="button"
                onClick={() => setPendingExam({ exam, difficulty: grade.difficulty })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Retake Exam
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setLastResult(null);
                setTab(grade.passed ? 'wallet' : 'history');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold ml-auto cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Skill Arena
            </button>
          </div>
        </div>

        {modalCert && <CredentialDetailModal cert={modalCert} onClose={() => setModalCert(null)} />}
=======
import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Play, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { SKILL_ASSESSMENTS, type SkillAssessmentBank } from '../data/seedData';
import { useWaypoint } from '../services/dataStore';
import { Button, StatusBadge } from './ui/Primitives';
import { cn, formatDate } from '../lib/utils';

export function SkillVerificationArena() {
  const { currentUser, skillAssessments, recordSkillAssessment, students } = useWaypoint();
  const [activeBank, setActiveBank] = useState<SkillAssessmentBank | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{
    skill: string;
    score: number;
    passed: boolean;
    correct: number;
    total: number;
  } | null>(null);

  const myStudent = students.find((s) => s.userId === currentUser?.uid);
  const myAttempts = skillAssessments
    .filter((a) => a.userId === currentUser?.uid)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const verifiedSet = new Set([
    ...(myStudent?.verifiedSkills || []),
    ...myAttempts.filter((a) => a.passed).map((a) => a.skill),
  ]);

  useEffect(() => {
    if (!activeBank) return;
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeBank]);

  const startAssessment = (bank: SkillAssessmentBank) => {
    setActiveBank(bank);
    setQuestionIndex(0);
    setAnswers({});
    setElapsedSeconds(0);
    setLastResult(null);
  };

  const finishAssessment = async () => {
    if (!activeBank || submitting) return;
    setSubmitting(true);
    let correct = 0;
    activeBank.questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });
    const saved = await recordSkillAssessment({
      skill: activeBank.skill,
      correctCount: correct,
      totalQuestions: activeBank.questions.length,
      durationSeconds: elapsedSeconds,
    });
    setLastResult({
      skill: activeBank.skill,
      score: saved?.score ?? Math.round((correct / activeBank.questions.length) * 100),
      passed: (saved?.score ?? Math.round((correct / activeBank.questions.length) * 100)) >= 75,
      correct,
      total: activeBank.questions.length,
    });
    setActiveBank(null);
    setSubmitting(false);
  };

  if (activeBank) {
    const q = activeBank.questions[questionIndex];
    const selected = answers[q.id];
    const isLast = questionIndex === activeBank.questions.length - 1;
    const answeredAll = activeBank.questions.every((item) => answers[item.id] !== undefined);
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;

    return (
      <div className="wp-glass-card rounded-2xl p-6 max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-xs text-muted-foreground">{activeBank.category} Verification</p>
            <h2 className="text-lg font-semibold text-card-foreground">{activeBank.skill} Assessment</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
            <span className="text-xs font-mono tabular-nums text-subtle-foreground">
              {questionIndex + 1}/{activeBank.questions.length}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm sm:text-base font-medium text-card-foreground leading-relaxed">
            {q.prompt}
          </p>
          <div className="space-y-2.5">
            {q.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                className={cn(
                  'w-full text-left px-4 py-3 rounded-xl border text-sm transition-all cursor-pointer',
                  selected === idx
                    ? 'bg-selected-bg text-selected-fg border-selected-border font-medium'
                    : 'bg-surface/70 border-border text-card-foreground hover:border-border-strong'
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveBank(null)}
            >
              Exit
            </Button>
            {questionIndex > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
              >
                Previous
              </Button>
            )}
          </div>
          {isLast ? (
            <Button
              size="sm"
              disabled={!answeredAll || submitting}
              onClick={finishAssessment}
            >
              {submitting ? 'Grading...' : 'Submit Assessment'}
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={selected === undefined}
              onClick={() => setQuestionIndex((i) => Math.min(activeBank.questions.length - 1, i + 1))}
            >
              Next Question
            </Button>
          )}
        </div>
>>>>>>> origin/main
      </div>
    );
  }

<<<<<<< HEAD
  // =================== MAIN ARENA LOBBY ===================
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-sky-400/20 bg-gradient-to-br from-[#071329] via-[#0c2144] to-[#061022] p-5 sm:p-7 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-12 -top-16 w-64 h-64 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-sky-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Server-Verified Examination & Certification Platform
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              WAYPOINT Skill Arena
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/90">
              {stats.totalExams} professional certifications across Programming, Frontend, Backend, Databases, Cybersecurity, and Cloud & Skills. Pass any level independently to unlock QR-verified PDF certificates & Credly-style digital badges.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-slate-950/55 border border-white/10 px-4 py-3 text-center">
              <p className="text-lg font-extrabold text-white tabular-nums">{stats.totalExams}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Exams</p>
            </div>
            <div className="rounded-2xl bg-slate-950/55 border border-sky-400/20 px-4 py-3 text-center">
              <p className="text-lg font-extrabold text-sky-300 tabular-nums">{stats.badgesEarned}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Badges</p>
            </div>
            <div className="rounded-2xl bg-slate-950/55 border border-emerald-400/20 px-4 py-3 text-center">
              <p className="text-lg font-extrabold text-emerald-300 tabular-nums">{stats.passedTotal}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Passed</p>
            </div>
            <div className="rounded-2xl bg-slate-950/55 border border-white/10 px-4 py-3 text-center">
              <p className="text-lg font-extrabold text-amber-300 tabular-nums">{stats.avgScore}%</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Avg Score</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="relative z-10 flex flex-wrap gap-2 mt-6 pt-5 border-t border-white/10">
          {[
            { id: 'available' as ArenaTab, label: 'Available Exams', count: availableExams.length, icon: BookOpen },
            { id: 'completed' as ArenaTab, label: 'Completed Exams', count: totalPassedCount, icon: CheckCircle2 },
            { id: 'history' as ArenaTab, label: 'Test History', count: myAttempts.length, icon: History },
            { id: 'wallet' as ArenaTab, label: 'Badge Wallet', count: myCertificates.length, icon: Award },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer border',
                  active
                    ? 'bg-sky-500 text-white border-sky-300/60 shadow-[0_6px_22px_rgba(14,165,233,0.35)]'
                    : 'bg-slate-950/45 text-slate-300 border-white/10 hover:border-sky-400/35 hover:text-white'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums',
                    active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300'
                  )}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Curved Glassmorphism Search & Animated Filters (Available + Completed tabs) */}
      {(tab === 'available' || tab === 'completed') && (
        <div ref={examListTopRef} className="relative z-20 space-y-3 scroll-mt-16">
          {/* Top toolbar row: Shorter compact search bar + Difficulty pills + Glass Sort dropdown */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div ref={searchWrapRef} className="relative w-full lg:max-w-md xl:max-w-lg">
              <div className="rounded-full border border-sky-400/30 bg-[#081328]/72 backdrop-blur-2xl px-3.5 h-11 flex items-center gap-2.5 shadow-[0_8px_28px_rgba(2,132,199,0.14)] focus-within:border-sky-400 focus-within:bg-[#0a1a35]/88 focus-within:ring-2 focus-within:ring-sky-400/25 focus-within:shadow-[0_10px_34px_rgba(14,165,233,0.28)] transition-all duration-200">
                <Search className="w-4 h-4 text-sky-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search exams (Python, React, SQL, AWS)..."
                  className="flex-1 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Instant Glass Suggestion Dropdown */}
              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="wp-pop-in absolute left-0 right-0 top-[calc(100%+8px)] z-40 rounded-2xl border border-sky-400/30 bg-[#071226]/95 backdrop-blur-2xl p-1.5 shadow-[0_20px_50px_rgba(2,6,23,0.7)]">
                  {searchSuggestions.length === 0 ? (
                    <p className="px-4 py-3.5 text-xs text-slate-400 text-center">
                      No exams matched “{searchQuery}”. Try Python, SQL, React, Linux, or Docker.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5 max-h-72 overflow-y-auto wp-no-scrollbar">
                      {searchSuggestions.map((item) => {
                        const diff = getCardDiff(item.id);
                        const cfg = EXAM_DIFFICULTY_CONFIG[diff];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery(item.name);
                              setSearchFocused(false);
                            }}
                            className="w-full px-3.5 py-2.5 rounded-xl hover:bg-sky-500/14 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-white truncate">{item.name}</p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {item.category} · {item.description}
                              </p>
                            </div>
                            <span className="shrink-0 px-2 py-1 rounded-lg bg-red-600/90 text-white text-[10px] font-bold">
                              {cfg.durationMinutes} MIN
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Animated Difficulty Filter Pills */}
              <div className="flex items-center gap-1 rounded-full bg-[#081328]/70 backdrop-blur-xl border border-sky-400/20 p-1">
                {(['All', ...DIFFICULTY_LIST] as const).map((d) => {
                  const active = selectedDifficultyFilter === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDifficultyFilter(d)}
                      className={cn(
                        'px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] font-bold transition-all duration-200 ease-out cursor-pointer active:scale-95',
                        active
                          ? d === 'Advanced'
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-[0_4px_16px_rgba(245,158,11,0.4)] scale-[1.04]'
                            : d === 'Beginner'
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-[0_4px_16px_rgba(16,185,129,0.4)] scale-[1.04]'
                            : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-[0_4px_16px_rgba(14,165,233,0.42)] scale-[1.04]'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                      )}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>

              {/* Glassmorphic Sort Dropdown */}
              <GlassDropdown<SortOption>
                value={sortBy}
                onChange={setSortBy}
                prefix="Sort"
                ariaLabel="Sort exams"
                options={[
                  { value: 'popular', label: 'Popular', sublabel: 'Most attempted first' },
                  { value: 'alpha', label: 'A–Z', sublabel: 'Alphabetical order' },
                  { value: 'recent', label: 'Recently Added', sublabel: 'Newest exams first' },
                ]}
              />
            </div>
          </div>

          {/* Animated Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...EXAM_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    'px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-all duration-200 ease-out cursor-pointer active:scale-95',
                    active
                      ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 border-white/80 font-bold shadow-[0_6px_18px_rgba(56,189,248,0.35)] scale-[1.04]'
                      : 'bg-[#081328]/60 text-slate-300 border-sky-400/20 hover:text-white hover:border-sky-400/50 hover:bg-sky-500/12'
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =================== TAB 1: AVAILABLE EXAMS =================== */}
      {tab === 'available' && (
        <div className="space-y-4">
          {availableExams.length === 0 ? (
            <div className="wp-glass-card rounded-3xl p-10 text-center space-y-2">
              <Trophy className="w-8 h-8 text-sky-400 mx-auto" />
              <h3 className="text-base font-bold text-foreground">No available exams match your filters</h3>
              <p className="text-xs text-muted-foreground">
                Try clearing search or switching categories — or view your Completed Exams tab!
              </p>
            </div>
          ) : (
            <>
              <div
                key={`avail-${availablePage}-${selectedCategory}-${selectedDifficultyFilter}-${sortBy}-${searchQuery}`}
                className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 wp-fade-up"
              >
                {paginatedAvailable.map((exam) => {
                  const activeDiff = getCardDiff(exam.id);
                  const cfg = EXAM_DIFFICULTY_CONFIG[activeDiff];
                  const status = getPassedCert(exam, activeDiff);

                  return (
                    <div
                      key={exam.id}
                      className="group relative rounded-2xl sm:rounded-3xl border border-sky-400/20 hover:border-sky-400/55 bg-gradient-to-b from-[#0b1831]/95 to-[#060f20]/95 backdrop-blur-xl p-3 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-4 shadow-[0_10px_30px_rgba(2,132,199,0.08)] hover:shadow-[0_18px_42px_rgba(2,132,199,0.2)] transition-all duration-200 hover:-translate-y-0.5"
                    >
                      {/* RED CURVED-SQUARE TIMER — TOP RIGHT */}
                      <div className="flex items-start justify-between gap-2 sm:gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <span className="inline-block text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-sky-300/90 truncate max-w-full">
                            {exam.category}
                          </span>
                          <h3 className="text-sm sm:text-xl font-extrabold text-white tracking-tight leading-snug group-hover:text-sky-200 transition-colors line-clamp-2">
                            {exam.name}
                          </h3>
                        </div>

                        <div className="shrink-0 rounded-xl sm:rounded-2xl bg-red-600 text-white px-2 py-1.5 sm:px-3 sm:py-2 text-center shadow-[0_6px_18px_rgba(220,38,38,0.42)] border border-red-400/40 min-w-[42px] sm:min-w-[64px]">
                          <p className="text-xs sm:text-sm font-extrabold leading-none tabular-nums">
                            {cfg.durationMinutes}
                          </p>
                          <p className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider mt-0.5 text-red-100">
                            MIN
                          </p>
                        </div>
                      </div>

                      {/* Description beneath name */}
                      <p className="text-[11px] sm:text-[13px] text-slate-300/85 leading-snug sm:leading-relaxed line-clamp-2">
                        {exam.description}
                      </p>

                      {/* Independent 3-Level Selector Pills */}
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        {DIFFICULTY_LIST.map((d) => {
                          const lvlPassed = getPassedCert(exam, d).passed;
                          const selected = activeDiff === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() =>
                                setCardDifficulty((prev) => ({ ...prev, [exam.id]: d }))
                              }
                              className={cn(
                                'flex-1 py-1 sm:py-1.5 px-1 sm:px-2 rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-bold uppercase tracking-wider border transition-all duration-150 inline-flex items-center justify-center gap-0.5 sm:gap-1 cursor-pointer active:scale-95',
                                selected
                                  ? d === 'Advanced'
                                    ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                                    : d === 'Intermediate'
                                    ? 'bg-sky-500/25 border-sky-400 text-sky-200 shadow-[0_0_12px_rgba(14,165,233,0.25)]'
                                    : 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                              )}
                            >
                              {lvlPassed && <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-400 shrink-0" />}
                              <span>{d.slice(0, 3)}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* LARGE PROMINENT QUESTIONS | PASS REQUIREMENT */}
                      <div className="rounded-xl sm:rounded-2xl bg-[#040a16]/90 border border-sky-400/20 px-2.5 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-2">
                        <div className="min-w-0">
                          <p className="text-xs sm:text-base font-extrabold text-white tracking-tight tabular-nums leading-none truncate">
                            {cfg.totalQuestions} Qs
                            <span className="hidden sm:inline"> · {cfg.tier}</span>
                          </p>
                          <p className="text-[10px] sm:text-[11px] font-bold text-cyan-300 mt-1 tabular-nums leading-none">
                            {cfg.passCorrect} TO PASS
                          </p>
                        </div>
                        <span className={cn('hidden sm:inline-flex px-2 py-1 rounded-lg border text-[10px] font-bold shrink-0', diffBadgeTone(activeDiff))}>
                          {activeDiff}
                        </span>
                      </div>

                      {/* Card CTA */}
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        {status.passed && status.cert ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setModalCert(status.cert)}
                              className="flex-1 h-9 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-600/20 border border-emerald-400/40 hover:bg-emerald-600/30 text-emerald-200 text-[11px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98]"
                            >
                              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="truncate">Credential</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingExam({ exam, difficulty: activeDiff })}
                              className="h-9 sm:h-11 px-2.5 sm:px-3.5 rounded-xl sm:rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold cursor-pointer active:scale-95"
                              title="Retake practice attempt"
                            >
                              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingExam({ exam, difficulty: activeDiff })}
                            className="w-full h-9 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-[11px] sm:text-sm font-bold shadow-[0_8px_22px_rgba(14,165,233,0.3)] inline-flex items-center justify-center gap-1 sm:gap-2 cursor-pointer transition-all active:scale-[0.98]"
                          >
                            <Play className="w-3 h-3 sm:w-4 sm:h-4 fill-current shrink-0" />
                            <span className="truncate">Start {activeDiff}</span>
                            <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 hidden min-[480px]:inline shrink-0" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <PaginationBar
                page={availablePage}
                totalPages={availableTotalPages}
                totalItems={availableExams.length}
                perPage={EXAMS_PER_PAGE}
                onChange={(next) => {
                  setAvailablePage(next);
                  scrollToExamListTop();
                }}
              />
            </>
          )}
        </div>
      )}

      {/* =================== TAB 2: COMPLETED EXAMS =================== */}
      {tab === 'completed' && (
        <div className="space-y-4">
          {completedEntries.length === 0 ? (
            <div className="wp-glass-card rounded-3xl p-10 text-center space-y-3">
              <Award className="w-10 h-10 text-sky-400/70 mx-auto" />
              <h3 className="text-base font-bold text-foreground">No completed certifications yet</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Pass any Beginner, Intermediate, or Advanced exam and it will automatically move here with its verified badge and PDF certificate.
              </p>
              <button
                type="button"
                onClick={() => setTab('available')}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Browse Available Exams
              </button>
            </div>
          ) : (
            <>
              <div
                key={`comp-${completedPage}-${selectedCategory}-${selectedDifficultyFilter}-${sortBy}-${searchQuery}`}
                className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 wp-fade-up"
              >
                {paginatedCompleted.map(({ key, exam, difficulty, cert, bestScore, date }) => {
                  const cfg = EXAM_DIFFICULTY_CONFIG[difficulty];
                  return (
                    <div
                      key={key}
                      className="rounded-2xl sm:rounded-3xl border border-emerald-400/30 bg-gradient-to-b from-[#071f27]/95 to-[#06101e]/95 p-3.5 sm:p-5 space-y-3 sm:space-y-4 shadow-xl"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <WaypointBadge
                          title={exam.certificationTitle}
                          skill={exam.skill}
                          difficulty={difficulty}
                          tier={cfg.tier}
                          motif={exam.badgeMotif}
                          palette={exam.palette}
                          size="sm"
                        />
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Passed
                        </span>
                      </div>

                      <div>
                        <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-sky-300">{exam.category}</p>
                        <h3 className="text-sm sm:text-lg font-extrabold text-white mt-0.5 truncate">{exam.name}</h3>
                        <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                          {difficulty} · Best: <strong className="text-emerald-300">{bestScore}%</strong>
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">{formatAttemptDate(date)}</p>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 pt-2 border-t border-white/10">
                        {cert && (
                          <button
                            type="button"
                            onClick={() => setModalCert(cert)}
                            className="flex-1 h-9 sm:h-10 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> View
                          </button>
                        )}
                        {cert && (
                          <button
                            type="button"
                            onClick={() => void downloadCertificatePdf(cert)}
                            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                            title="Download PDF Certificate"
                          >
                            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPendingExam({ exam, difficulty })}
                          className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold cursor-pointer"
                          title="Retake practice"
                        >
                          <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <PaginationBar
                page={completedPage}
                totalPages={completedTotalPages}
                totalItems={completedEntries.length}
                perPage={EXAMS_PER_PAGE}
                onChange={(next) => {
                  setCompletedPage(next);
                  scrollToExamListTop();
                }}
              />
            </>
          )}
        </div>
      )}

      {/* =================== TAB 3: TEST HISTORY =================== */}
      {tab === 'history' && (
        <div className="space-y-4">
          {/* Glassmorphic History Filters */}
          <div className="relative z-20 wp-glass-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground mr-1">
              <Filter className="w-3.5 h-3.5 text-sky-400" /> Filters:
            </div>
            <GlassDropdown<'All' | 'Passed' | 'Failed'>
              value={historyStatus}
              onChange={setHistoryStatus}
              ariaLabel="Filter history by result"
              align="left"
              options={[
                { value: 'All', label: 'All Results' },
                { value: 'Passed', label: 'Passed Only' },
                { value: 'Failed', label: 'Failed Only' },
              ]}
            />
            <GlassDropdown<'All' | SkillDifficulty>
              value={historyDiff}
              onChange={setHistoryDiff}
              ariaLabel="Filter history by difficulty"
              align="left"
              options={[
                { value: 'All', label: 'All Difficulties' },
                { value: 'Beginner', label: 'Beginner' },
                { value: 'Intermediate', label: 'Intermediate' },
                { value: 'Advanced', label: 'Advanced' },
              ]}
            />
            <GlassDropdown<'All' | ExamCategory>
              value={historyCategory}
              onChange={setHistoryCategory}
              ariaLabel="Filter history by category"
              align="left"
              options={[
                { value: 'All', label: 'All Categories' },
                ...EXAM_CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
            />
            <GlassDropdown<'all' | '7d' | '30d' | '90d'>
              value={historyDateRange}
              onChange={setHistoryDateRange}
              ariaLabel="Filter history by date range"
              align="left"
              options={[
                { value: 'all', label: 'All Time' },
                { value: '7d', label: 'Last 7 Days' },
                { value: '30d', label: 'Last 30 Days' },
                { value: '90d', label: 'Last 90 Days' },
              ]}
            />
          </div>

          {filteredHistory.length === 0 ? (
            <div className="wp-glass-card rounded-3xl p-10 text-center space-y-2">
              <History className="w-8 h-8 text-muted-foreground mx-auto" />
              <h3 className="text-sm font-bold text-foreground">No exam attempts recorded yet</h3>
              <p className="text-xs text-muted-foreground">
                Every passed and failed exam attempt will appear here with full score breakdown and retake options.
              </p>
            </div>
          ) : (
            <div className="wp-glass-card rounded-3xl overflow-hidden border border-border">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-border bg-elevated/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-3.5">Exam</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Difficulty</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Score</th>
                      <th className="px-4 py-3.5">Correct / Wrong</th>
                      <th className="px-4 py-3.5">Time</th>
                      <th className="px-4 py-3.5">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70 text-xs">
                    {filteredHistory.map((a) => {
                      const wrong = a.incorrectCount ?? Math.max(0, a.totalQuestions - a.correctCount);
                      return (
                        <tr
                          key={a.id}
                          onClick={() => setSelectedAttempt(a)}
                          className="hover:bg-sky-500/5 transition-colors cursor-pointer"
                        >
                          <td className="px-4 py-3.5 font-bold text-foreground">{a.skill}</td>
                          <td className="px-4 py-3.5 text-muted-foreground">{a.category || 'Technical'}</td>
                          <td className="px-4 py-3.5">
                            <span className={cn('px-2 py-0.5 rounded-md border text-[10px] font-bold', diffBadgeTone(a.difficulty || 'Intermediate'))}>
                              {a.difficulty || 'Intermediate'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">{formatAttemptDate(a.createdAt)}</td>
                          <td className="px-4 py-3.5 font-extrabold tabular-nums text-foreground">{a.score}%</td>
                          <td className="px-4 py-3.5 tabular-nums">
                            <span className="text-emerald-400 font-bold">{a.correctCount}</span> /{' '}
                            <span className="text-rose-400 font-bold">{wrong}</span>
                          </td>
                          <td className="px-4 py-3.5 text-muted-foreground tabular-nums">{formatDurationShort(a.durationSeconds)}</td>
                          <td className="px-4 py-3.5">
                            {a.passed ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-400/30 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" /> Passed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-400/30 text-[10px] font-bold">
                                <XCircle className="w-3 h-3" /> Failed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================== TAB 4: BADGE WALLET =================== */}
      {tab === 'wallet' && (
        <BadgeWallet
          certificates={myCertificates}
          onOpenArena={() => setTab('available')}
          title="Badge Wallet"
        />
      )}

      {/* =================== PRE-EXAM RULES MODAL =================== */}
      {pendingExam && (
        <ModalPortal
          onClose={() => !startingSession && setPendingExam(null)}
          closeDisabled={startingSession}
          ariaLabel={`${pendingExam.exam.name} Examination Instructions`}
        >
          <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-y-auto rounded-3xl border border-sky-400/35 bg-[#081328] text-white p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-[0_24px_70px_rgba(2,6,23,0.8)] overscroll-contain">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  {pendingExam.exam.category} · {pendingExam.difficulty} ({EXAM_DIFFICULTY_CONFIG[pendingExam.difficulty].tier})
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold mt-0.5 leading-snug">
                  {pendingExam.exam.name} Examination
                </h2>
              </div>
              <div className="flex items-start gap-2 shrink-0">
                <div className="rounded-2xl bg-red-600 px-3 py-2 text-center border border-red-400/40 shadow-[0_6px_18px_rgba(220,38,38,0.4)]">
                  <p className="text-sm font-extrabold leading-none tabular-nums">
                    {EXAM_DIFFICULTY_CONFIG[pendingExam.difficulty].durationMinutes}
                  </p>
                  <p className="text-[9px] font-bold uppercase">MIN</p>
                </div>
                <button
                  type="button"
                  onClick={() => !startingSession && setPendingExam(null)}
                  disabled={startingSession}
                  aria-label="Close instructions"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-2.5 sm:p-3">
                <p className="text-base sm:text-lg font-extrabold text-white tabular-nums">
                  {EXAM_DIFFICULTY_CONFIG[pendingExam.difficulty].totalQuestions}
                </p>
                <p className="text-[10px] uppercase text-slate-400">Questions</p>
              </div>
              <div className="rounded-2xl bg-slate-950/60 border border-emerald-400/20 p-2.5 sm:p-3">
                <p className="text-base sm:text-lg font-extrabold text-emerald-300 tabular-nums">
                  {EXAM_DIFFICULTY_CONFIG[pendingExam.difficulty].passCorrect}
                </p>
                <p className="text-[10px] uppercase text-slate-400">To Pass</p>
              </div>
              <div className="rounded-2xl bg-slate-950/60 border border-sky-400/20 p-2.5 sm:p-3">
                <p className="text-sm sm:text-base font-extrabold text-sky-300 truncate">
                  {EXAM_DIFFICULTY_CONFIG[pendingExam.difficulty].tier}
                </p>
                <p className="text-[10px] uppercase text-slate-400">Badge Tier</p>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-slate-300 bg-slate-950/50 rounded-2xl p-3.5 sm:p-4 border border-white/10">
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>Questions are delivered from the server without answer keys and graded independently on submission.</span>
              </li>
              <li className="flex items-start gap-2">
                <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Copy, cut, and right-click are restricted on question text. Tab switches and focus losses are logged.</span>
              </li>
              <li className="flex items-start gap-2">
                <Layers className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{EXAM_DIFFICULTY_CONFIG[pendingExam.difficulty].summary}</span>
              </li>
              <li className="flex items-start gap-2 text-slate-400">
                <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>Note: Web browsers deter casual copying but cannot completely prevent OS screenshots or external cameras.</span>
              </li>
            </ul>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingExam(null)}
                disabled={startingSession}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void startExamSession(pendingExam.exam, pendingExam.difficulty)}
                disabled={startingSession}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs sm:text-sm font-bold shadow-[0_8px_22px_rgba(14,165,233,0.35)] cursor-pointer disabled:opacity-60 transition-all active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                {startingSession ? 'Preparing Exam...' : 'Start Exam Now'}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* =================== ATTEMPT DETAIL MODAL =================== */}
      {selectedAttempt && (
        <ModalPortal
          onClose={() => setSelectedAttempt(null)}
          ariaLabel={`${selectedAttempt.skill} Attempt Details`}
        >
          <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-y-auto rounded-3xl border border-sky-400/25 bg-[#09152b] text-white p-5 sm:p-6 space-y-5 shadow-2xl overscroll-contain">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  {selectedAttempt.category || 'Technical'} · {selectedAttempt.difficulty || 'Intermediate'}
                </p>
                <h3 className="text-xl font-extrabold mt-0.5">{selectedAttempt.skill}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{formatAttemptDate(selectedAttempt.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                aria-label="Close attempt details"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3">
                <p className={cn('text-xl font-extrabold tabular-nums', selectedAttempt.passed ? 'text-emerald-400' : 'text-rose-400')}>
                  {selectedAttempt.score}%
                </p>
                <p className="text-[10px] uppercase text-slate-400">Score</p>
              </div>
              <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3">
                <p className="text-lg font-extrabold text-white tabular-nums">
                  {selectedAttempt.correctCount}/{selectedAttempt.totalQuestions}
                </p>
                <p className="text-[10px] uppercase text-slate-400">Correct</p>
              </div>
              <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3">
                <p className="text-lg font-extrabold text-sky-300 tabular-nums">
                  {formatDurationShort(selectedAttempt.durationSeconds)}
                </p>
                <p className="text-[10px] uppercase text-slate-400">Time</p>
              </div>
            </div>

            {selectedAttempt.breakdown && (
              <div className="rounded-2xl bg-slate-950/50 border border-white/10 p-4 space-y-1.5 text-xs">
                <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px] mb-2">Section Breakdown</p>
                {selectedAttempt.breakdown.mcqTotal > 0 && (
                  <p className="flex justify-between">
                    <span className="text-slate-300">MCQ / Output / Debug</span>
                    <span className="font-bold text-white">{selectedAttempt.breakdown.mcqCorrect}/{selectedAttempt.breakdown.mcqTotal}</span>
                  </p>
                )}
                {selectedAttempt.breakdown.codingTotal > 0 && (
                  <p className="flex justify-between">
                    <span className="text-slate-300">Coding Challenges</span>
                    <span className="font-bold text-cyan-300">{selectedAttempt.breakdown.codingCorrect}/{selectedAttempt.breakdown.codingTotal}</span>
                  </p>
                )}
                {selectedAttempt.breakdown.sqlTotal > 0 && (
                  <p className="flex justify-between">
                    <span className="text-slate-300">SQL Queries</span>
                    <span className="font-bold text-emerald-300">{selectedAttempt.breakdown.sqlCorrect}/{selectedAttempt.breakdown.sqlTotal}</span>
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              {selectedAttempt.certificateId && (
                <a
                  href={`#/verify-certificate?id=${selectedAttempt.certificateId}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600/20 border border-emerald-400/35 text-emerald-200 text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Verify Credential
                </a>
              )}
              {!selectedAttempt.passed && selectedAttempt.examId && getExamById(selectedAttempt.examId) && (
                <button
                  type="button"
                  onClick={() => {
                    const ex = getExamById(selectedAttempt.examId!);
                    if (ex) {
                      setSelectedAttempt(null);
                      setPendingExam({ exam: ex, difficulty: selectedAttempt.difficulty || 'Beginner' });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Retake Exam
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {modalCert && <CredentialDetailModal cert={modalCert} onClose={() => setModalCert(null)} />}
=======
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Skill Verification Arena</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pass timed MCQ assessments (≥ 75%) to earn verified skill badges recorded in Firestore and boost talent match rankings.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
          <ShieldCheck className="w-4 h-4" />
          {verifiedSet.size} verified skill{verifiedSet.size === 1 ? '' : 's'}
        </span>
      </div>

      {lastResult && (
        <div
          className={cn(
            'rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3',
            lastResult.passed
              ? 'bg-surface border-success/40 text-foreground'
              : 'bg-warning-bg border-warning-border text-warning'
          )}
        >
          <div className="flex items-center gap-3">
            {lastResult.passed ? (
              <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" />
            )}
            <div>
              <p className="text-sm font-semibold">
                {lastResult.skill}: {lastResult.score}% ({lastResult.correct}/{lastResult.total} correct)
              </p>
              <p className="text-xs opacity-80">
                {lastResult.passed
                  ? 'Verified badge awarded and logged to your contribution heatmap.'
                  : 'Minimum passing threshold is 75%. Review concepts and retake anytime.'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const bank = SKILL_ASSESSMENTS.find((b) => b.skill === lastResult.skill);
              if (bank) startAssessment(bank);
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retake
          </Button>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SKILL_ASSESSMENTS.map((bank) => {
          const isVerified = verifiedSet.has(bank.skill);
          const best = myAttempts
            .filter((a) => a.skill === bank.skill)
            .reduce((max, a) => Math.max(max, a.score), 0);
          return (
            <div key={bank.skill} className="wp-glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-subtle-foreground">{bank.category}</p>
                    <h3 className="text-base font-semibold text-card-foreground">{bank.skill}</h3>
                  </div>
                  {isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/15 text-success px-2.5 py-0.5 text-[11px] font-semibold">
                      <Award className="w-3 h-3" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{bank.description}</p>
                <p className="text-[11px] text-subtle-foreground font-mono tabular-nums">
                  {bank.questions.length} MCQs · Pass ≥ {bank.passPercent}% · ~{bank.durationMinutes} min
                  {best > 0 && ` · Best ${best}%`}
                </p>
              </div>
              <Button
                size="sm"
                variant={isVerified ? 'outline' : 'primary'}
                onClick={() => startAssessment(bank)}
                className="w-full"
              >
                <Play className="w-3.5 h-3.5" />
                {isVerified ? 'Retake Assessment' : 'Start Assessment'}
              </Button>
            </div>
          );
        })}
      </div>

      {/* Attempt History */}
      <div className="wp-glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border">
          <h3 className="text-sm font-semibold text-card-foreground">Assessment Attempt History</h3>
        </div>
        {myAttempts.length === 0 ? (
          <p className="px-5 py-6 text-xs text-muted-foreground">
            No assessment attempts recorded yet. Complete any challenge above to save your result.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {myAttempts.map((a) => (
              <div key={a.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-card-foreground">{a.skill}</span>
                  <span className="text-muted-foreground ml-2 tabular-nums">
                    {a.correctCount}/{a.totalQuestions} correct · {a.score}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={a.passed ? 'approved' : 'revision_requested'} />
                  <span className="text-subtle-foreground">{formatDate(a.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
>>>>>>> origin/main
    </div>
  );
}
