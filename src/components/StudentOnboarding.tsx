import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Search } from 'lucide-react';
import {
  EDUCATION_LEVELS,
  POPULAR_COLLEGES,
  SKILL_CATEGORIES,
  SPECIALISATIONS_BY_DEGREE,
} from '../data/seedData';
import { useWaypoint } from '../services/dataStore';
import type { StudentOnboardingDraft, UserAccount } from '../types/waypoint';
import { WaypointLogo } from './ui/WaypointLogo';
import { Button, Input } from './ui/Primitives';
import { ThemeMenuButton } from './ui/ThemeSwitcher';
import { cn } from '../lib/utils';

interface StudentOnboardingProps {
  user: UserAccount;
  onComplete: () => void;
  onExit: () => void;
}

const TOTAL_STEPS = 12;

export function StudentOnboarding({ user, onComplete, onExit }: StudentOnboardingProps) {
  const { getStudentDraft, saveStudentDraft, completeStudentOnboarding } = useWaypoint();
  const saved = getStudentDraft(user.uid);

  const initialStep = Math.min(
    Math.max(user.onboardingStep > 0 ? user.onboardingStep : 1, 1),
    TOTAL_STEPS
  );

  const [step, setStep] = useState<number>(initialStep);
  const [showSummary, setShowSummary] = useState(false);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [collegeSearch, setCollegeSearch] = useState(saved.college || '');
  const [customCollegeMode, setCustomCollegeMode] = useState(false);
  const [skillQuery, setSkillQuery] = useState('');
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [error, setError] = useState('');
  const [advancingChoice, setAdvancingChoice] = useState<string | null>(null);
  const advanceTimer = useRef<number | null>(null);

  const [draft, setDraft] = useState<StudentOnboardingDraft>({
    fullName: saved.fullName || user.displayName || '',
    countryCode: '+91',
    phone: (saved.phone || '').replace(/\D/g, '').slice(0, 10),
    college: saved.college || '',
    educationLevel: saved.educationLevel || '',
    customEducationLevel: saved.customEducationLevel || '',
    specialisation: saved.specialisation || '',
    customSpecialisation: saved.customSpecialisation || '',
    academicYear: saved.academicYear || '',
    graduationYear: saved.graduationYear || '',
    skills: saved.skills || [],
    experienceLevel: saved.experienceLevel || '',
    portfolioTypes: saved.portfolioTypes || [],
    portfolioLinks: saved.portfolioLinks || {},
    workPreference: saved.workPreference || '',
    availability: saved.availability || '',
  });

  const currentYear = new Date().getFullYear();
  const graduationYears = useMemo(
    () => Array.from({ length: 6 }, (_, i) => String(currentYear + i)),
    [currentYear]
  );

  const specialisations = useMemo(
    () =>
      SPECIALISATIONS_BY_DEGREE[draft.educationLevel] ||
      SPECIALISATIONS_BY_DEGREE['Other'],
    [draft.educationLevel]
  );

  const filteredColleges = useMemo(() => {
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return POPULAR_COLLEGES.slice(0, 8);
    return POPULAR_COLLEGES.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  }, [collegeSearch]);

  const updateDraft = (patch: Partial<StudentOnboardingDraft>, nextStep?: number) => {
    const merged = { ...draft, ...patch, countryCode: '+91' };
    setDraft(merged);
    saveStudentDraft(user.uid, merged, nextStep ?? step);
    setError('');
  };

  const clearTimer = () => {
    if (advanceTimer.current) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setAdvancingChoice(null);
  };

  const goNext = (overrideDraft?: Partial<StudentOnboardingDraft>) => {
    clearTimer();
    const merged = overrideDraft ? { ...draft, ...overrideDraft, countryCode: '+91' } : draft;
    if (step === 1 && !merged.fullName.trim()) {
      setError('Please enter your full name to continue.');
      return;
    }
    if (step === 2 && !/^\d{10}$/.test(merged.phone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (step === 3 && !merged.college.trim()) {
      setError('Please select or enter your college.');
      return;
    }
    if (step === 4) {
      if (!merged.educationLevel) {
        setError('Choose your current education level.');
        return;
      }
      if (merged.educationLevel === 'Other' && !merged.customEducationLevel?.trim()) {
        setError('Please specify your degree or program.');
        return;
      }
    }
    if (step === 5) {
      if (!merged.specialisation) {
        setError('Select your field of study.');
        return;
      }
      if (merged.specialisation === 'Other' && !merged.customSpecialisation?.trim()) {
        setError('Please enter your specialisation.');
        return;
      }
    }
    if (step === 8 && merged.skills.length === 0) {
      setError('Pick at least one skill you enjoy working with.');
      return;
    }

    setDirection('forward');
    if (step < TOTAL_STEPS) {
      const next = step + 1;
      saveStudentDraft(user.uid, merged, next);
      setStep(next);
    } else {
      saveStudentDraft(user.uid, merged, TOTAL_STEPS);
      setShowSummary(true);
    }
  };

  const goBack = () => {
    clearTimer();
    setError('');
    setDirection('back');
    if (showSummary) {
      setShowSummary(false);
      return;
    }
    if (step > 1) {
      setStep((s) => s - 1);
    }
  };

  const pickAndAutoAdvance = (
    patch: Partial<StudentOnboardingDraft>,
    skipAuto = false,
    choiceKey?: string
  ) => {
    clearTimer();
    const merged = { ...draft, ...patch, countryCode: '+91' };
    setDraft(merged);
    saveStudentDraft(user.uid, merged, step < TOTAL_STEPS ? step + 1 : TOTAL_STEPS);
    setError('');
    if (!skipAuto) {
      const key =
        choiceKey ??
        (Object.values(patch).find((v) => typeof v === 'string') as string | undefined) ??
        null;
      setAdvancingChoice(key);
      advanceTimer.current = window.setTimeout(() => {
        setAdvancingChoice(null);
        setDirection('forward');
        if (step < TOTAL_STEPS) {
          setStep(step + 1);
        } else {
          setShowSummary(true);
        }
      }, 1050);
    }
  };

  const toggleSkill = (skill: string) => {
    const exists = draft.skills.includes(skill);
    const nextSkills = exists
      ? draft.skills.filter((s) => s !== skill)
      : [...draft.skills, skill];
    updateDraft({ skills: nextSkills });
  };

  const addCustomSkill = () => {
    const clean = customSkillInput.trim();
    if (!clean) return;
    if (!draft.skills.includes(clean)) {
      updateDraft({ skills: [...draft.skills, clean] });
    }
    setCustomSkillInput('');
  };

  const togglePortfolioType = (type: string) => {
    if (type === 'Not yet') {
      updateDraft({ portfolioTypes: ['Not yet'], portfolioLinks: {} });
      return;
    }
    const base = draft.portfolioTypes.filter((t) => t !== 'Not yet');
    const next = base.includes(type) ? base.filter((t) => t !== type) : [...base, type];
    updateDraft({ portfolioTypes: next });
  };

  const handleFinish = async () => {
    await completeStudentOnboarding(user.uid, draft);
    onComplete();
  };

  const progressPct = showSummary ? 100 : Math.round((step / TOTAL_STEPS) * 100);
  const stepLabel = `${String(step).padStart(2, '0')}/${String(TOTAL_STEPS).padStart(2, '0')}`;

  // Determine whether current step requires an explicit Continue button.
  // Single-select auto-advancing MCQ steps hide Continue to avoid confusing users!
  const showContinueButton =
    step === 1 ||
    step === 2 ||
    (step === 3 && customCollegeMode) ||
    (step === 4 && draft.educationLevel === 'Other') ||
    (step === 5 && draft.specialisation === 'Other') ||
    step === 8 ||
    step === 10;

  const renderChoiceGrid = (
    options: string[],
    selected: string,
    onSelect: (val: string) => void,
    columns = 'sm:grid-cols-2 md:grid-cols-3'
  ) => (
    <div className={cn('grid grid-cols-1 gap-2.5', columns)}>
      {options.map((opt) => {
        const isActive = selected === opt;
        const isAdvancing = advancingChoice === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(opt)}
            className={cn(
              'relative overflow-hidden min-h-[52px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all duration-200 flex items-center justify-between gap-2 cursor-pointer active:scale-[0.98]',
              isActive
                ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold wp-btn-primary'
                : 'wp-glass-card text-card-foreground hover:border-border-strong'
            )}
          >
            <span>{opt}</span>
            {isActive && <Check className="w-4 h-4 shrink-0" />}
            {isAdvancing && (
              <span
                key={`${step}-${opt}`}
                className="wp-advance-bar absolute bottom-0 left-0 right-0 h-[3px] bg-current opacity-40"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );

  const sectionNames = [
    'Identity',
    'Contact',
    'Institution',
    'Education',
    'Specialisation',
    'Academic Year',
    'Graduation',
    'Skills',
    'Experience',
    'Portfolio',
    'Work Style',
    'Availability',
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] bg-elevated z-50">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Header */}
      <header className="px-5 h-14 border-b border-border wp-glass flex items-center justify-between gap-4">
        <WaypointLogo size="sm" />
        <div className="flex items-center gap-3">
          <ThemeMenuButton compact />
          {!showSummary && (
            <span className="font-mono tabular-nums text-xs text-muted-foreground">{stepLabel}</span>
          )}
          <button
            type="button"
            onClick={() => {
              saveStudentDraft(user.uid, draft, step);
              onExit();
            }}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap cursor-pointer"
          >
            Save & Exit
          </button>
        </div>
      </header>

      {/* Main centered interactive question stage */}
      <main className="flex-1 flex items-center justify-center px-5 py-6">
        <div
          key={showSummary ? 'summary' : step}
          className={cn(
            'w-full max-w-[680px]',
            direction === 'forward' ? 'wp-step-forward' : 'wp-step-back'
          )}
        >
          {showSummary ? (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Profile Summary</p>
              <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                You’re ready to find your direction.
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                Review your details below. You can edit any field later inside your profile settings.
              </p>

              <div className="mt-5 wp-glass-card text-card-foreground rounded-2xl divide-y divide-border overflow-hidden">
                {[
                  { label: 'Name', value: draft.fullName },
                  { label: 'Contact', value: `+91 ${draft.phone}` },
                  { label: 'College', value: draft.college },
                  {
                    label: 'Degree & Field',
                    value: `${
                      draft.educationLevel === 'Other'
                        ? draft.customEducationLevel
                        : draft.educationLevel
                    } · ${
                      draft.specialisation === 'Other'
                        ? draft.customSpecialisation
                        : draft.specialisation
                    }`,
                  },
                  {
                    label: 'Timeline',
                    value: `${draft.academicYear} · Class of ${draft.graduationYear}`,
                  },
                  { label: 'Skills', value: draft.skills.join(', ') },
                  { label: 'Experience', value: draft.experienceLevel },
                  {
                    label: 'Preference',
                    value: `${draft.workPreference} · ${draft.availability}`,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                  >
                    <span className="text-subtle-foreground text-xs">{row.label}</span>
                    <span className="text-card-foreground font-medium sm:text-right">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <Button variant="ghost" onClick={goBack}>
                  <ArrowLeft className="w-4 h-4" />
                  Edit Answers
                </Button>
                <Button size="lg" onClick={handleFinish}>
                  Build My WAYPOINT Profile
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs font-medium text-muted-foreground">{sectionNames[step - 1]}</p>

              {/* Q1 */}
              {step === 1 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    First, what should we call you?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    This name appears on your public profile and project proposals.
                  </p>
                  <div className="mt-8">
                    <Input
                      autoFocus
                      value={draft.fullName}
                      onChange={(e) => updateDraft({ fullName: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="Enter your full name"
                      className="text-lg py-4 px-5"
                    />
                  </div>
                </>
              )}

              {/* Q2 — India +91 strictly 10 numeric digits */}
              {step === 2 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What’s the best number to reach you?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    India only (+91). Enter your 10-digit mobile number — kept private for account
                    and verification updates.
                  </p>
                  <div className="mt-8 flex items-stretch gap-3">
                    <div className="px-4 rounded-md border border-border bg-surface text-foreground text-sm font-mono font-semibold flex items-center justify-center shrink-0">
                      +91
                    </div>
                    <Input
                      autoFocus
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      value={draft.phone}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                        updateDraft({ phone: digitsOnly });
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="9876543210"
                      className="text-lg py-3.5 px-5 flex-1 font-mono tracking-wider"
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-subtle-foreground font-mono tabular-nums">
                    {draft.phone.length} / 10 digits entered
                  </p>
                </>
              )}

              {/* Q3 */}
              {step === 3 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    Where are you currently studying?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {customCollegeMode
                      ? 'Type your full college or university name below.'
                      : 'Select 1 option from the list below, or add your college manually.'}
                  </p>
                  <div className="mt-8 space-y-3">
                    {!customCollegeMode ? (
                      <>
                        <div className="relative">
                          <Search className="w-4 h-4 text-subtle-foreground absolute left-4 top-1/2 -translate-y-1/2" />
                          <Input
                            autoFocus
                            value={collegeSearch}
                            onChange={(e) => {
                              setCollegeSearch(e.target.value);
                              updateDraft({ college: e.target.value });
                            }}
                            placeholder="Search college or university..."
                            className="pl-11 py-3.5 text-base"
                          />
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pt-1">
                          {filteredColleges.length > 0 ? (
                            filteredColleges.map((col) => {
                              const active = draft.college === col;
                              return (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => {
                                    setCollegeSearch(col);
                                    pickAndAutoAdvance({ college: col });
                                  }}
                                  className={cn(
                                    'px-4 py-3 rounded-md border text-left text-sm transition-colors cursor-pointer',
                                    active
                                      ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold'
                                      : 'bg-card text-card-foreground border-border hover:border-border-strong'
                                  )}
                                >
                                  {col}
                                </button>
                              );
                            })
                          ) : (
                            <button
                              type="button"
                              onClick={() => pickAndAutoAdvance({ college: collegeSearch.trim() })}
                              className="sm:col-span-2 px-4 py-3 rounded-md border border-border-strong bg-card text-card-foreground hover:bg-elevated text-left text-sm transition-colors cursor-pointer"
                            >
                              Use “{collegeSearch.trim()}”
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomCollegeMode(true);
                            updateDraft({ college: '' });
                          }}
                          className="mt-2 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
                        >
                          My college isn’t listed
                        </button>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <Input
                          autoFocus
                          value={draft.college}
                          onChange={(e) => updateDraft({ college: e.target.value })}
                          onKeyDown={(e) => e.key === 'Enter' && goNext()}
                          placeholder="Enter your full college or university name"
                          className="py-3.5 text-base"
                        />
                        <button
                          type="button"
                          onClick={() => setCustomCollegeMode(false)}
                          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 cursor-pointer"
                        >
                          Search listed colleges instead
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Q4 — Single select auto-advances unless Other */}
              {step === 4 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What are you currently studying?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option. Choosing a degree advances automatically.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(EDUCATION_LEVELS, draft.educationLevel, (val) =>
                      pickAndAutoAdvance(
                        { educationLevel: val, specialisation: '' },
                        val === 'Other'
                      )
                    )}
                    {draft.educationLevel === 'Other' && (
                      <div className="mt-4">
                        <Input
                          autoFocus
                          value={draft.customEducationLevel || ''}
                          onChange={(e) => updateDraft({ customEducationLevel: e.target.value })}
                          onKeyDown={(e) => e.key === 'Enter' && goNext()}
                          placeholder="Specify your program (e.g. M.Sc., MBA)"
                          className="py-3.5"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Q5 — Single select auto-advances unless Other */}
              {step === 5 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What’s your field of study?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option tailored to {draft.educationLevel || 'your program'}.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(
                      specialisations,
                      draft.specialisation,
                      (val) => pickAndAutoAdvance({ specialisation: val }, val === 'Other'),
                      'sm:grid-cols-2'
                    )}
                    {draft.specialisation === 'Other' && (
                      <div className="mt-4">
                        <Input
                          autoFocus
                          value={draft.customSpecialisation || ''}
                          onChange={(e) => updateDraft({ customSpecialisation: e.target.value })}
                          onKeyDown={(e) => e.key === 'Enter' && goNext()}
                          placeholder="Enter your specialisation"
                          className="py-3.5"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Q6 — Single select auto-advances (no Continue button) */}
              {step === 6 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    Which year are you currently in?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — automatically continues when clicked.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(
                      [
                        'First Year',
                        'Second Year',
                        'Third Year',
                        'Fourth Year',
                        'Final Year',
                        'Graduated',
                      ],
                      draft.academicYear,
                      (val) => pickAndAutoAdvance({ academicYear: val }),
                      'sm:grid-cols-2'
                    )}
                  </div>
                </>
              )}

              {/* Q7 — Single select auto-advances (no Continue button) */}
              {step === 7 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    When do you expect to graduate?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — automatically continues when clicked.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(
                      graduationYears,
                      draft.graduationYear,
                      (val) => pickAndAutoAdvance({ graduationYear: val }),
                      'grid-cols-2 sm:grid-cols-3'
                    )}
                  </div>
                </>
              )}

              {/* Q8 — Multi-select */}
              {step === 8 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What are you good at?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select one or more options ({draft.skills.length} selected).
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                    <Input
                      value={skillQuery}
                      onChange={(e) => setSkillQuery(e.target.value)}
                      placeholder="Filter listed skills..."
                      className="flex-1"
                    />
                    <div className="flex gap-2">
                      <Input
                        value={customSkillInput}
                        onChange={(e) => setCustomSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addCustomSkill();
                          }
                        }}
                        placeholder="Add custom skill"
                        className="w-44"
                      />
                      <Button variant="secondary" size="sm" onClick={addCustomSkill}>
                        <Plus className="w-4 h-4" />
                        Add
                      </Button>
                    </div>
                  </div>
                  <div className="mt-5 space-y-5 max-h-[300px] overflow-y-auto pr-1">
                    {SKILL_CATEGORIES.map((group) => {
                      const items = group.skills.filter((s) =>
                        s.toLowerCase().includes(skillQuery.trim().toLowerCase())
                      );
                      if (items.length === 0) return null;
                      return (
                        <div key={group.category}>
                          <p className="text-xs font-medium text-subtle-foreground mb-2">
                            {group.category}
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {items.map((skill) => {
                              const active = draft.skills.includes(skill);
                              return (
                                <button
                                  key={skill}
                                  type="button"
                                  onClick={() => toggleSkill(skill)}
                                  className={cn(
                                    'px-3.5 py-2.5 rounded-md border text-left text-xs font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer',
                                    active
                                      ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold'
                                      : 'bg-card text-card-foreground border-border hover:border-border-strong'
                                  )}
                                >
                                  <span className="truncate">{skill}</span>
                                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Q9 — Single select auto-advances (no Continue button) */}
              {step === 9 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    Have you worked on projects before?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — automatically continues when clicked.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(
                      [
                        'Yes, multiple projects',
                        'Yes, a few projects',
                        'Only academic projects',
                        'I’m just getting started',
                      ],
                      draft.experienceLevel,
                      (val) => pickAndAutoAdvance({ experienceLevel: val }),
                      'sm:grid-cols-2'
                    )}
                  </div>
                </>
              )}

              {/* Q10 — Multi-select optional */}
              {step === 10 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    Do you have any work you’d like businesses to see?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Optional. Select one or more platforms to add links, or skip for now.
                  </p>
                  <div className="mt-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {['GitHub', 'LinkedIn', 'Personal Website', 'Behance', 'Other', 'Not yet'].map(
                      (item) => {
                        const active = draft.portfolioTypes.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => togglePortfolioType(item)}
                            className={cn(
                              'px-4 py-3 rounded-md border text-left text-sm font-medium transition-colors flex items-center justify-between cursor-pointer',
                              active
                                ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold'
                                : 'bg-card text-card-foreground border-border hover:border-border-strong'
                            )}
                          >
                            <span>{item}</span>
                            {active && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {draft.portfolioTypes.filter((t) => t !== 'Not yet').length > 0 && (
                    <div className="mt-6 space-y-3">
                      {draft.portfolioTypes
                        .filter((t) => t !== 'Not yet')
                        .map((type) => {
                          const key =
                            type === 'Personal Website'
                              ? 'website'
                              : (type.toLowerCase() as keyof typeof draft.portfolioLinks);
                          return (
                            <div key={type}>
                              <Input
                                value={draft.portfolioLinks[key] || ''}
                                onChange={(e) =>
                                  updateDraft({
                                    portfolioLinks: {
                                      ...draft.portfolioLinks,
                                      [key]: e.target.value,
                                    },
                                  })
                                }
                                placeholder={`${type} URL (https://...)`}
                              />
                            </div>
                          );
                        })}
                    </div>
                  )}
                </>
              )}

              {/* Q11 — Single select auto-advances (no Continue button) */}
              {step === 11 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    How would you prefer to work?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — automatically continues when clicked.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(
                      ['Fully Remote', 'On-site', 'Hybrid', 'No Preference'],
                      draft.workPreference,
                      (val) => pickAndAutoAdvance({ workPreference: val }),
                      'sm:grid-cols-2'
                    )}
                  </div>
                </>
              )}

              {/* Q12 — Single select auto-advances to summary (no Continue button) */}
              {step === 12 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    How much time can you dedicate to projects?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — opens your profile summary automatically.
                  </p>
                  <div className="mt-8">
                    {renderChoiceGrid(
                      [
                        'Under 5 hours/week',
                        '5–10 hours/week',
                        '10–20 hours/week',
                        '20–30 hours/week',
                        '30+ hours/week',
                      ],
                      draft.availability,
                      (val) => pickAndAutoAdvance({ availability: val }),
                      'sm:grid-cols-2'
                    )}
                  </div>
                </>
              )}

              {error && (
                <p className="mt-5 text-xs text-destructive border border-destructive-border bg-destructive-bg rounded-md px-3.5 py-2.5">
                  {error}
                </p>
              )}

              {/* Bottom Controls — Hide Continue on auto-advancing single-select steps */}
              <div className="mt-7 pt-4 border-t border-border flex items-center justify-between gap-4">
                <Button variant="ghost" onClick={goBack} disabled={step === 1}>
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </Button>

                {advancingChoice && (
                  <span className="text-xs text-muted-foreground">
                    Moving to next question — tap another option to change
                  </span>
                )}

                {showContinueButton && (
                  <div className="flex items-center gap-2.5">
                    {step === 10 && (
                      <Button variant="outline" onClick={() => goNext()}>
                        Skip
                      </Button>
                    )}
                    <Button onClick={() => goNext()}>
                      Continue
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
              <p className="mt-3 text-[11px] text-subtle-foreground text-center">
                Answers save automatically so you can resume anytime.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
