import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Database,
  Download,
  KeyRound,
  Loader2,
  Monitor,
  Moon,
  PlaySquare,
  RefreshCw,
  Smartphone,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPABASE_URL } from '../lib/supabase';

export const SettingsPage: React.FC = () => {
  const {
    theme,
    setTheme,
    user,
    profile,
    supabaseOnline,
    providerToken,
    signInWithYouTube,
    signInWithGoogle,
    openAuthModal,
    signOut,
    youtubeApiKey,
    setYouTubeApiKeyValue,
    ytSubscriptions,
    ytLikedVideos,
    ytSyncing,
    ytSyncError,
    syncYouTubeAccount,
    downloads,
    isAppInstalled,
    triggerInstallApp,
  } = useApp();

  const [apiKeyDraft, setApiKeyDraft] = useState(youtubeApiKey);
  const [oauthError, setOauthError] = useState<string | null>(null);

  const callbackUrl = `${SUPABASE_URL}/auth/v1/callback`;

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em]">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          App download, appearance, Login with YouTube, Google/Email auth, and Supabase backend.
        </p>
      </div>

      {/* App & Offline Downloads */}
      <section className="rounded-2xl border border-[var(--border)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Smartphone className="w-5 h-5" /> TraTube App &amp; Downloads
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {isAppInstalled
                ? 'TraTube is installed as an app on this device.'
                : 'Install TraTube to launch it straight from your desktop or home screen — zero account needed.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!isAppInstalled && (
              <button
                type="button"
                onClick={() => void triggerInstallApp()}
                className="px-4 h-9 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Smartphone className="w-4 h-4" /> Install App
              </button>
            )}
            <Link
              to="/downloads"
              className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Downloads ({downloads.length})
            </Link>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="rounded-2xl border border-[var(--border)] p-5 space-y-4">
        <h2 className="font-bold text-base">Appearance</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: 'light' as const, label: 'Light', icon: Sun },
            { id: 'dark' as const, label: 'Dark', icon: Moon },
            { id: 'system' as const, label: 'System', icon: Monitor },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className={`h-11 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                theme === id
                  ? 'bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] border-transparent'
                  : 'border-[var(--border)] hover:bg-[var(--bg-chip)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Accounts & Login with YouTube */}
      <section className="rounded-2xl border border-[var(--border)] p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <PlaySquare className="w-5 h-5" /> Accounts &amp; Login with YouTube
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Use TraTube immediately as a guest, or pick <strong>Login with YouTube</strong> (with read-only YouTube sync), <strong>Continue with Google</strong>, or <strong>Email / Password</strong>.
            </p>
          </div>
          {providerToken && (
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Connected
            </span>
          )}
        </div>

        {user ? (
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm">
              Signed in as <strong>{profile?.display_name || user.email}</strong> ({profile?.provider || 'email'})
            </div>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {providerToken ? (
                <button
                  type="button"
                  onClick={() => void syncYouTubeAccount()}
                  disabled={ytSyncing}
                  className="px-4 h-9 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  {ytSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  Sync YouTube
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    setOauthError(null);
                    const res = await signInWithYouTube();
                    if (res.error) setOauthError(res.error);
                  }}
                  className="px-4 h-9 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <PlaySquare className="w-4 h-4" /> Login with YouTube
                </button>
              )}
              <button
                type="button"
                onClick={() => void signOut()}
                className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={async () => {
                setOauthError(null);
                const res = await signInWithYouTube();
                if (res.error) setOauthError(res.error);
              }}
              className="px-5 h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold inline-flex items-center gap-2"
            >
              <PlaySquare className="w-4 h-4" /> Login with YouTube
            </button>
            <button
              type="button"
              onClick={async () => {
                setOauthError(null);
                const res = await signInWithGoogle();
                if (res.error) setOauthError(res.error);
              }}
              className="px-5 h-10 rounded-full border border-[var(--border)] hover:bg-[var(--bg-chip)] text-sm font-semibold"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="px-5 h-10 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold"
            >
              Sign in with Email
            </button>
          </div>
        )}

        {(oauthError || ytSyncError) && (
          <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl p-3">
            {oauthError || ytSyncError}
          </p>
        )}

        {(ytSubscriptions.length > 0 || ytLikedVideos.length > 0) && (
          <p className="text-xs text-[var(--text-secondary)]">
            Synced {ytSubscriptions.length} YouTube subscriptions and {ytLikedVideos.length} liked videos.
          </p>
        )}

        <div className="rounded-xl bg-[var(--bg-chip)] p-4 text-xs leading-relaxed space-y-1.5 text-[var(--text-secondary)]">
          <p className="font-bold text-[var(--text)]">Owner setup for Login with YouTube &amp; Google OAuth:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>In Google Cloud Console, enable <strong>YouTube Data API v3</strong> and create an OAuth 2.0 Web Client.</li>
            <li>
              Add redirect URI:{' '}
              <code className="px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--text)] break-all">
                {callbackUrl}
              </code>
            </li>
            <li>Open Supabase Dashboard → Authentication → Providers → Google, toggle ON, and paste your Client ID &amp; Secret.</li>
          </ol>
        </div>
      </section>

      {/* Optional YouTube Data API v3 Key */}
      <section className="rounded-2xl border border-[var(--border)] p-5 space-y-3">
        <h2 className="font-bold text-base flex items-center gap-2">
          <KeyRound className="w-4 h-4" /> Live YouTube Data API v3 (optional)
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Add a YouTube Data API v3 key to pull live YouTube trending videos on Home and live YouTube search results inside TraTube. Stored only in your browser or Vercel <code className="px-1 py-0.5 rounded bg-[var(--bg-chip)]">VITE_YOUTUBE_API_KEY</code>.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            value={apiKeyDraft}
            onChange={(e) => setApiKeyDraft(e.target.value)}
            placeholder="AIza..."
            className="flex-1 h-10 px-4 rounded-xl bg-[var(--bg-chip)] outline-none text-sm"
          />
          <button
            type="button"
            onClick={() => setYouTubeApiKeyValue(apiKeyDraft)}
            className="px-5 h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold shrink-0"
          >
            Save key
          </button>
        </div>
      </section>

      {/* Backend status */}
      <section className="rounded-2xl border border-[var(--border)] p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Database className="w-5 h-5 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold text-sm">Supabase Backend (tratube)</p>
            <p className="text-xs text-[var(--text-secondary)] truncate">{SUPABASE_URL}</p>
          </div>
        </div>
        <span
          className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold ${
            supabaseOnline
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
          }`}
        >
          {supabaseOnline ? 'Connected' : 'Offline catalog'}
        </span>
      </section>
    </div>
  );
};
