import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { useWaypoint } from '../services/dataStore';
import type { AppRoute, UserAccount } from '../types/waypoint';
import { WaypointLogo } from './ui/WaypointLogo';
import { Button, Input, Label } from './ui/Primitives';
import { ThemeMenuButton } from './ui/ThemeSwitcher';

interface AuthPagesProps {
  route:
    | 'login'
    | 'register-student'
    | 'register-business'
    | 'forgot-password'
    | 'reset-password'
    | 'verify-email';
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: (account: UserAccount) => void;
}

export function AuthPages({ route, onNavigate, onAuthenticated }: AuthPagesProps) {
  const {
    currentUser,
    signInWithGoogle,
    registerWithEmailPassword,
    signInWithEmailPassword,
    sendPasswordReset,
    resendEmailVerification,
    refreshAuthUser,
  } = useWaypoint();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentReset, setSentReset] = useState(false);

  const handleGoogle = async (role: 'student' | 'business') => {
    setSubmitting(true);
    setError('');
    const acc = await signInWithGoogle(role);
    setSubmitting(false);
    if (acc) onAuthenticated(acc);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (route === 'login') {
        if (!email.trim() || !password.trim()) {
          setError('Enter your email and password.');
          return;
        }
        const acc = await signInWithEmailPassword(email, password);
        if (acc) onAuthenticated(acc);
        return;
      }

      if (route === 'register-student' || route === 'register-business') {
        const role = route === 'register-student' ? 'student' : 'business';
        if (!name.trim() || !email.trim() || password.length < 6) {
          setError('Provide your name, a valid email, and a password of at least 6 characters.');
          return;
        }
        const acc = await registerWithEmailPassword({ role, email, password, name });
        if (acc) onAuthenticated(acc);
        return;
      }

      if (route === 'forgot-password' || route === 'reset-password') {
        if (!email.trim()) {
          setError('Enter the email address associated with your account.');
          return;
        }
        const ok = await sendPasswordReset(email);
        if (ok) setSentReset(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="border-b border-border wp-glass px-5 h-14 flex items-center justify-between gap-4">
        <button type="button" onClick={() => onNavigate('landing')} className="cursor-pointer">
          <WaypointLogo size="sm" />
        </button>
        <div className="flex items-center gap-3">
          <ThemeMenuButton compact />
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to home</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-5">
        <div className="wp-fade-up wp-glass-card w-full max-w-[430px] rounded-3xl p-6 sm:p-7">
          {(route === 'register-student' || route === 'register-business') && (
            <div className="grid grid-cols-2 gap-1 p-1 mb-5 bg-background/60 border border-border rounded-full">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  onNavigate('register-student');
                }}
                className={`py-2 text-xs font-medium rounded-full transition-all cursor-pointer ${
                  route === 'register-student'
                    ? 'bg-selected-bg text-selected-fg wp-btn-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Student Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  onNavigate('register-business');
                }}
                className={`py-2 text-xs font-medium rounded-full transition-all cursor-pointer ${
                  route === 'register-business'
                    ? 'bg-selected-bg text-selected-fg wp-btn-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Business Account
              </button>
            </div>
          )}

          {route === 'verify-email' ? (
            <div className="text-center py-4 space-y-4">
              <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
              <div>
                <h1 className="text-xl font-semibold text-foreground">Verify your email</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {currentUser?.email
                    ? `We sent a Firebase verification link to ${currentUser.email}. Click the link inside your inbox, then refresh below.`
                    : 'Check your inbox for the verification link to confirm your email address.'}
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                {currentUser && (
                  <>
                    <Button
                      onClick={async () => {
                        await refreshAuthUser();
                        if (currentUser) onAuthenticated(currentUser);
                      }}
                    >
                      <RefreshCw className="w-4 h-4" />
                      I’ve Verified — Continue
                    </Button>
                    <Button variant="outline" onClick={() => resendEmailVerification()}>
                      <Mail className="w-4 h-4" />
                      Resend Verification Email
                    </Button>
                  </>
                )}
                <Button variant="ghost" onClick={() => onNavigate('login')}>
                  Return to Login
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {route === 'login' && 'Sign in to WAYPOINT'}
                {route === 'register-student' && 'Create your student account'}
                {route === 'register-business' && 'Create your business account'}
                {(route === 'forgot-password' || route === 'reset-password') &&
                  'Reset your password'}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {route === 'login' && 'Access your real-time projects, messages, and milestone workspaces.'}
                {route === 'register-student' &&
                  'Start our guided 12-question setup to build your verified talent profile.'}
                {route === 'register-business' &&
                  'Start our guided 7-question setup to post paid projects and hire students.'}
                {(route === 'forgot-password' || route === 'reset-password') &&
                  'Enter your registered email and Firebase Authentication will send a real password reset link.'}
              </p>

              {(route === 'login' || route === 'register-student' || route === 'register-business') && (
                <>
                  <div className="mt-6">
                    <Button
                      variant="secondary"
                      className="w-full"
                      disabled={submitting}
                      onClick={() =>
                        handleGoogle(route === 'register-business' ? 'business' : 'student')
                      }
                    >
                      Continue with Google
                    </Button>
                  </div>

                  <div className="my-5 flex items-center gap-3 text-xs text-subtle-foreground">
                    <div className="h-px flex-1 bg-border" />
                    <span>or continue with email</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}

              {(route === 'forgot-password' || route === 'reset-password') && sentReset ? (
                <div className="mt-6 p-4 border border-border bg-card text-card-foreground rounded-2xl text-sm space-y-3">
                  <p>
                    Firebase password reset email sent to{' '}
                    <span className="font-semibold">{email}</span>. Check your inbox and spam folder.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => onNavigate('login')}>
                    Back to Login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  {(route === 'register-student' || route === 'register-business') && (
                    <div>
                      <Label htmlFor="wp-name">
                        {route === 'register-student' ? 'Full name' : 'Your name'}
                      </Label>
                      <Input
                        id="wp-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={route === 'register-student' ? 'Enter your full name' : 'Enter contact name'}
                        required
                      />
                    </div>
                  )}

                  <div>
                    <Label htmlFor="wp-email">Email address</Label>
                    <Input
                      id="wp-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      required
                    />
                  </div>

                  {route !== 'forgot-password' && route !== 'reset-password' && (
                    <div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="wp-password">Password</Label>
                        {route === 'login' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSentReset(false);
                              onNavigate('forgot-password');
                            }}
                            className="text-xs text-muted-foreground hover:text-foreground mb-1.5 cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <Input
                        id="wp-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        required
                      />
                    </div>
                  )}

                  {error && (
                    <p className="text-xs text-destructive border border-destructive-border bg-destructive-bg rounded-xl px-3 py-2">
                      {error}
                    </p>
                  )}

                  <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                    {submitting
                      ? 'Please wait...'
                      : route === 'login'
                      ? 'Sign In'
                      : route === 'register-student'
                      ? 'Create Student Account'
                      : route === 'register-business'
                      ? 'Create Business Account'
                      : 'Send Reset Email'}
                  </Button>
                </form>
              )}

              <div className="mt-6 text-center text-xs text-muted-foreground">
                {route === 'login' ? (
                  <>
                    New to WAYPOINT?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('register-student')}
                      className="text-foreground underline underline-offset-4 cursor-pointer"
                    >
                      Register as Student
                    </button>{' '}
                    or{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('register-business')}
                      className="text-foreground underline underline-offset-4 cursor-pointer"
                    >
                      Business
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="text-foreground underline underline-offset-4 cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
