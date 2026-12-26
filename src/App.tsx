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
import { DataProvider, useWaypoint } from './services/dataStore';
import { ThemeProvider, useTheme } from './services/themeStore';
import type { AppRoute, UserAccount } from './types/waypoint';

function routeForAccount(account: UserAccount): AppRoute {
  if (account.role === 'admin') return 'admin-dashboard';
  if (account.role === 'student') {
    return account.onboardingStatus === 'completed' ? 'student-dashboard' : 'onboarding-student';
  }
  return account.onboardingStatus === 'completed' ? 'business-dashboard' : 'onboarding-business';
}

function WaypointRouter() {
  const { currentUser, authReady, loginDemoAccount, logout } = useWaypoint();
  const [route, setRoute] = useState<AppRoute>('landing');

  useEffect(() => {
    if (!authReady) return;
    if (currentUser && route === 'landing' && currentUser.onboardingStatus === 'in_progress') {
      setRoute(routeForAccount(currentUser));
    }
  }, [authReady, currentUser, route]);

  const handleAuthenticated = (account: UserAccount) => {
    setRoute(routeForAccount(account));
  };

  const handleQuickDemo = (role: 'student' | 'business' | 'admin') => {
    const account = loginDemoAccount(role);
    setRoute(routeForAccount(account));
  };

  const handleLogout = async () => {
    await logout();
    setRoute('landing');
  };

  if (route === 'onboarding-student') {
    if (!currentUser || currentUser.role !== 'student') {
      return <AuthPages route="register-student" onNavigate={setRoute} onAuthenticated={handleAuthenticated} />;
    }
    return (
      <StudentOnboarding
        user={currentUser}
        onComplete={() => setRoute('student-dashboard')}
        onExit={() => setRoute('landing')}
      />
    );
  }

  if (route === 'onboarding-business') {
    if (!currentUser || currentUser.role !== 'business') {
      return <AuthPages route="register-business" onNavigate={setRoute} onAuthenticated={handleAuthenticated} />;
    }
    return (
      <BusinessOnboarding
        user={currentUser}
        onComplete={() => setRoute('business-dashboard')}
        onExit={() => setRoute('landing')}
      />
    );
  }

  if (route === 'student-dashboard') {
    if (!currentUser || currentUser.role !== 'student') {
      return <AuthPages route="login" onNavigate={setRoute} onAuthenticated={handleAuthenticated} />;
    }
    if (currentUser.onboardingStatus !== 'completed') {
      return (
        <StudentOnboarding
          user={currentUser}
          onComplete={() => setRoute('student-dashboard')}
          onExit={() => setRoute('landing')}
        />
      );
    }
    return <StudentDashboard user={currentUser} onLogout={handleLogout} />;
  }

  if (route === 'business-dashboard') {
    if (!currentUser || currentUser.role !== 'business') {
      return <AuthPages route="login" onNavigate={setRoute} onAuthenticated={handleAuthenticated} />;
    }
    if (currentUser.onboardingStatus !== 'completed') {
      return (
        <BusinessOnboarding
          user={currentUser}
          onComplete={() => setRoute('business-dashboard')}
          onExit={() => setRoute('landing')}
        />
      );
    }
    return <BusinessDashboard user={currentUser} onLogout={handleLogout} />;
  }

  if (route === 'admin-dashboard') {
    if (!currentUser || currentUser.role !== 'admin') {
      return <AuthPages route="login" onNavigate={setRoute} onAuthenticated={handleAuthenticated} />;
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
    return <AuthPages route={route} onNavigate={setRoute} onAuthenticated={handleAuthenticated} />;
  }

  return <LandingPage onNavigate={setRoute} onQuickDemo={handleQuickDemo} />;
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
