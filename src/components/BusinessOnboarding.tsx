import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import type { BusinessOnboardingDraft, UserAccount } from '../types/waypoint';
import { WaypointLogo } from './ui/WaypointLogo';
import { Button, Input } from './ui/Primitives';
import { ThemeMenuButton } from './ui/ThemeSwitcher';
import { cn } from '../lib/utils';

interface BusinessOnboardingProps {
  user: UserAccount;
  onComplete: () => void;
  onExit: () => void;
}

const TOTAL_STEPS = 7;

const INDUSTRIES = [
  'Software & SaaS',
  'Fintech',
  'E-commerce',
  'Healthcare',
  'Design & Media Agency',
  'Education',
  'Logistics & Operations',
  'Other',
];

const TALENT_TYPES = [
  'Web Development',
  'App Development',
  'UI/UX Design',
  'Graphic Design',
  'Video Editing',
  'Data Analysis',
  'Marketing',
  'Content Writing',
  'Research',
  'Backend Development',
];

const ORG_SIZES = ['1–10 people', '11–50 people', '51–200 people', '200+ people'];

export function BusinessOnboarding({ user, onComplete, onExit }: BusinessOnboardingProps) {
  const { getBusinessDraft, saveBusinessDraft, completeBusinessOnboarding } = useWaypoint();
  const saved = getBusinessDraft(user.uid);
  const initialStep = Math.min(Math.max(user.onboardingStep > 0 ? user.onboardingStep : 1, 1), TOTAL_STEPS);

  const [step, setStep] = useState(initialStep);
  const [showSummary, setShowSummary] = useState(false);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [error, setError] = useState('');
  const [advancingChoice, setAdvancingChoice] = useState<string | null>(null);
  const advanceTimer = useRef<number | null>(null);

  const [draft, setDraft] = useState<BusinessOnboardingDraft>({
    businessName: saved.businessName || '',
    industry: saved.industry || '',
    customIndustry: saved.customIndustry || '',
    website: saved.website || '',
    location: saved.location || '',
    contactPerson: saved.contactPerson || user.displayName || '',
    talentTypes: saved.talentTypes || [],
    orgSize: saved.orgSize || '',
  });

  const clearTimer = () => {
    if (advanceTimer.current) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setAdvancingChoice(null);
  };

  const updateDraft = (patch: Partial<BusinessOnboardingDraft>) => {
    const merged = { ...draft, ...patch };
    setDraft(merged);
    saveBusinessDraft(user.uid, merged, step);
    setError('');
  };

  const pickAuto = (patch: Partial<BusinessOnboardingDraft>, skipAuto = false, choiceKey?: string) => {
    clearTimer();
    const merged = { ...draft, ...patch };
    setDraft(merged);
    saveBusinessDraft(user.uid, merged, step < TOTAL_STEPS ? step + 1 : TOTAL_STEPS);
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
        if (step < TOTAL_STEPS) setStep(step + 1);
        else setShowSummary(true);
      }, 1050);
    }
  };

  const goNext = () => {
    clearTimer();
    if (step === 1 && !draft.businessName.trim()) {
      setError('Enter your business name.');
      return;
    }
    if (step === 2) {
      if (!draft.industry) {
        setError('Select your industry.');
        return;
      }
      if (draft.industry === 'Other' && !draft.customIndustry?.trim()) {
        setError('Enter your industry.');
        return;
      }
    }
    if (step === 4 && !draft.location.trim()) {
      setError('Enter your primary location.');
      return;
    }
    if (step === 5 && !draft.contactPerson.trim()) {
      setError('Enter the main contact person.');
      return;
    }
    if (step === 6 && draft.talentTypes.length === 0) {
      setError('Choose at least one talent area.');
      return;
    }

    setDirection('forward');
    if (step < TOTAL_STEPS) {
      const next = step + 1;
      saveBusinessDraft(user.uid, draft, next);
      setStep(next);
    } else {
      setShowSummary(true);
    }
  };

  const toggleTalent = (t: string) => {
    const exists = draft.talentTypes.includes(t);
    updateDraft({
      talentTypes: exists ? draft.talentTypes.filter((x) => x !== t) : [...draft.talentTypes, t],
    });
  };

  const handleFinish = async () => {
    await completeBusinessOnboarding(user.uid, draft);
    onComplete();
  };

  const progressPct = showSummary ? 100 : Math.round((step / TOTAL_STEPS) * 100);
  const showContinueButton =
    step === 1 ||
    (step === 2 && draft.industry === 'Other') ||
    step === 3 ||
    step === 4 ||
    step === 5 ||
    step === 6;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="fixed top-0 left-0 right-0 h-[3px] bg-elevated z-50">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <header className="px-5 h-14 border-b border-border wp-glass flex items-center justify-between gap-4">
        <WaypointLogo size="sm" />
        <div className="flex items-center gap-3">
          <ThemeMenuButton compact />
          {!showSummary && (
            <span className="font-mono tabular-nums text-xs text-muted-foreground">
              {String(step).padStart(2, '0')}/{String(TOTAL_STEPS).padStart(2, '0')}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              saveBusinessDraft(user.uid, draft, step);
              onExit();
            }}
            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Save & Exit
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-6">
        <div
          key={showSummary ? 'summary' : step}
          className={cn(
            'w-full max-w-[660px]',
            direction === 'forward' ? 'wp-step-forward' : 'wp-step-back'
          )}
        >
          {showSummary ? (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Business Summary</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                Ready to hire student builders.
              </h1>
              <div className="mt-5 wp-glass-card text-card-foreground rounded-2xl divide-y divide-border overflow-hidden">
                {[
                  { label: 'Business', value: draft.businessName },
                  {
                    label: 'Industry',
                    value:
                      draft.industry === 'Other' ? draft.customIndustry || 'Other' : draft.industry,
                  },
                  { label: 'Website', value: draft.website || 'Not provided' },
                  { label: 'Location', value: draft.location },
                  { label: 'Primary Contact', value: draft.contactPerson },
                  { label: 'Talent Needed', value: draft.talentTypes.join(', ') },
                  { label: 'Team Size', value: draft.orgSize },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                  >
                    <span className="text-subtle-foreground text-xs">{r.label}</span>
                    <span className="text-card-foreground font-medium sm:text-right">{r.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex items-center justify-between gap-4">
                <Button variant="ghost" onClick={() => setShowSummary(false)}>
                  <ArrowLeft className="w-4 h-4" />
                  Edit Answers
                </Button>
                <Button size="lg" onClick={handleFinish}>
                  Launch Business Workspace
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Business Setup</p>

              {step === 1 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What’s your business name?
                  </h1>
                  <div className="mt-8">
                    <Input
                      autoFocus
                      value={draft.businessName}
                      onChange={(e) => updateDraft({ businessName: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="e.g. Northline Labs"
                      className="text-lg py-4 px-5"
                    />
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What industry are you in?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — automatically continues when clicked.
                  </p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-2.5">
                    {INDUSTRIES.map((ind) => {
                      const active = draft.industry === ind;
                      const isAdvancing = advancingChoice === ind;
                      return (
                        <button
                          key={ind}
                          type="button"
                          onClick={() => pickAuto({ industry: ind }, ind === 'Other', ind)}
                          className={cn(
                            'relative overflow-hidden min-h-[52px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between cursor-pointer active:scale-[0.98]',
                            active
                              ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold wp-btn-primary'
                              : 'wp-glass-card text-card-foreground hover:border-border-strong'
                          )}
                        >
                          <span>{ind}</span>
                          {active && <Check className="w-4 h-4 shrink-0" />}
                          {isAdvancing && (
                            <span
                              key={`ind-${ind}`}
                              className="wp-advance-bar absolute bottom-0 left-0 right-0 h-[3px] bg-current opacity-40"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {draft.industry === 'Other' && (
                    <Input
                      autoFocus
                      className="mt-4 py-3.5"
                      value={draft.customIndustry || ''}
                      onChange={(e) => updateDraft({ customIndustry: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="Enter your industry"
                    />
                  )}
                </>
              )}

              {step === 3 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What’s your business website?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Optional, but helps verify your company faster.
                  </p>
                  <div className="mt-8">
                    <Input
                      autoFocus
                      value={draft.website}
                      onChange={(e) => updateDraft({ website: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="https://yourcompany.com"
                      className="text-lg py-4 px-5"
                    />
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    Where is your business located?
                  </h1>
                  <div className="mt-8">
                    <Input
                      autoFocus
                      value={draft.location}
                      onChange={(e) => updateDraft({ location: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="City, Country (e.g. Bengaluru, India)"
                      className="text-lg py-4 px-5"
                    />
                  </div>
                </>
              )}

              {step === 5 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    Who is the main contact person?
                  </h1>
                  <div className="mt-8">
                    <Input
                      autoFocus
                      value={draft.contactPerson}
                      onChange={(e) => updateDraft({ contactPerson: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && goNext()}
                      placeholder="Full name"
                      className="text-lg py-4 px-5"
                    />
                  </div>
                </>
              )}

              {step === 6 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What type of talent are you looking for?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select one or more options ({draft.talentTypes.length} selected).
                  </p>
                  <div className="mt-8 grid grid-cols-2 gap-3">
                    {TALENT_TYPES.map((t) => {
                      const active = draft.talentTypes.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleTalent(t)}
                          className={cn(
                            'px-4 py-3.5 rounded-md border text-left text-sm font-medium transition-colors flex items-center justify-between cursor-pointer',
                            active
                              ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold'
                              : 'bg-card text-card-foreground border-border hover:border-border-strong'
                          )}
                        >
                          <span>{t}</span>
                          {active && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {step === 7 && (
                <>
                  <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
                    What size is your organisation?
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select 1 option — opens your business summary automatically.
                  </p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-2.5">
                    {ORG_SIZES.map((sz) => {
                      const active = draft.orgSize === sz;
                      const isAdvancing = advancingChoice === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => pickAuto({ orgSize: sz }, false, sz)}
                          className={cn(
                            'relative overflow-hidden min-h-[54px] px-4 py-3 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between cursor-pointer active:scale-[0.98]',
                            active
                              ? 'bg-selected-bg text-selected-fg border-selected-border font-semibold wp-btn-primary'
                              : 'wp-glass-card text-card-foreground hover:border-border-strong'
                          )}
                        >
                          <span>{sz}</span>
                          {active && <Check className="w-4 h-4 shrink-0" />}
                          {isAdvancing && (
                            <span
                              key={`sz-${sz}`}
                              className="wp-advance-bar absolute bottom-0 left-0 right-0 h-[3px] bg-current opacity-40"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {error && (
                <p className="mt-4 text-xs text-destructive border border-destructive-border bg-destructive-bg rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="mt-7 pt-4 border-t border-border flex items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  onClick={() => {
                    clearTimer();
                    setDirection('back');
                    setStep((s) => Math.max(1, s - 1));
                  }}
                  disabled={step === 1}
                >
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
                    {step === 3 && (
                      <Button variant="outline" onClick={goNext}>
                        Skip
                      </Button>
                    )}
                    <Button onClick={goNext}>
                      Continue
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
