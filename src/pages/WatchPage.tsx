import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  BellRing,
  Bookmark,
  Download,
  ExternalLink,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  extractYouTubeId,
  formatDuration,
  formatExactNumber,
  formatFullDate,
  formatRelativeDate,
  formatViews,
  initialsOf,
} from '../lib/format';
import { VideoPlayer, type VideoPlayerHandle } from '../components/VideoPlayer';
import { VideoCard } from '../components/VideoCard';
import { CommentsSection } from '../components/CommentsSection';
import { WatchSkeleton } from '../components/Skeletons';
import type { VideoItem } from '../types';

export const WatchPage: React.FC = () => {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const playerRef = useRef<VideoPlayerHandle>(null);

  const {
    allVideos,
    videos,
    loadingCatalog,
    getVideo,
    getChannel,
    subscriptions,
    toggleSubscribe,
    getVideoReaction,
    toggleReaction,
    openSaveModal,
    openShareModal,
    openDownloadModal,
    history,
    recordWatchProgress,
    incrementView,
    registerExternalVideos,
  } = useApp();

  const [theater, setTheater] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [recFilter, setRecFilter] = useState<'all' | 'channel' | 'category'>('all');

  const decodedId = decodeURIComponent(id);
  const existingVideo = getVideo(decodedId);

  // Support direct /watch/yt-<YOUTUBE_ID> deep links even before search
  const fallbackYouTubeVideo = useMemo<VideoItem | undefined>(() => {
    if (existingVideo) return undefined;
    if (!decodedId.startsWith('yt-')) return undefined;
    const ytId = extractYouTubeId(decodedId.slice(3));
    if (!ytId) return undefined;
    return {
      id: `yt-${ytId}`,
      channel_id: 'yt-external',
      title: `YouTube Video (${ytId})`,
      description: 'Streaming directly via YouTube embed player.',
      category: 'YouTube',
      tags: ['youtube'],
      is_short: false,
      thumbnail_url: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      video_url_hd: '',
      youtube_video_id: ytId,
      duration_sec: 0,
      view_base_count: 0,
      like_base_count: 0,
      dislike_base_count: 0,
      chapters: [],
      captions: [],
      published_at: new Date().toISOString(),
      visibility: 'public',
      source: 'youtube',
      channel: {
        id: 'yt-external',
        handle: '@YouTube',
        name: 'YouTube',
        avatar_color: '#0f0f0f',
        description: 'Embedded from YouTube.',
        verified: true,
        subscriber_base_count: 0,
        location: 'YouTube',
        joined_at: new Date().toISOString(),
      },
    };
  }, [existingVideo, decodedId]);

  useEffect(() => {
    if (fallbackYouTubeVideo) registerExternalVideos([fallbackYouTubeVideo]);
  }, [fallbackYouTubeVideo, registerExternalVideos]);

  const video = existingVideo || fallbackYouTubeVideo;
  const channel = video?.channel || (video ? getChannel(video.channel_id) : undefined);

  useEffect(() => {
    setDescExpanded(false);
    setRecFilter('all');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (video) {
      document.title = `${video.title} — TraTube`;
    }
    return () => {
      document.title = 'TraTube';
    };
  }, [video?.id, video?.title]);

  const initialTime = useMemo(() => {
    const tParam = Number(searchParams.get('t'));
    if (Number.isFinite(tParam) && tParam > 0) return tParam;
    if (!video) return 0;
    const h = history.find((e) => e.video_id === video.id);
    if (!h || h.duration_sec <= 0) return 0;
    return h.progress_sec / h.duration_sec < 0.94 ? h.progress_sec : 0;
  }, [searchParams, video, history]);

  const relatedAll = useMemo(() => {
    if (!video) return [];
    const candidates = allVideos.filter((v) => v.id !== video.id && !v.is_short);
    return candidates.sort((a, b) => {
      const aScore =
        (a.category === video.category ? 3 : 0) +
        (a.channel_id === video.channel_id ? 2 : 0) +
        (a.tags.some((t) => video.tags.includes(t)) ? 1 : 0);
      const bScore =
        (b.category === video.category ? 3 : 0) +
        (b.channel_id === video.channel_id ? 2 : 0) +
        (b.tags.some((t) => video.tags.includes(t)) ? 1 : 0);
      return bScore - aScore || b.view_base_count - a.view_base_count;
    });
  }, [allVideos, video]);

  const filteredRelated = useMemo(() => {
    if (!video) return [];
    if (recFilter === 'channel') return relatedAll.filter((v) => v.channel_id === video.channel_id);
    if (recFilter === 'category') return relatedAll.filter((v) => v.category === video.category);
    return relatedAll;
  }, [relatedAll, recFilter, video]);

  if (loadingCatalog && !video) return <WatchSkeleton />;

  if (!video) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="text-2xl font-bold">This video isn&apos;t available</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          It may have been removed or the link may be incorrect.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-5 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const reaction = getVideoReaction(video.id);
  const isSubscribed = channel ? subscriptions.has(channel.id) : false;
  const nextVideo = relatedAll[0] || videos.find((v) => v.id !== video.id);

  const recommendedPanel = (
    <aside className={theater ? 'w-full' : 'w-full lg:w-[380px] xl:w-[402px] shrink-0'}>
      <div className="flex items-center gap-2 mb-4 overflow-x-auto no-scrollbar">
        {[
          { id: 'all' as const, label: 'All' },
          ...(channel ? [{ id: 'channel' as const, label: `From ${channel.name}` }] : []),
          { id: 'category' as const, label: video.category },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setRecFilter(chip.id)}
            className={`shrink-0 px-3 h-8 rounded-lg text-[13px] font-medium transition-colors ${
              recFilter === chip.id
                ? 'bg-[var(--chip-active-bg)] text-[var(--chip-active-fg)]'
                : 'bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {(filteredRelated.length ? filteredRelated : relatedAll).slice(0, 12).map((rv) => (
          <VideoCard key={rv.id} video={rv} layout="compact" />
        ))}
      </div>
    </aside>
  );

  return (
    <div className="pb-24 md:pb-12">
      {/* Theater mode spans full width above metadata */}
      {theater && (
        <div className="w-full bg-black">
          <div className="max-w-[1680px] mx-auto">
            <VideoPlayer
              ref={playerRef}
              video={video}
              nextVideo={nextVideo}
              initialTime={initialTime}
              theater
              onToggleTheater={() => setTheater(false)}
              onPlayNext={nextVideo ? () => navigate(`/watch/${encodeURIComponent(nextVideo.id)}`) : undefined}
              onStarted={() => incrementView(video.id)}
              onProgress={(cur, dur) => void recordWatchProgress(video.id, cur, dur)}
            />
          </div>
        </div>
      )}

      <div className="max-w-[1680px] mx-auto px-0 md:px-6 pt-0 md:pt-5 flex flex-col lg:flex-row gap-6">
        {/* Main primary column */}
        <div className="flex-1 min-w-0">
          {!theater && (
            <VideoPlayer
              ref={playerRef}
              video={video}
              nextVideo={nextVideo}
              initialTime={initialTime}
              theater={false}
              onToggleTheater={() => setTheater(true)}
              onPlayNext={nextVideo ? () => navigate(`/watch/${encodeURIComponent(nextVideo.id)}`) : undefined}
              onStarted={() => incrementView(video.id)}
              onProgress={(cur, dur) => void recordWatchProgress(video.id, cur, dur)}
            />
          )}

          <div className="px-4 md:px-0 mt-3.5">
            <h1 className="text-[19px] sm:text-[21px] font-bold leading-snug tracking-[-0.01em]">
              {video.title}
            </h1>

            {/* Channel & actions row */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-3">
              {/* Channel + Subscribe */}
              <div className="flex items-center justify-between sm:justify-start gap-3">
                {channel && (
                  <Link
                    to={channel.id.startsWith('yt-') ? '#' : `/channel/${encodeURIComponent(channel.handle)}`}
                    className="flex items-center gap-3 min-w-0"
                  >
                    <span
                      className="w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center overflow-hidden shrink-0"
                      style={{ backgroundColor: channel.avatar_color }}
                    >
                      {channel.avatar_url ? (
                        <img src={channel.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        initialsOf(channel.name)
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-[15px] flex items-center gap-1 truncate">
                        <span className="truncate">{channel.name}</span>
                        {channel.verified && <BadgeCheck className="w-4 h-4 shrink-0" />}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                        {channel.subscriber_base_count > 0
                          ? `${formatViews(channel.subscriber_base_count)} subscribers`
                          : 'YouTube Channel'}
                      </p>
                    </div>
                  </Link>
                )}

                {channel && (
                  <button
                    type="button"
                    onClick={() => void toggleSubscribe(channel.id)}
                    className={`ml-1 sm:ml-3 h-9 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                      isSubscribed
                        ? 'bg-[var(--bg-chip)] text-[var(--text)] hover:bg-[var(--bg-chip-hover)]'
                        : 'bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] hover:opacity-90'
                    }`}
                  >
                    {isSubscribed ? (
                      <>
                        <BellRing className="w-4 h-4" />
                        <span>Subscribed</span>
                      </>
                    ) : (
                      <span>Subscribe</span>
                    )}
                  </button>
                )}
              </div>

              {/* Action buttons: Like/Dislike, Share, Save */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                <div className="inline-flex items-center h-9 rounded-full bg-[var(--bg-chip)] overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleReaction(video.id, 'like')}
                    className={`h-full px-3.5 inline-flex items-center gap-2 text-sm font-semibold hover:bg-[var(--bg-chip-hover)] transition-colors ${
                      reaction === 'like' ? 'text-[var(--text)]' : ''
                    }`}
                    aria-label="Like video"
                    aria-pressed={reaction === 'like'}
                  >
                    <ThumbsUp className={`w-[18px] h-[18px] ${reaction === 'like' ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{formatViews(video.like_base_count)}</span>
                  </button>
                  <span className="w-px h-5 bg-[var(--border)]" />
                  <button
                    type="button"
                    onClick={() => void toggleReaction(video.id, 'dislike')}
                    className="h-full px-3 inline-flex items-center justify-center hover:bg-[var(--bg-chip-hover)] transition-colors"
                    aria-label="Dislike video"
                    aria-pressed={reaction === 'dislike'}
                  >
                    <ThumbsDown className={`w-[18px] h-[18px] ${reaction === 'dislike' ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openShareModal({
                      videoId: video.id,
                      title: video.title,
                      currentTime: playerRef.current?.getCurrentTime() || 0,
                    })
                  }
                  className="h-9 px-4 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-2 shrink-0"
                >
                  <Share2 className="w-[17px] h-[17px]" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={() => openSaveModal(video.id)}
                  className="h-9 px-4 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-2 shrink-0"
                >
                  <Bookmark className="w-[17px] h-[17px]" />
                  <span>Save</span>
                </button>

                <button
                  type="button"
                  onClick={() => openDownloadModal(video)}
                  className="h-9 px-4 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] hover:opacity-90 text-sm font-semibold inline-flex items-center gap-2 shrink-0"
                >
                  <Download className="w-[17px] h-[17px]" />
                  <span>Download</span>
                </button>

                {video.youtube_video_id && (
                  <a
                    href={`https://www.youtube.com/watch?v=${video.youtube_video_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="h-9 px-3.5 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>YouTube</span>
                  </a>
                )}
              </div>
            </div>

            {/* Expandable description box */}
            <div
              onClick={() => !descExpanded && setDescExpanded(true)}
              className={`mt-4 rounded-xl bg-[var(--bg-chip)] p-3.5 text-[14px] leading-relaxed ${
                !descExpanded ? 'cursor-pointer hover:bg-[var(--bg-chip-hover)] transition-colors' : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-[13px] mb-1">
                <span className="tabular-nums">
                  {descExpanded
                    ? `${formatExactNumber(video.view_base_count)} views`
                    : `${formatViews(video.view_base_count)} views`}
                </span>
                <span>·</span>
                <span>
                  {descExpanded ? formatFullDate(video.published_at) : formatRelativeDate(video.published_at)}
                </span>
                {video.tags.slice(0, 3).map((t) => (
                  <Link
                    key={t}
                    to={`/results?search_query=${encodeURIComponent(t)}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                  >
                    #{t.replace(/\s+/g, '')}
                  </Link>
                ))}
              </div>

              <p className={`whitespace-pre-wrap break-words ${descExpanded ? '' : 'line-clamp-2'}`}>
                {video.description || 'No description provided.'}
              </p>

              {/* Clickable Chapters */}
              {descExpanded && video.chapters?.length > 0 && !video.youtube_video_id && (
                <div className="mt-4 pt-3 border-t border-[var(--border)]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                    Chapters
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {video.chapters.map((ch) => (
                      <button
                        key={ch.time}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playerRef.current?.seekTo(ch.time);
                        }}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-left text-sm"
                      >
                        <span className="px-1.5 py-0.5 rounded bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-xs font-bold tabular-nums">
                          {formatDuration(ch.time)}
                        </span>
                        <span className="truncate font-medium">{ch.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDescExpanded((v) => !v);
                }}
                className="mt-2 text-sm font-bold hover:opacity-75"
              >
                {descExpanded ? 'Show less' : '...more'}
              </button>
            </div>

            {/* Mobile: collapsible comments teaser right above Recommended */}
            <div className="lg:hidden">
              <CommentsSection
                videoId={video.id}
                isYouTube={Boolean(video.youtube_video_id)}
                mobileCollapsible
              />
              <div className="mt-5">{recommendedPanel}</div>
            </div>

            {/* Desktop: full comments directly under description */}
            <div className="hidden lg:block">
              <CommentsSection videoId={video.id} isYouTube={Boolean(video.youtube_video_id)} />
            </div>
          </div>
        </div>

        {/* Desktop right-hand Recommended sidebar */}
        <div className="hidden lg:block">{recommendedPanel}</div>
      </div>
    </div>
  );
};
