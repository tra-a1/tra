import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, Calendar, MapPin, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatExactNumber, formatFullDate, formatViews, initialsOf } from '../lib/format';
import { VideoCard } from '../components/VideoCard';
import { ShortCard } from '../components/ShortCard';

export const ChannelPage: React.FC = () => {
  const { handle = '' } = useParams();
  const { getChannelByHandle, allVideos, subscriptions, toggleSubscribe } = useApp();
  const [tab, setTab] = useState<'videos' | 'shorts' | 'about'>('videos');

  const channel = getChannelByHandle(handle);

  if (!channel) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="text-2xl font-bold">Channel not found</h1>
        <Link
          to="/"
          className="inline-flex items-center px-5 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const chVideos = allVideos.filter((v) => v.channel_id === channel.id && !v.is_short);
  const chShorts = allVideos.filter((v) => v.channel_id === channel.id && v.is_short);
  const totalViews = [...chVideos, ...chShorts].reduce((sum, v) => sum + v.view_base_count, 0);
  const isSub = subscriptions.has(channel.id);

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-4 pb-24 md:pb-12">
      {/* Banner */}
      <div className="w-full h-32 sm:h-48 rounded-2xl overflow-hidden bg-gradient-to-r from-[#0F0F0F] via-[#272727] to-[#0F0F0F] relative">
        {channel.banner_url ? (
          <img src={channel.banner_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-white/15 font-black text-4xl sm:text-6xl tracking-[-0.05em] select-none">
              {channel.name}
            </span>
          </div>
        )}
      </div>

      {/* Header info */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mt-5">
        <div
          className="w-20 h-20 sm:w-32 sm:h-32 rounded-full text-white text-3xl sm:text-5xl font-bold flex items-center justify-center overflow-hidden shrink-0 border-4 border-[var(--bg)]"
          style={{ backgroundColor: channel.avatar_color }}
        >
          {channel.avatar_url ? (
            <img src={channel.avatar_url} alt="" className="w-full h-full object-cover" />
          ) : (
            initialsOf(channel.name)
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2 tracking-[-0.02em]">
            {channel.name}
            {channel.verified && <BadgeCheck className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {channel.handle} · {formatViews(channel.subscriber_base_count)} subscribers ·{' '}
            {chVideos.length + chShorts.length} videos
          </p>
          <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-2xl line-clamp-2">
            {channel.description}
          </p>
          <button
            type="button"
            onClick={() => void toggleSubscribe(channel.id)}
            className={`mt-4 h-9 px-5 rounded-full text-sm font-semibold transition-colors ${
              isSub
                ? 'bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)]'
                : 'bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] hover:opacity-90'
            }`}
          >
            {isSub ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-[var(--border)] mt-6">
        {[
          { id: 'videos' as const, label: `Videos (${chVideos.length})` },
          { id: 'shorts' as const, label: `Shorts (${chShorts.length})` },
          { id: 'about' as const, label: 'About' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === t.id
                ? 'border-[#0F0F0F] dark:border-white text-[var(--text)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="pt-6">
        {tab === 'videos' && (
          chVideos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
              {chVideos.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)] py-12 text-center">No videos uploaded yet.</p>
          )
        )}

        {tab === 'shorts' && (
          chShorts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {chShorts.map((s) => (
                <ShortCard key={s.id} short={s} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)] py-12 text-center">No Shorts yet.</p>
          )
        )}

        {tab === 'about' && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="font-bold text-base mb-2">Description</h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                {channel.description || 'No bio added.'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--border)] text-sm">
              <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Joined {formatFullDate(channel.joined_at)}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">{formatExactNumber(totalViews)} views</span>
              </div>
              {channel.location && (
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>{channel.location}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
