import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Download,
  MessageSquare,
  Pause,
  Play,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatViews, initialsOf } from '../lib/format';
import { CommentsSection } from '../components/CommentsSection';

export const ShortsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    shorts,
    getChannel,
    subscriptions,
    toggleSubscribe,
    getVideoReaction,
    toggleReaction,
    openShareModal,
    openDownloadModal,
    incrementView,
  } = useApp();

  const startIndex = id ? Math.max(0, shorts.findIndex((s) => s.id === id)) : 0;
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [muted, setMuted] = useState(true);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [commentDrawerId, setCommentDrawerId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const idx = id ? shorts.findIndex((s) => s.id === id) : 0;
    if (idx >= 0) {
      setActiveIndex(idx);
      const el = containerRef.current?.children[idx] as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    }
  }, [id, shorts]);

  useEffect(() => {
    videoRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx === activeIndex && !pausedMap[shorts[idx]?.id]) {
        el.play().catch(() => {});
        if (shorts[idx]) incrementView(shorts[idx].id);
      } else {
        el.pause();
      }
    });
    const active = shorts[activeIndex];
    if (active && id !== active.id) {
      navigate(`/shorts/${active.id}`, { replace: true });
    }
  }, [activeIndex, pausedMap, shorts, incrementView, id, navigate]);

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(shorts.length - 1, nextIdx));
    setActiveIndex(clamped);
    setProgress(0);
    const el = containerRef.current?.children[clamped] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        goTo(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        goTo(activeIndex - 1);
      } else if (e.key === 'm') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (shorts.length === 0) {
    return (
      <div className="p-16 text-center text-[var(--text-secondary)]">
        No Shorts available yet. Upload a vertical video in Create!
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-56px-56px)] md:h-[calc(100vh-56px)] w-full overflow-hidden bg-[var(--bg)]">
      <div
        ref={containerRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const idx = Math.round(el.scrollTop / el.clientHeight);
          if (idx !== activeIndex && idx >= 0 && idx < shorts.length) {
            setActiveIndex(idx);
            setProgress(0);
          }
        }}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
      >
        {shorts.map((short, idx) => {
          const channel = short.channel || getChannel(short.channel_id);
          const reaction = getVideoReaction(short.id);
          const isSub = channel ? subscriptions.has(channel.id) : false;
          const isPaused = Boolean(pausedMap[short.id]);

          return (
            <div
              key={short.id}
              className="snap-start h-full w-full flex items-center justify-center md:py-4 relative"
            >
              <div className="relative h-full w-full md:w-auto md:aspect-[9/16] md:rounded-2xl overflow-hidden bg-black shadow-2xl">
                {short.youtube_video_id ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${short.youtube_video_id}?rel=0&modestbranding=1`}
                    title={short.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el;
                    }}
                    poster={short.thumbnail_url}
                    loop
                    muted={muted}
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() =>
                      setPausedMap((prev) => ({ ...prev, [short.id]: !prev[short.id] }))
                    }
                    onTimeUpdate={(e) => {
                      if (idx === activeIndex && e.currentTarget.duration > 0) {
                        setProgress((e.currentTarget.currentTime / e.currentTarget.duration) * 100);
                      }
                    }}
                  >
                    <source src={short.video_url_hd} type="video/mp4" />
                    {short.video_url_webm && <source src={short.video_url_webm} type="video/webm" />}
                  </video>
                )}

                {/* Top sound control */}
                {!short.youtube_video_id && (
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPausedMap((prev) => ({ ...prev, [short.id]: !prev[short.id] }));
                      }}
                      className="pointer-events-auto w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70"
                      aria-label={isPaused ? 'Play' : 'Pause'}
                    >
                      {isPaused ? <Play className="w-4 h-4 fill-white ml-0.5" /> : <Pause className="w-4 h-4 fill-white" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMuted((m) => !m);
                      }}
                      className="pointer-events-auto w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>
                )}

                {/* Bottom metadata overlay */}
                <div className="absolute inset-x-0 bottom-0 pt-20 pb-4 px-4 pr-16 bg-gradient-to-t from-black/85 via-black/35 to-transparent text-white pointer-events-none">
                  {channel && (
                    <div className="flex items-center gap-2.5 mb-2 pointer-events-auto">
                      <Link
                        to={`/channel/${encodeURIComponent(channel.handle)}`}
                        className="flex items-center gap-2"
                      >
                        <span
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center border border-white/30"
                          style={{ backgroundColor: channel.avatar_color }}
                        >
                          {initialsOf(channel.name)}
                        </span>
                        <span className="font-bold text-sm flex items-center gap-1">
                          {channel.handle}
                          {channel.verified && <BadgeCheck className="w-3.5 h-3.5" />}
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void toggleSubscribe(channel.id)}
                        className={`h-7 px-3 rounded-full text-xs font-bold transition-colors ${
                          isSub
                            ? 'bg-white/25 text-white backdrop-blur-sm'
                            : 'bg-white text-[#0F0F0F] hover:bg-white/90'
                        }`}
                      >
                        {isSub ? 'Subscribed' : 'Subscribe'}
                      </button>
                    </div>
                  )}
                  <p className="text-[14px] font-medium leading-snug line-clamp-2">{short.title}</p>
                </div>

                {/* Right-side vertical actions (overlay on mobile, anchored inside frame cleanly) */}
                <div className="absolute right-2.5 bottom-16 flex flex-col items-center gap-4 text-white">
                  <button
                    type="button"
                    onClick={() => void toggleReaction(short.id, 'like')}
                    className="flex flex-col items-center gap-1"
                    aria-label="Like Short"
                  >
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm ${
                        reaction === 'like' ? 'bg-white text-[#0F0F0F]' : 'bg-black/45 text-white hover:bg-black/65'
                      }`}
                    >
                      <ThumbsUp className={`w-5 h-5 ${reaction === 'like' ? 'fill-current' : ''}`} />
                    </span>
                    <span className="text-[11px] font-semibold tabular-nums drop-shadow">
                      {formatViews(short.like_base_count)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleReaction(short.id, 'dislike')}
                    className="flex flex-col items-center gap-1"
                    aria-label="Dislike Short"
                  >
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-sm ${
                        reaction === 'dislike' ? 'bg-white text-[#0F0F0F]' : 'bg-black/45 text-white hover:bg-black/65'
                      }`}
                    >
                      <ThumbsDown className={`w-5 h-5 ${reaction === 'dislike' ? 'fill-current' : ''}`} />
                    </span>
                    <span className="text-[11px] font-semibold drop-shadow">Dislike</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCommentDrawerId(short.id)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Comments"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-sm flex items-center justify-center">
                      <MessageSquare className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold drop-shadow">Comments</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openShareModal({ videoId: short.id, title: short.title })}
                    className="flex flex-col items-center gap-1"
                    aria-label="Share"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-sm flex items-center justify-center">
                      <Share2 className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold drop-shadow">Share</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDownloadModal(short)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Download Short"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-sm flex items-center justify-center">
                      <Download className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold drop-shadow">Download</span>
                  </button>
                </div>

                {/* Thin progress bar at bottom */}
                {idx === activeIndex && !short.youtube_video_id && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                    <div className="h-full bg-white transition-[width] duration-150" style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop up/down step arrows */}
      <div className="hidden md:flex flex-col gap-3 absolute right-6 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          disabled={activeIndex === 0}
          className="w-12 h-12 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] border border-[var(--border)] flex items-center justify-center disabled:opacity-35 shadow"
          aria-label="Previous Short"
        >
          <ChevronUp className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          disabled={activeIndex >= shorts.length - 1}
          className="w-12 h-12 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] border border-[var(--border)] flex items-center justify-center disabled:opacity-35 shadow"
          aria-label="Next Short"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
      </div>

      {/* Comments slide-over drawer */}
      {commentDrawerId && (
        <div className="fixed inset-0 z-[80] flex justify-end bg-black/50" onClick={() => setCommentDrawerId(null)}>
          <div
            className="w-full max-w-md h-full bg-[var(--bg)] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
              <h3 className="font-bold text-base">Comments</h3>
              <button
                type="button"
                onClick={() => setCommentDrawerId(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
                aria-label="Close comments"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-8">
              <CommentsSection videoId={commentDrawerId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
