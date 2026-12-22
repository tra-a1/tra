import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Flame, Play, PlaySquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../lib/seed';
import { fetchYouTubeTrending } from '../lib/youtube';
import type { VideoItem } from '../types';
import { CategoryChips } from '../components/CategoryChips';
import { VideoCard } from '../components/VideoCard';
import { ShortCard } from '../components/ShortCard';
import { VideoGridSkeleton } from '../components/Skeletons';

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || 'All';

  const { videos, shorts, history, loadingCatalog, youtubeApiKey, registerExternalVideos } = useApp();
  const [ytTrending, setYtTrending] = useState<VideoItem[]>([]);
  const [ytError, setYtError] = useState<string | null>(null);

  useEffect(() => {
    if (!youtubeApiKey) {
      setYtTrending([]);
      return;
    }
    let active = true;
    fetchYouTubeTrending(youtubeApiKey)
      .then((items) => {
        if (!active) return;
        setYtTrending(items);
        registerExternalVideos(items);
        setYtError(null);
      })
      .catch((err) => {
        if (!active) return;
        setYtError(err instanceof Error ? err.message : 'Unable to fetch YouTube feed');
      });
    return () => {
      active = false;
    };
  }, [youtubeApiKey, registerExternalVideos]);

  const progressMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const h of history) {
      if (h.duration_sec > 0) {
        map.set(h.video_id, Math.min(100, (h.progress_sec / h.duration_sec) * 100));
      }
    }
    return map;
  }, [history]);

  const continueWatching = useMemo(() => {
    if (activeCategory !== 'All') return [];
    return history
      .filter((h) => h.progress_sec >= 1 && (h.duration_sec === 0 || h.progress_sec / h.duration_sec < 0.96))
      .map((h) => videos.find((v) => v.id === h.video_id))
      .filter((v): v is VideoItem => Boolean(v))
      .slice(0, 4);
  }, [history, videos, activeCategory]);

  const filteredVideos = useMemo(() => {
    if (activeCategory === 'All') return videos;
    if (activeCategory === 'Recently uploaded') {
      return [...videos].sort(
        (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
    }
    if (activeCategory === 'Shorts') return [];
    return videos.filter((v) => v.category.toLowerCase() === activeCategory.toLowerCase());
  }, [videos, activeCategory]);

  const handleSelectCategory = (cat: string) => {
    if (cat === 'All') setSearchParams({});
    else setSearchParams({ category: cat });
  };

  const firstRow = activeCategory === 'All' ? filteredVideos.slice(0, 4) : filteredVideos;
  const remainingRows = activeCategory === 'All' ? filteredVideos.slice(4) : [];

  return (
    <div className="min-h-[calc(100vh-56px)] pb-20 md:pb-12">
      <CategoryChips
        categories={CATEGORIES}
        active={activeCategory}
        onSelect={handleSelectCategory}
      />

      <div className="px-3 sm:px-6 pt-3 space-y-8">
        {loadingCatalog ? (
          <VideoGridSkeleton count={8} />
        ) : activeCategory === 'Shorts' ? (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Flame className="w-5 h-5" />
              <h2 className="text-xl font-bold">Shorts</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {shorts.map((s) => (
                <ShortCard key={s.id} short={s} />
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* Continue watching strip */}
            {continueWatching.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[17px] font-bold flex items-center gap-2">
                    <Play className="w-4 h-4 fill-current" />
                    Continue watching
                  </h2>
                  <Link
                    to="/history"
                    className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] inline-flex items-center gap-0.5"
                  >
                    History <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6">
                  {continueWatching.map((v) => (
                    <VideoCard key={`cw-${v.id}`} video={v} progressPercent={progressMap.get(v.id)} />
                  ))}
                </div>
              </section>
            )}

            {/* Main video grid — first row */}
            {firstRow.length > 0 ? (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-x-4 gap-y-8">
                {firstRow.map((v) => (
                  <VideoCard key={v.id} video={v} progressPercent={progressMap.get(v.id)} />
                ))}
              </section>
            ) : (
              <div className="py-16 text-center space-y-2">
                <p className="text-lg font-bold">No videos in {activeCategory} yet</p>
                <p className="text-sm text-[var(--text-secondary)]">
                  Try another category or upload a new video to TraTube.
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('All')}
                  className="mt-3 px-4 h-9 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold"
                >
                  Show all videos
                </button>
              </div>
            )}

            {/* Shorts vertical shelf */}
            {activeCategory === 'All' && shorts.length > 0 && (
              <section className="py-2">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[19px] font-bold flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] flex items-center justify-center">
                      <Flame className="w-4 h-4 fill-current" />
                    </span>
                    Shorts
                  </h2>
                  <Link
                    to="/shorts"
                    className="px-3.5 h-8 rounded-full border border-[var(--border)] hover:bg-[var(--bg-chip)] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    View all <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="flex lg:grid lg:grid-cols-6 gap-4 overflow-x-auto no-scrollbar pb-1">
                  {shorts.map((s) => (
                    <ShortCard key={s.id} short={s} />
                  ))}
                </div>
              </section>
            )}

            {/* Recommended remaining grid */}
            {remainingRows.length > 0 && (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-x-4 gap-y-8">
                {remainingRows.map((v) => (
                  <VideoCard key={v.id} video={v} progressPercent={progressMap.get(v.id)} />
                ))}
              </section>
            )}

            {/* Live YouTube trending when user configures API key */}
            {activeCategory === 'All' && youtubeApiKey && (
              <section className="pt-4 border-t border-[var(--border)]">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[19px] font-bold flex items-center gap-2">
                    <PlaySquare className="w-5 h-5" />
                    Live from YouTube
                  </h2>
                  <Link to="/settings" className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)]">
                    Manage API
                  </Link>
                </div>
                {ytError ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{ytError}</p>
                ) : ytTrending.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-x-4 gap-y-8">
                    {ytTrending.map((v) => (
                      <VideoCard key={v.id} video={v} />
                    ))}
                  </div>
                ) : (
                  <VideoGridSkeleton count={4} />
                )}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};
