import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, Download, ListPlus, MoreVertical, Share2 } from 'lucide-react';
import type { VideoItem } from '../types';
import { formatDuration, formatRelativeDate, formatViews, initialsOf } from '../lib/format';
import { useApp } from '../context/AppContext';

interface VideoCardProps {
  video: VideoItem;
  progressPercent?: number;
  layout?: 'grid' | 'row' | 'compact';
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, progressPercent, layout = 'grid' }) => {
  const { openSaveModal, openShareModal, openDownloadModal } = useApp();
  const [hovering, setHovering] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const hoverTimer = useRef<number | null>(null);

  const canPreview = Boolean(video.video_url_hd || video.video_url_webm) && !video.youtube_video_id;

  const onEnter = () => {
    if (!canPreview) return;
    hoverTimer.current = window.setTimeout(() => setHovering(true), 420);
  };
  const onLeave = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    setHovering(false);
  };

  const watchUrl = `/watch/${encodeURIComponent(video.id)}`;
  const channelUrl = video.channel ? `/channel/${encodeURIComponent(video.channel.handle)}` : '#';

  const thumb = (
    <div
      className={`relative overflow-hidden bg-black/10 dark:bg-white/10 ${
        layout === 'compact'
          ? 'w-40 xl:w-[168px] aspect-video rounded-lg shrink-0'
          : layout === 'row'
          ? 'w-full sm:w-[320px] md:w-[360px] aspect-video rounded-xl shrink-0'
          : 'w-full aspect-video rounded-xl'
      }`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <img
        src={video.thumbnail_url}
        alt={video.title}
        loading="lazy"
        className={`w-full h-full object-cover transition-transform duration-300 ${
          hovering ? 'opacity-0' : 'group-hover:scale-[1.02]'
        }`}
      />
      {hovering && canPreview && (
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        >
          {video.video_url_sd && <source src={video.video_url_sd} type="video/mp4" />}
          {video.video_url_hd && <source src={video.video_url_hd} type="video/mp4" />}
          {video.video_url_webm && <source src={video.video_url_webm} type="video/webm" />}
        </video>
      )}
      {video.duration_sec > 0 && (
        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-white text-[11px] font-semibold tabular-nums leading-none">
          {formatDuration(video.duration_sec)}
        </span>
      )}
      {video.source === 'youtube' && (
        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-bold uppercase tracking-wide">
          YouTube
        </span>
      )}
      {typeof progressPercent === 'number' && progressPercent > 2 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/30">
          <div className="h-full bg-white" style={{ width: `${Math.min(100, progressPercent)}%` }} />
        </div>
      )}
    </div>
  );

  if (layout === 'compact') {
    return (
      <div className="group flex gap-2.5 items-start relative">
        <Link to={watchUrl} className="shrink-0">
          {thumb}
        </Link>
        <div className="min-w-0 flex-1 pr-5">
          <Link to={watchUrl} className="block">
            <h3 className="text-[14px] font-semibold leading-snug line-clamp-2 text-[var(--text)]">
              {video.title}
            </h3>
          </Link>
          <p className="text-[12px] text-[var(--text-secondary)] mt-1 flex items-center gap-1 truncate">
            <span className="truncate">{video.channel?.name || 'TraTube Creator'}</span>
            {video.channel?.verified && <BadgeCheck className="w-3.5 h-3.5 shrink-0" />}
          </p>
          <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
            {formatViews(video.view_base_count)} views · {formatRelativeDate(video.published_at)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="absolute right-0 top-0 w-7 h-7 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[var(--bg-hover)]"
          aria-label="More options"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 top-8 z-30 w-44 rounded-xl bg-[var(--bg)] border border-[var(--border)] shadow-xl py-1 text-sm"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openSaveModal(video.id);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left"
            >
              <ListPlus className="w-4 h-4" /> Save to playlist
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openShareModal({ videoId: video.id, title: video.title });
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openDownloadModal(video);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left"
            >
              <Download className="w-4 h-4" /> Download
            </button>
          </div>
        )}
      </div>
    );
  }

  if (layout === 'row') {
    return (
      <div className="group flex flex-col sm:flex-row gap-3 sm:gap-4 items-start relative">
        <Link to={watchUrl} className="w-full sm:w-auto shrink-0">
          {thumb}
        </Link>
        <div className="min-w-0 flex-1 pr-7">
          <Link to={watchUrl}>
            <h3 className="text-[17px] sm:text-[18px] font-semibold leading-snug line-clamp-2">
              {video.title}
            </h3>
          </Link>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1 tabular-nums">
            {formatViews(video.view_base_count)} views · {formatRelativeDate(video.published_at)}
          </p>
          {video.channel && (
            <Link to={channelUrl} className="inline-flex items-center gap-2 mt-2.5 hover:opacity-80">
              <span
                className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center overflow-hidden shrink-0"
                style={{ backgroundColor: video.channel.avatar_color }}
              >
                {video.channel.avatar_url ? (
                  <img src={video.channel.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  initialsOf(video.channel.name)
                )}
              </span>
              <span className="text-[13px] text-[var(--text-secondary)] flex items-center gap-1">
                {video.channel.name}
                {video.channel.verified && <BadgeCheck className="w-3.5 h-3.5" />}
              </span>
            </Link>
          )}
          <p className="hidden sm:block text-[13px] text-[var(--text-secondary)] mt-2.5 line-clamp-2">
            {video.description}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openSaveModal(video.id)}
          className="absolute right-0 top-0 w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          aria-label="Save video"
          title="Save to playlist"
        >
          <Clock className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="group flex flex-col gap-3 relative">
      <Link to={watchUrl} className="block">
        {thumb}
      </Link>
      <div className="flex gap-3 items-start">
        {video.channel && (
          <Link to={channelUrl} className="shrink-0 mt-0.5" aria-label={video.channel.name}>
            <span
              className="w-9 h-9 rounded-full text-white text-sm font-bold flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: video.channel.avatar_color }}
            >
              {video.channel.avatar_url ? (
                <img src={video.channel.avatar_url} alt={video.channel.name} className="w-full h-full object-cover" />
              ) : (
                initialsOf(video.channel.name)
              )}
            </span>
          </Link>
        )}
        <div className="min-w-0 flex-1 pr-6">
          <Link to={watchUrl} className="block">
            <h3 className="text-[15px] font-semibold leading-snug line-clamp-2 text-[var(--text)]">
              {video.title}
            </h3>
          </Link>
          {video.channel && (
            <Link
              to={channelUrl}
              className="mt-1 inline-flex items-center gap-1 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
            >
              <span className="truncate">{video.channel.name}</span>
              {video.channel.verified && <BadgeCheck className="w-3.5 h-3.5 shrink-0" />}
            </Link>
          )}
          <p className="text-[13px] text-[var(--text-secondary)] tabular-nums leading-snug">
            {formatViews(video.view_base_count)} views · {formatRelativeDate(video.published_at)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="absolute right-0 bottom-auto mt-0.5 w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text)]"
          aria-label="More options"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 top-[calc(56%+36px)] z-30 w-48 rounded-xl bg-[var(--bg)] border border-[var(--border)] shadow-xl py-1.5 text-sm"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openSaveModal(video.id);
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left"
            >
              <ListPlus className="w-4 h-4" /> Save to playlist
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openShareModal({ videoId: video.id, title: video.title });
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left"
            >
              <Share2 className="w-4 h-4" /> Share video
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openDownloadModal(video);
              }}
              className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left"
            >
              <Download className="w-4 h-4" /> Download video
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
