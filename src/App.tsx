import React, { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthPages } from './components/AuthPages';
import { StudentOnboarding } from './components/StudentOnboarding';
import { BusinessOnboarding } from './components/BusinessOnboarding';
import { StudentDashboard } from './components/StudentDashboard';
import { BusinessDashboard } from './components/BusinessDashboard';
import { AdminDashboard } from './components/AdminDashboard';
<<<<<<< HEAD
import { CertificateVerificationPage } from './components/CertificateVerificationPage';
=======
>>>>>>> origin/main
import { DataProvider, useWaypoint } from './services/dataStore';
import { ThemeProvider, useTheme } from './services/themeStore';
import { WaypointLogo } from './components/ui/WaypointLogo';
import type { AppRoute, UserAccount } from './types/waypoint';

function routeForAccount(account: UserAccount): AppRoute {
  if (account.role === 'admin') return 'admin-dashboard';
  if (account.role === 'student') {
    return account.onboardingStatus === 'completed' ? 'student-dashboard' : 'onboarding-student';
  }
  return account.onboardingStatus === 'completed' ? 'business-dashboard' : 'onboarding-business';
}

const PUBLIC_ROUTES: AppRoute[] = [
  'landing',
  'login',
  'register-student',
  'register-business',
  'forgot-password',
  'reset-password',
  'verify-email',
<<<<<<< HEAD
  'verify-certificate',
=======
>>>>>>> origin/main
];

const ALL_ROUTES: AppRoute[] = [
  ...PUBLIC_ROUTES,
  'onboarding-student',
  'onboarding-business',
  'student-dashboard',
  'business-dashboard',
  'admin-dashboard',
];

function readHashRoute(): AppRoute | null {
  const clean = window.location.hash.replace(/^#\/?/, '').split('?')[0] as AppRoute;
  return ALL_ROUTES.includes(clean) ? clean : null;
}

function WaypointRouter() {
  const { currentUser, authReady, logout } = useWaypoint();
  const [route, setRouteState] = useState<AppRoute>(() => readHashRoute() || 'landing');

  const navigate = (next: AppRoute) => {
    setRouteState(next);
    const targetHash = next === 'landing' ? '' : `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash || window.location.pathname + window.location.search);
    }
  };

  useEffect(() => {
    const onHash = () => {
      const parsed = readHashRoute();
      if (parsed) setRouteState(parsed);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Restore exact authenticated dashboard / onboarding route after refresh
  useEffect(() => {
    if (!authReady) return;
    if (currentUser) {
      const expected = routeForAccount(currentUser);
      const isPublicOrAuth = PUBLIC_ROUTES.includes(route);
      if (
        isPublicOrAuth &&
        route !== 'verify-email' &&
<<<<<<< HEAD
        route !== 'verify-certificate' &&
=======
>>>>>>> origin/main
        (window.location.hash === '' ||
          route === 'login' ||
          route === 'register-student' ||
          route === 'register-business' ||
          route === 'landing')
      ) {
        navigate(expected);
      } else if (route !== expected && !PUBLIC_ROUTES.includes(route)) {
        // Prevent role mismatch redirects on refresh
        navigate(expected);
      }
    }
  }, [authReady, currentUser?.uid, currentUser?.role, currentUser?.onboardingStatus]);

  const handleAuthenticated = (account: UserAccount) => {
    navigate(routeForAccount(account));
  };

  const handleLogout = async () => {
    await logout();
    navigate('landing');
  };

  // Wait for Firebase Auth initialization before rendering protected routes
  if (!authReady) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4">
        <WaypointLogo size="md" />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          Restoring session...
        </div>
      </div>
    );
  }

  if (route === 'onboarding-student') {
    if (!currentUser || currentUser.role !== 'student') {
      return <AuthPages route="register-student" onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
    }
    return (
      <StudentOnboarding
        user={currentUser}
        onComplete={() => navigate('student-dashboard')}
        onExit={() => navigate('landing')}
      />
    );
  }

  if (route === 'onboarding-business') {
    if (!currentUser || currentUser.role !== 'business') {
      return <AuthPages route="register-business" onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
    }
    return (
      <BusinessOnboarding
        user={currentUser}
        onComplete={() => navigate('business-dashboard')}
        onExit={() => navigate('landing')}
      />
    );
  }

  if (route === 'student-dashboard') {
    if (!currentUser || currentUser.role !== 'student') {
      return <AuthPages route="login" onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
    }
    if (currentUser.onboardingStatus !== 'completed') {
      return (
        <StudentOnboarding
          user={currentUser}
          onComplete={() => navigate('student-dashboard')}
          onExit={() => navigate('landing')}
        />
      );
    }
    return <StudentDashboard user={currentUser} onLogout={handleLogout} />;
  }

  if (route === 'business-dashboard') {
    if (!currentUser || currentUser.role !== 'business') {
      return <AuthPages route="login" onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
    }
    if (currentUser.onboardingStatus !== 'completed') {
      return (
        <BusinessOnboarding
          user={currentUser}
          onComplete={() => navigate('business-dashboard')}
          onExit={() => navigate('landing')}
        />
      );
    }
    return <BusinessDashboard user={currentUser} onLogout={handleLogout} />;
  }

  if (route === 'admin-dashboard') {
    if (!currentUser || currentUser.role !== 'admin') {
      return <AuthPages route="login" onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
    }
    return <AdminDashboard user={currentUser} onLogout={handleLogout} />;
  }

  if (
    route === 'login' ||
    route === 'register-student' ||
    route === 'register-business' ||
    route === 'forgot-password' ||
    route === 'reset-password' ||
    route === 'verify-email'
  ) {
    return <AuthPages route={route} onNavigate={navigate} onAuthenticated={handleAuthenticated} />;
  }

<<<<<<< HEAD
  if (route === 'verify-certificate') {
    return (
      <CertificateVerificationPage
        onBack={() => navigate(currentUser ? routeForAccount(currentUser) : 'landing')}
      />
    );
  }

=======
>>>>>>> origin/main
  return <LandingPage onNavigate={navigate} />;
}

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme === 'dark' ? 'dark' : 'light'}
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          color: 'var(--foreground)',
          fontSize: '13px',
        },
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <DataProvider>
          <WaypointRouter />
          <ThemedToaster />
        </DataProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
