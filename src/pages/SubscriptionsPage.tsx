import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, PlaySquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatViews, initialsOf } from '../lib/format';
import { VideoCard } from '../components/VideoCard';

export const SubscriptionsPage: React.FC = () => {
  const {
    user,
    channels,
    videos,
    subscriptions,
    toggleSubscribe,
    signInWithYouTube,
    showToast,
    ytSubscriptions,
  } = useApp();

  const subVideos = videos
    .filter((v) => subscriptions.has(v.channel_id))
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());

  const subChannels = channels.filter((c) => subscriptions.has(c.id));

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-5 pb-24 md:pb-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Subscriptions</h1>
          {!user && (
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Saved locally on this device — or Login with YouTube to sync your real YouTube subscriptions.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await signInWithYouTube();
              if (res.error) showToast(`${res.error} Open Settings for OAuth setup.`);
            }}
            className="h-9 px-4 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <PlaySquare className="w-4 h-4" /> Login with YouTube
          </button>
          <Link
            to="/settings"
            className="h-9 px-3.5 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-xs font-semibold inline-flex items-center"
          >
            Setup
          </Link>
        </div>
      </div>

      {subChannels.length > 0 && (
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-1">
          {subChannels.map((ch) => (
            <Link
              key={ch.id}
              to={`/channel/${encodeURIComponent(ch.handle)}`}
              className="flex flex-col items-center gap-1.5 shrink-0 w-20 text-center"
            >
              <span
                className="w-14 h-14 rounded-full text-white font-bold text-lg flex items-center justify-center overflow-hidden"
                style={{ backgroundColor: ch.avatar_color }}
              >
                {initialsOf(ch.name)}
              </span>
              <span className="text-xs font-medium truncate w-full">{ch.name}</span>
            </Link>
          ))}
        </div>
      )}

      {subVideos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-x-4 gap-y-8">
          {subVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl bg-[var(--bg-chip)] p-6 text-center">
            <p className="font-bold text-base">You haven&apos;t subscribed to any TraTube channels yet</p>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Subscribe to creators below — works immediately with no sign-in required.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {channels.map((ch) => {
              const isSub = subscriptions.has(ch.id);
              return (
                <div
                  key={ch.id}
                  className="flex items-center gap-3.5 p-4 rounded-2xl border border-[var(--border)]"
                >
                  <Link
                    to={`/channel/${encodeURIComponent(ch.handle)}`}
                    className="w-12 h-12 rounded-full text-white font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: ch.avatar_color }}
                  >
                    {initialsOf(ch.name)}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/channel/${encodeURIComponent(ch.handle)}`}
                      className="font-bold text-sm flex items-center gap-1 truncate"
                    >
                      {ch.name}
                      {ch.verified && <BadgeCheck className="w-3.5 h-3.5 shrink-0" />}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formatViews(ch.subscriber_base_count)} subscribers
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleSubscribe(ch.id)}
                    className={`h-8 px-4 rounded-full text-xs font-semibold shrink-0 ${
                      isSub
                        ? 'bg-[var(--bg-chip)] text-[var(--text)]'
                        : 'bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F]'
                    }`}
                  >
                    {isSub ? 'Subscribed' : 'Subscribe'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {ytSubscriptions.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-[var(--border)]">
          <h2 className="text-lg font-bold">From your YouTube account</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ytSubscriptions.map((sub) => (
              <a
                key={sub.channelId}
                href={`https://www.youtube.com/channel/${sub.channelId}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] hover:bg-[var(--bg-chip)]"
              >
                <img
                  src={sub.thumbnail}
                  alt={sub.title}
                  className="w-10 h-10 rounded-full object-cover shrink-0 bg-black/10"
                />
                <span className="font-semibold text-sm truncate">{sub.title}</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
