import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Loader2, Search, PlaySquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { searchYouTubeVideos } from '../lib/youtube';
import { formatViews, initialsOf } from '../lib/format';
import { VideoCard } from '../components/VideoCard';
import { ShortCard } from '../components/ShortCard';
import type { VideoItem } from '../types';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('search_query') || searchParams.get('q') || '').trim();

  const { allVideos, channels, subscriptions, toggleSubscribe, youtubeApiKey, registerExternalVideos } = useApp();
  const [typeFilter, setTypeFilter] = useState<'all' | 'videos' | 'shorts' | 'channels'>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'date' | 'views'>('relevance');
  const [ytResults, setYtResults] = useState<VideoItem[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  useEffect(() => {
    if (!query || !youtubeApiKey) {
      setYtResults([]);
      setYtError(null);
      return;
    }
    let active = true;
    setYtLoading(true);
    setYtError(null);
    searchYouTubeVideos(query, youtubeApiKey)
      .then((items) => {
        if (!active) return;
        setYtResults(items);
        registerExternalVideos(items);
      })
      .catch((err) => {
        if (!active) return;
        setYtError(err instanceof Error ? err.message : 'YouTube search error');
      })
      .finally(() => {
        if (active) setYtLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, youtubeApiKey, registerExternalVideos]);

  const q = query.toLowerCase();

  const matchingChannels = useMemo(() => {
    if (!q) return [];
    return channels.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [channels, q]);

  const matchingVideos = useMemo(() => {
    const base = allVideos.filter((v) => v.source !== 'youtube');
    const localMatches = !q
      ? base
      : base.filter((v) => {
          const hay = [v.title, v.description, v.category, ...(v.tags || []), v.channel?.name || '']
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });
    const merged = [...localMatches, ...ytResults.filter((yt) => !localMatches.some((l) => l.id === yt.id))];
    const sorted = [...merged].sort((a, b) => {
      if (sortBy === 'date') return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
      if (sortBy === 'views') return b.view_base_count - a.view_base_count;
      return 0;
    });
    return sorted;
  }, [allVideos, q, ytResults, sortBy]);

  const videoResults = matchingVideos.filter((v) => !v.is_short);
  const shortResults = matchingVideos.filter((v) => v.is_short);

  const hasResults =
    (typeFilter === 'all' && (matchingChannels.length > 0 || matchingVideos.length > 0)) ||
    (typeFilter === 'videos' && videoResults.length > 0) ||
    (typeFilter === 'shorts' && shortResults.length > 0) ||
    (typeFilter === 'channels' && matchingChannels.length > 0);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'all' as const, label: 'All' },
            { id: 'videos' as const, label: `Videos (${videoResults.length})` },
            { id: 'shorts' as const, label: `Shorts (${shortResults.length})` },
            { id: 'channels' as const, label: `Channels (${matchingChannels.length})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={`shrink-0 px-3.5 h-8 rounded-lg text-sm font-medium transition-colors ${
                typeFilter === f.id
                  ? 'bg-[var(--chip-active-bg)] text-[var(--chip-active-fg)]'
                  : 'bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'relevance' | 'date' | 'views')}
          aria-label="Sort results"
          className="h-8 px-3 rounded-lg bg-[var(--bg-chip)] text-sm font-medium outline-none"
        >
          <option value="relevance">Sort: Relevance</option>
          <option value="date">Sort: Upload date</option>
          <option value="views">Sort: View count</option>
        </select>
      </div>

      {query && (
        <div className="flex items-center justify-between mt-4 mb-5 gap-2">
          <p className="text-sm text-[var(--text-secondary)]">
            Showing results for <strong className="text-[var(--text)]">&ldquo;{query}&rdquo;</strong>
            {ytResults.length > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold">
                <PlaySquare className="w-3.5 h-3.5" /> + {ytResults.length} from YouTube
              </span>
            )}
          </p>
          {ytLoading && (
            <span className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching YouTube...
            </span>
          )}
        </div>
      )}

      {ytError && (
        <div className="mb-5 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-sm text-red-700 dark:text-red-300">
          {ytError}
        </div>
      )}

      {!hasResults ? (
        <div className="py-20 text-center space-y-4">
          <Search className="w-12 h-12 mx-auto text-[var(--text-secondary)]" />
          <h2 className="text-xl font-bold">No results found</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Try different keywords or pick one of the popular searches below.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {['Sintel', 'Big Buck Bunny', 'Gaming', 'Music', 'Ambient', 'Chaplin'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setSearchParams({ search_query: chip })}
                className="px-3.5 h-8 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-medium"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Channels */}
          {(typeFilter === 'all' || typeFilter === 'channels') && matchingChannels.length > 0 && (
            <div className="space-y-4">
              {matchingChannels.map((ch) => {
                const isSub = subscriptions.has(ch.id);
                return (
                  <div
                    key={ch.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 py-3 border-b border-[var(--border)]"
                  >
                    <Link
                      to={`/channel/${encodeURIComponent(ch.handle)}`}
                      className="flex items-center gap-4 flex-1 min-w-0"
                    >
                      <span
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-full text-white text-2xl font-bold flex items-center justify-center shrink-0 overflow-hidden"
                        style={{ backgroundColor: ch.avatar_color }}
                      >
                        {ch.avatar_url ? (
                          <img src={ch.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          initialsOf(ch.name)
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-lg font-bold flex items-center gap-1.5">
                          {ch.name}
                          {ch.verified && <BadgeCheck className="w-4 h-4" />}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {ch.handle} · {formatViews(ch.subscriber_base_count)} subscribers
                        </p>
                        <p className="text-sm text-[var(--text-secondary)] mt-1 line-clamp-2">
                          {ch.description}
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void toggleSubscribe(ch.id)}
                      className={`h-9 px-5 rounded-full text-sm font-semibold shrink-0 ${
                        isSub
                          ? 'bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)]'
                          : 'bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F]'
                      }`}
                    >
                      {isSub ? 'Subscribed' : 'Subscribe'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Shorts */}
          {(typeFilter === 'all' || typeFilter === 'shorts') && shortResults.length > 0 && (
            <section>
              <h2 className="text-base font-bold mb-3">Shorts</h2>
              <div className="flex lg:grid lg:grid-cols-6 gap-4 overflow-x-auto no-scrollbar pb-1">
                {shortResults.map((s) => (
                  <ShortCard key={s.id} short={s} />
                ))}
              </div>
            </section>
          )}

          {/* Videos */}
          {(typeFilter === 'all' || typeFilter === 'videos') && videoResults.length > 0 && (
            <section className="flex flex-col gap-5">
              {videoResults.map((v) => (
                <VideoCard key={v.id} video={v} layout="row" />
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
