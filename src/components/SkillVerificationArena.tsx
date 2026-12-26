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
      </div>
    );
  }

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
    </div>
  );
}
