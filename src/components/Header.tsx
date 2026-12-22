import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Download,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Smartphone,
  Sun,
  Upload,
  User,
  X,
  PlaySquare,
} from 'lucide-react';
import { TraTubeLogo } from './TraTubeLogo';
import { useApp } from '../context/AppContext';
import { formatRelativeDate, initialsOf } from '../lib/format';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    allVideos,
    channels,
    user,
    profile,
    resolvedTheme,
    toggleTheme,
    openAuthModal,
    signOut,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    markNotificationRead,
    youtubeApiKey,
    isAppInstalled,
    triggerInstallApp,
  } = useApp();

  const [query, setQuery] = useState(searchParams.get('search_query') || searchParams.get('q') || '');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const param = searchParams.get('search_query') || searchParams.get('q');
    if (param !== null) setQuery(param);
  }, [searchParams]);

  // Global "/" shortcut to focus search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Outside clicks
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) mobileSearchRef.current?.focus();
  }, [mobileSearchOpen]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allVideos.slice(0, 5).map((v) => v.title);
    }
    const matches = new Set<string>();
    for (const v of allVideos) {
      if (v.title.toLowerCase().includes(q)) matches.add(v.title);
      for (const t of v.tags || []) {
        if (t.toLowerCase().includes(q)) matches.add(t);
      }
    }
    for (const c of channels) {
      if (c.name.toLowerCase().includes(q)) matches.add(c.name);
    }
    return Array.from(matches).slice(0, 7);
  }, [query, allVideos, channels]);

  const submitSearch = (val = query) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    setSearchFocused(false);
    setMobileSearchOpen(false);
    navigate(`/results?search_query=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-40 h-14 bg-[var(--bg)]/95 backdrop-blur-md border-b border-[var(--border)]">
      {/* Mobile full-width search bar */}
      {mobileSearchOpen ? (
        <div className="flex items-center h-full px-2 gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch();
            }}
            className="flex-1 flex items-center bg-[var(--bg-chip)] rounded-full pl-4 pr-1 h-10"
          >
            <input
              ref={mobileSearchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search TraTube"
              className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-[var(--text-secondary)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)]"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="w-9 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-chip-hover)]"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex items-center justify-between h-full px-2 sm:px-4 gap-2">
          {/* Left: Hamburger + TraTube Logo */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="flex items-center py-1 pr-1 focus:outline-none" aria-label="TraTube Home">
              <TraTubeLogo />
            </Link>
          </div>

          {/* Center: Desktop / Tablet Search Bar */}
          <div ref={searchWrapRef} className="hidden md:flex flex-1 max-w-[620px] mx-4 relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitSearch();
              }}
              className="flex w-full h-10"
            >
              <div className="flex-1 flex items-center rounded-l-full border border-[var(--border)] bg-[var(--bg)] pl-4 pr-2 focus-within:border-[#0F0F0F] dark:focus-within:border-white transition-colors">
                {searchFocused && <Search className="w-4 h-4 text-[var(--text-secondary)] mr-2.5 shrink-0" />}
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={youtubeApiKey ? 'Search TraTube & YouTube' : 'Search'}
                  className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-[var(--text-secondary)]"
                  aria-label="Search videos"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchRef.current?.focus();
                    }}
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="w-16 h-10 rounded-r-full border border-l-0 border-[var(--border)] bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] flex items-center justify-center transition-colors shrink-0"
                aria-label="Search"
              >
                <Search className="w-[18px] h-[18px]" />
              </button>
            </form>

            {searchFocused && suggestions.length > 0 && (
              <div className="absolute top-11 left-0 right-16 bg-[var(--bg)] border border-[var(--border)] rounded-2xl shadow-xl py-2 z-50 overflow-hidden">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setQuery(s);
                      submitSearch(s);
                    }}
                    className="w-full px-4 py-2 text-left text-sm flex items-center gap-3 hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                    <span className="truncate font-medium">{s}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              className="md:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            {!isAppInstalled && (
              <button
                type="button"
                onClick={() => void triggerInstallApp()}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[var(--border)] hover:bg-[var(--bg-chip)] text-sm font-semibold transition-colors"
                aria-label="Install TraTube App"
                title="Install TraTube App"
              >
                <Smartphone className="w-4 h-4" />
                <span className="hidden xl:inline">Install App</span>
              </button>
            )}

            <Link
              to="/upload"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold transition-colors"
              aria-label="Create or upload video"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden lg:inline">Create</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors"
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {resolvedTheme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-[10px] font-bold flex items-center justify-center">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-12 w-[calc(100vw-16px)] sm:w-[380px] max-h-[75vh] flex flex-col bg-[var(--bg)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
                    <h3 className="font-bold text-[15px]">Notifications</h3>
                    {user && unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="overflow-y-auto divide-y divide-[var(--border)]">
                    {!user ? (
                      <div className="p-6 text-center space-y-3">
                        <Bell className="w-8 h-8 mx-auto text-[var(--text-secondary)]" />
                        <p className="text-sm text-[var(--text-secondary)]">
                          Sign in to see new uploads and updates from channels you follow.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            openAuthModal('Sign in to view notifications.');
                          }}
                          className="px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold hover:bg-[var(--accent-hover)]"
                        >
                          Sign in
                        </button>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
                        You&apos;re all caught up.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            void markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.video_id) navigate(`/watch/${n.video_id}`);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[var(--bg-hover)] transition-colors flex gap-3 ${
                            !n.is_read ? 'bg-[var(--bg-elevated)]' : ''
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                              !n.is_read ? 'bg-[#0F0F0F] dark:bg-white' : 'bg-transparent'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold leading-snug">{n.title}</p>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                              {formatRelativeDate(n.created_at)}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile / Sign in */}
            {user ? (
              <div ref={profileRef} className="relative ml-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="w-8 h-8 rounded-full overflow-hidden bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-bold text-sm flex items-center justify-center ring-2 ring-transparent hover:ring-[var(--border)] transition-all"
                  aria-label="Account menu"
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.display_name} className="w-full h-full object-cover" />
                  ) : (
                    initialsOf(profile?.display_name || user.email || 'U')
                  )}
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-11 w-64 bg-[var(--bg)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-[var(--border)] flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-bold flex items-center justify-center shrink-0">
                        {profile?.avatar_url ? (
                          <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          initialsOf(profile?.display_name || user.email || 'U')
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{profile?.display_name || 'TraTube User'}</p>
                        <p className="text-xs text-[var(--text-secondary)] truncate">{profile?.handle}</p>
                        {profile?.provider === 'google' && (
                          <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                            <PlaySquare className="w-3 h-3" /> Google / YouTube connected
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="py-1.5 text-sm">
                      <Link
                        to="/upload"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-[var(--bg-hover)]"
                      >
                        <Upload className="w-4 h-4" />
                        Upload or Import Video
                      </Link>
                      <Link
                        to="/library"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-[var(--bg-hover)]"
                      >
                        <User className="w-4 h-4" />
                        Your Library
                      </Link>
                      <Link
                        to="/downloads"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-[var(--bg-hover)]"
                      >
                        <Download className="w-4 h-4" />
                        Downloads
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-[var(--bg-hover)]"
                      >
                        <Settings className="w-4 h-4" />
                        Settings &amp; YouTube Login
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          void signOut();
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 hover:bg-[var(--bg-hover)] text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="ml-1 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold hover:opacity-90 transition-opacity shrink-0"
              >
                <User className="w-4 h-4" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
