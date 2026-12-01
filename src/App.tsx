import { useCallback, useState } from 'react';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { AuthProvider, useAuth } from './hooks/useAuth.tsx';
import { ThemeProvider } from './hooks/useTheme.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { ClassifierPage } from './pages/ClassifierPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { GuidelinesPage } from './pages/GuidelinesPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';

function EcoSortShell() {
  const { user } = useAuth();
  const [view, setView] = useState<AppView>('landing');

  const handleNavigate = useCallback(
    (nextView: AppView, anchor?: string) => {
      const protectedViews: AppView[] = [
        'dashboard',
        'classifier',
        'history',
        'analytics',
        'guidelines',
        'admin',
      ];
      if (!user && protectedViews.includes(nextView)) {
        setView('auth');
        return;
      }
      if (nextView === 'admin' && user?.role !== 'admin') {
        setView('dashboard');
        return;
      }
      setView(nextView);

      if (anchor) {
        requestAnimationFrame(() => {
          const el = document.getElementById(anchor);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [user]
  );

  const effectiveView: AppView = !user
    ? view === 'auth'
      ? 'auth'
      : 'landing'
    : view === 'landing' || view === 'auth'
    ? 'dashboard'
    : view === 'admin' && user.role !== 'admin'
    ? 'dashboard'
    : view;

  return (
    <div className="min-h-screen bg-white text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-50">
      <Navbar activeView={effectiveView} onNavigate={handleNavigate} />
      <main>
        {effectiveView === 'landing' && <LandingPage onNavigate={handleNavigate} />}
        {effectiveView === 'auth' && <AuthPage onNavigate={handleNavigate} />}
        {effectiveView === 'dashboard' && <DashboardPage onNavigate={handleNavigate} />}
        {effectiveView === 'classifier' && <ClassifierPage />}
        {effectiveView === 'history' && <HistoryPage />}
        {effectiveView === 'analytics' && <AnalyticsPage />}
        {effectiveView === 'guidelines' && <GuidelinesPage />}
        {effectiveView === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <EcoSortShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
