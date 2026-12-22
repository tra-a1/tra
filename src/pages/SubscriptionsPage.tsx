import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, UserCheck, PlaySquare } from 'lucide-react';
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
    openAuthModal,
    ytSubscriptions,
  } = useApp();

  const subVideos = videos
    .filter((v) => subscriptions.has(v.channel_id))
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());

  const subChannels = channels.filter((c) => subscriptions.has(c.id));

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
        <UserCheck className="w-14 h-14 mx-auto text-[var(--text-secondary)]" />
        <h1 className="text-2xl font-bold">Don&apos;t miss new videos</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sign in with your TraTube account or Google / YouTube to see updates from your favorite channels.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('Sign in to view your Subscriptions feed.')}
          className="px-6 h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-5 pb-24 md:pb-12 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Subscriptions</h1>
        <Link
          to="/settings"
          className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] inline-flex items-center gap-1"
        >
          <PlaySquare className="w-4 h-4" /> Sync YouTube
        </Link>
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
              Subscribe to creators below to build your feed.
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
                        ? 'bg-[var(--bg-chip)]'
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
        <section className="pt-6 border-t border-[var(--border)]">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
            <PlaySquare className="w-5 h-5" /> Synced from your YouTube account
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ytSubscriptions.map((sub) => (
              <a
                key={sub.channelId}
                href={`https://www.youtube.com/channel/${sub.channelId}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-3.5 rounded-2xl border border-[var(--border)] hover:bg-[var(--bg-chip)] transition-colors"
              >
                <img
                  src={sub.thumbnail}
                  alt={sub.title}
                  className="w-11 h-11 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{sub.title}</p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">{sub.description || 'YouTube channel'}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
