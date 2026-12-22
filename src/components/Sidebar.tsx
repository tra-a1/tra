import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Clock,
  Download,
  Film,
  Flame,
  Gamepad2,
  History,
  Home,
  ListVideo,
  Music2,
  Settings,
  Smartphone,
  ThumbsUp,
  Tv,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TraTubeLogo } from './TraTubeLogo';
import { initialsOf } from '../lib/format';

interface SidebarProps {
  expanded: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  forceOverlay?: boolean;
}

const mainLinks = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/shorts', label: 'Shorts', icon: Flame },
  { to: '/subscriptions', label: 'Subscriptions', icon: UserCheck },
];

const libraryLinks = [
  { to: '/history', label: 'History', icon: History },
  { to: '/downloads', label: 'Downloads', icon: Download },
  { to: '/playlists', label: 'Playlists', icon: ListVideo },
  { to: '/playlist/watch-later', label: 'Watch later', icon: Clock },
  { to: '/liked', label: 'Liked videos', icon: ThumbsUp },
  { to: '/upload', label: 'Upload video', icon: Upload },
];

const exploreLinks = [
  { label: 'Movies', category: 'Movies', icon: Film },
  { label: 'Gaming', category: 'Gaming', icon: Gamepad2 },
  { label: 'Music', category: 'Music', icon: Music2 },
  { label: 'Tech', category: 'Tech', icon: Tv },
];

export const Sidebar: React.FC<SidebarProps> = ({ expanded, mobileOpen, onCloseMobile, forceOverlay = false }) => {
  const { channels, subscriptions, playlists, isAppInstalled, triggerInstallApp } = useApp();
  const subChannels = channels.filter((c) => subscriptions.has(c.id));
  const watchLater = playlists.find((p) => p.slug === 'watch-later');

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-5 px-3 h-10 rounded-xl text-[14px] transition-colors ${
      isActive
        ? 'bg-[var(--bg-chip)] font-semibold text-[var(--text)]'
        : 'text-[var(--text)] hover:bg-[var(--bg-hover)] font-normal'
    }`;

  const renderFullNav = (closeOnClick: boolean) => (
    <nav className="flex flex-col py-3 px-3 gap-0.5 overflow-y-auto h-full">
      <div className="space-y-0.5">
        {mainLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={closeOnClick ? onCloseMobile : undefined}
            className={navClass}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </div>

      <hr className="my-3 border-[var(--border)]" />

      <div className="px-3 pb-1 text-[14px] font-bold flex items-center justify-between">
        <span>You</span>
      </div>
      <div className="space-y-0.5">
        {libraryLinks.map(({ to, label, icon: Icon }) => {
          const dest = to === '/playlist/watch-later' && watchLater ? `/playlist/${watchLater.id}` : to;
          return (
            <NavLink
              key={to}
              to={dest}
              onClick={closeOnClick ? onCloseMobile : undefined}
              className={navClass}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          );
        })}
      </div>

      {subChannels.length > 0 && (
        <>
          <hr className="my-3 border-[var(--border)]" />
          <div className="px-3 pb-1 text-[14px] font-bold">Subscriptions</div>
          <div className="space-y-0.5">
            {subChannels.map((ch) => (
              <Link
                key={ch.id}
                to={`/channel/${encodeURIComponent(ch.handle)}`}
                onClick={closeOnClick ? onCloseMobile : undefined}
                className="flex items-center gap-3 px-3 h-10 rounded-xl text-[14px] hover:bg-[var(--bg-hover)] transition-colors"
              >
                <span
                  className="w-6 h-6 rounded-full shrink-0 text-white text-[11px] font-bold flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: ch.avatar_color }}
                >
                  {ch.avatar_url ? (
                    <img src={ch.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    initialsOf(ch.name)
                  )}
                </span>
                <span className="truncate">{ch.name}</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <hr className="my-3 border-[var(--border)]" />
      <div className="px-3 pb-1 text-[14px] font-bold">Explore</div>
      <div className="space-y-0.5">
        {exploreLinks.map(({ label, category, icon: Icon }) => (
          <Link
            key={category}
            to={`/?category=${encodeURIComponent(category)}`}
            onClick={closeOnClick ? onCloseMobile : undefined}
            className="flex items-center gap-5 px-3 h-10 rounded-xl text-[14px] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </div>

      <hr className="my-3 border-[var(--border)]" />
      {!isAppInstalled && (
        <button
          type="button"
          onClick={() => {
            if (closeOnClick) onCloseMobile();
            void triggerInstallApp();
          }}
          className="flex items-center gap-5 px-3 h-10 rounded-xl text-[14px] font-semibold bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] transition-colors mb-1 w-full text-left"
        >
          <Smartphone className="w-5 h-5 shrink-0" />
          <span className="truncate">Install TraTube App</span>
        </button>
      )}
      <NavLink
        to="/settings"
        onClick={closeOnClick ? onCloseMobile : undefined}
        className={navClass}
      >
        <Settings className="w-5 h-5 shrink-0" />
        <span className="truncate">Settings</span>
      </NavLink>

      <div className="px-3 pt-4 pb-6 text-[11px] leading-relaxed text-[var(--text-secondary)]">
        <p className="font-semibold text-[var(--text)]">TraTube</p>
        <p>Monochrome video platform built with React, Supabase &amp; YouTube API support.</p>
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop persistent sidebar (when not overlay mode) */}
      {!forceOverlay && (
        <aside
          className={`hidden md:block shrink-0 sticky top-14 h-[calc(100vh-56px)] bg-[var(--bg)] transition-[width] duration-200 ${
            expanded ? 'w-[240px]' : 'w-[72px]'
          }`}
        >
          {expanded ? (
            renderFullNav(false)
          ) : (
            <nav className="flex flex-col items-center py-2 gap-1">
              {[
                { to: '/', label: 'Home', icon: Home, end: true },
                { to: '/shorts', label: 'Shorts', icon: Flame },
                { to: '/subscriptions', label: 'Subs', icon: UserCheck },
                { to: '/library', label: 'You', icon: ListVideo },
                { to: '/upload', label: 'Create', icon: Upload },
              ].map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `w-16 py-3 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-chip)] font-semibold'
                        : 'hover:bg-[var(--bg-hover)] text-[var(--text)]'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          )}
        </aside>
      )}

      {/* Slide-over drawer (mobile + watch-page overlay) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw] h-full bg-[var(--bg)] shadow-2xl flex flex-col">
            <div className="h-14 px-3 flex items-center justify-between border-b border-[var(--border)] shrink-0">
              <Link to="/" onClick={onCloseMobile} className="pl-1">
                <TraTubeLogo />
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderFullNav(true)}</div>
          </aside>
        </div>
      )}
    </>
  );
};
