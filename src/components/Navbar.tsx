import { Moon, Sun } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.tsx';
import { useTheme } from '../hooks/useTheme.tsx';

export type AppView =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'classifier'
  | 'history'
  | 'analytics'
  | 'guidelines'
  | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchor?: string) => void;
}

export function Navbar({ activeView, onNavigate }: NavbarProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = () => {
    logout();
    onNavigate('landing');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Clean single-element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate(user ? 'dashboard' : 'landing')}
          className="flex items-center gap-2.5 text-left font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cherry-600 rounded"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-cherry-600 text-white">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
              <path
                d="M7 19L3.5 13L7 7M17 7L20.5 13L17 19M9.5 4.5H14.5M9.5 19.5H14.5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span>EcoSort AI</span>
        </button>

        {/* Zone 2: Single-line text navigation links */}
        {!user ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300"
          >
            <button
              type="button"
              onClick={() => onNavigate('landing', 'how-it-works')}
              className="hover:text-cherry-600 dark:hover:text-cherry-400 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate('landing', 'categories')}
              className="hover:text-cherry-600 dark:hover:text-cherry-400 transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => onNavigate('landing', 'sdg-impact')}
              className="hover:text-cherry-600 dark:hover:text-cherry-400 transition-colors whitespace-nowrap shrink-0"
            >
              SDG Alignment
            </button>
            <a
              href="/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hover:text-cherry-600 dark:hover:text-cherry-400 transition-colors whitespace-nowrap shrink-0"
            >
              API Docs
            </a>
          </nav>
        ) : (
          <nav
            aria-label="Workspace navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-300"
          >
            {(
              [
                ['dashboard', 'Dashboard'],
                ['classifier', 'Classifier'],
                ['history', 'History'],
                ['analytics', 'Analytics'],
                ['guidelines', 'Guidelines'],
              ] as const
            ).map(([viewKey, label]) => {
              const isActive = activeView === viewKey;
              return (
                <button
                  key={viewKey}
                  type="button"
                  onClick={() => onNavigate(viewKey)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'border-cherry-600 text-cherry-600 dark:border-cherry-400 dark:text-cherry-400 font-semibold'
                      : 'border-transparent hover:text-zinc-900 dark:hover:text-zinc-50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeView === 'admin'
                    ? 'border-cherry-600 text-cherry-600 dark:border-cherry-400 dark:text-cherry-400 font-semibold'
                    : 'border-transparent hover:text-zinc-900 dark:hover:text-zinc-50'
                }`}
              >
                Admin
              </button>
            )}
          </nav>
        )}

        {/* Zone 3: Theme toggle + primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to cherry dark mode'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-cherry-300 hover:bg-cherry-50 hover:text-cherry-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-cherry-700 dark:hover:bg-cherry-950/60 dark:hover:text-cherry-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cherry-600"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-cherry-400" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-cherry-600" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          {!user ? (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="rounded-lg bg-cherry-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cherry-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
            >
              Sign In
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-cherry-200 hover:bg-cherry-50 hover:text-cherry-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-cherry-800 dark:hover:bg-cherry-950/60 dark:hover:text-cherry-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cherry-600"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Mobile workspace bar (only when authenticated on small screens) */}
      {user && (
        <div className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-zinc-100 bg-white px-4 py-2 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          {(
            [
              ['dashboard', 'Dashboard'],
              ['classifier', 'Classifier'],
              ['history', 'History'],
              ['analytics', 'Analytics'],
              ['guidelines', 'Guidelines'],
            ] as const
          ).map(([viewKey, label]) => (
            <button
              key={viewKey}
              type="button"
              onClick={() => onNavigate(viewKey)}
              className={`px-2 py-1 rounded whitespace-nowrap shrink-0 ${
                activeView === viewKey
                  ? 'bg-cherry-50 text-cherry-700 dark:bg-cherry-950/70 dark:text-cherry-300 font-semibold'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {label}
            </button>
          ))}
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`px-2 py-1 rounded whitespace-nowrap shrink-0 ${
                activeView === 'admin'
                  ? 'bg-cherry-50 text-cherry-700 dark:bg-cherry-950/70 dark:text-cherry-300 font-semibold'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Admin
            </button>
          )}
        </div>
      )}
    </header>
  );
}
