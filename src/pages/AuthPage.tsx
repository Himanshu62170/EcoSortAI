import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Shield } from 'lucide-react';
import type { AppView } from '../components/Navbar.tsx';
import { useAuth } from '../hooks/useAuth.tsx';
import { extractApiError } from '../services/api.ts';

interface AuthPageProps {
  onNavigate: (view: AppView) => void;
}

type AuthMode = 'login' | 'register' | 'admin';

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { login, register, claimAdmin, adminStatus } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showAdminSetupTab = !adminStatus.hasAdmin || adminStatus.passcodeConfigured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if ((mode === 'register' || mode === 'admin') && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(trimmedEmail, password);
        onNavigate('dashboard');
      } else if (mode === 'register') {
        await register(name.trim(), trimmedEmail, password);
        onNavigate('dashboard');
      } else {
        await claimAdmin(
          name.trim(),
          trimmedEmail,
          password,
          adminStatus.passcodeConfigured ? passcode : undefined
        );
        onNavigate('admin');
      }
    } catch (err) {
      setError(extractApiError(err, 'Authentication request failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-zinc-50/70 px-6 py-14 dark:bg-zinc-950">
      <div className="mx-auto max-w-md">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-cherry-600 dark:text-zinc-400 dark:hover:text-cherry-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Overview</span>
        </button>

        <div className="rounded-xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {mode === 'login' && 'Sign in to EcoSort AI'}
              {mode === 'register' && 'Create your account'}
              {mode === 'admin' && 'Administrator Setup'}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
              {mode === 'login' &&
                'Access your waste classifier, history, and personal sustainability analytics.'}
              {mode === 'register' &&
                'Register a standard user account with private classification history.'}
              {mode === 'admin' &&
                (adminStatus.passcodeConfigured
                  ? 'Verify the server administrator passcode to claim or elevate an admin account.'
                  : 'First-run bootstrap: claim the initial Administrator account for this instance.')}
            </p>
          </div>

          {/* Segmented Mode Control */}
          <div className="mb-6 flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
              }`}
            >
              Register
            </button>
            {showAdminSetupTab && (
              <button
                type="button"
                onClick={() => {
                  setMode('admin');
                  setError(null);
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'admin'
                    ? 'bg-white text-cherry-600 shadow-xs dark:bg-zinc-900 dark:text-cherry-400'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
                }`}
              >
                Admin Claim
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-cherry-200 bg-cherry-50 px-3.5 py-3 text-sm text-cherry-800 dark:border-cherry-900/70 dark:bg-cherry-950/50 dark:text-cherry-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'register' || mode === 'admin') && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-cherry-600 focus:outline-none focus:ring-2 focus:ring-cherry-600/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-cherry-500"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-cherry-600 focus:outline-none focus:ring-2 focus:ring-cherry-600/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-cherry-500"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-cherry-600 focus:outline-none focus:ring-2 focus:ring-cherry-600/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-cherry-500"
              />
            </div>

            {mode === 'admin' && adminStatus.passcodeConfigured && (
              <div>
                <label htmlFor="auth-passcode" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Server Admin Passcode
                </label>
                <input
                  id="auth-passcode"
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter configured ADMIN_PASSCODE"
                  className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-cherry-600 focus:outline-none focus:ring-2 focus:ring-cherry-600/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-cherry-500"
                />
              </div>
            )}

            {mode === 'admin' && !adminStatus.hasAdmin && !adminStatus.passcodeConfigured && (
              <div className="flex items-start gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-cherry-600 dark:text-cherry-400" aria-hidden="true" />
                <span>
                  One-time bootstrap: claiming this account locks public admin creation unless{' '}
                  <code className="font-mono">ADMIN_PASSCODE</code> is configured in server
                  secrets.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-lg bg-cherry-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cherry-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cherry-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
            >
              {submitting
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : 'Claim Administrator Access'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
