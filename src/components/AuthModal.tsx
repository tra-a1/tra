import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Loader2, PlaySquare, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TraTubeLogo } from './TraTubeLogo';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    signInWithEmail,
    signUpWithEmail,
    signInWithYouTube,
    signInWithGoogle,
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'youtube' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const res =
      mode === 'signin'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password, displayName);
    setSubmitting(false);
    if (res.error) setError(res.error);
  };

  const handleYouTubeLogin = async () => {
    setError(null);
    setOauthLoading('youtube');
    const res = await signInWithYouTube();
    setOauthLoading(null);
    if (res.error) {
      setError(`${res.error} You can configure Google / YouTube OAuth in Settings.`);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setOauthLoading('google');
    const res = await signInWithGoogle();
    setOauthLoading(null);
    if (res.error) {
      setError(`${res.error} You can configure Google OAuth in Settings.`);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="relative w-full max-w-[430px] rounded-2xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
          aria-label="Close sign in dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <TraTubeLogo />
          <h2 className="text-xl font-bold mt-4">
            {mode === 'signin' ? 'Sign in to TraTube' : 'Create your TraTube account'}
          </h2>
          {authModalReason ? (
            <p className="text-sm text-[var(--text-secondary)] mt-1">{authModalReason}</p>
          ) : (
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              You can also keep watching &amp; downloading as a guest — or sync across devices below.
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          {/* Option 1: Dedicated Login with YouTube */}
          <button
            type="button"
            onClick={() => void handleYouTubeLogin()}
            disabled={oauthLoading !== null}
            className="w-full h-12 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-semibold text-sm flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {oauthLoading === 'youtube' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlaySquare className="w-4 h-4" />
            )}
            <span>Login with YouTube</span>
          </button>

          {/* Option 2: Basic Google Sign-in */}
          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            disabled={oauthLoading !== null}
            className="w-full h-11 rounded-full border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--bg-chip)] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
          >
            {oauthLoading === 'google' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>
        </div>

        <div className="flex items-center gap-3 my-4 text-xs text-[var(--text-secondary)]">
          <span className="h-px flex-1 bg-[var(--border)]" />
          <span>or with email</span>
          <span className="h-px flex-1 bg-[var(--border)]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name"
              className="w-full h-11 px-4 rounded-xl bg-[var(--bg-chip)] border border-transparent focus:border-[#0F0F0F] dark:focus:border-white outline-none text-sm"
            />
          )}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            required
            className="w-full h-11 px-4 rounded-xl bg-[var(--bg-chip)] border border-transparent focus:border-[#0F0F0F] dark:focus:border-white outline-none text-sm"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signup' ? 'Password (min 6 characters)' : 'Password'}
            required
            className="w-full h-11 px-4 rounded-xl bg-[var(--bg-chip)] border border-transparent focus:border-[#0F0F0F] dark:focus:border-white outline-none text-sm"
          />

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signin' ? 'Sign in with Email' : 'Create TraTube account'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-[var(--text-secondary)]">
          {mode === 'signin' ? (
            <>
              New to TraTube?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className="font-semibold text-[var(--text)] hover:underline"
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className="font-semibold text-[var(--text)] hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>

        <p className="mt-3 text-center text-[11px] text-[var(--text-secondary)]">
          Login with YouTube setup:{' '}
          <Link to="/settings" onClick={closeAuthModal} className="underline hover:text-[var(--text)]">
            Open Settings
          </Link>
        </p>
      </div>
    </div>
  );
};
