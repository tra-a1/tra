import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { VideoItem } from '../types';
import { formatViews } from '../lib/format';

interface ShortCardProps {
  short: VideoItem;
}

export const ShortCard: React.FC<ShortCardProps> = ({ short }) => {
  const [hovering, setHovering] = useState(false);
  const timer = useRef<number | null>(null);

  return (
    <Link
      to={`/shorts/${encodeURIComponent(short.id)}`}
      className="group flex flex-col gap-2 shrink-0 w-[160px] sm:w-[180px] lg:w-auto"
      onMouseEnter={() => {
        if (!short.youtube_video_id) timer.current = window.setTimeout(() => setHovering(true), 350);
      }}
      onMouseLeave={() => {
        if (timer.current) window.clearTimeout(timer.current);
        setHovering(false);
      }}
    >
      <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-black/15">
        <img
          src={short.thumbnail_url}
          alt={short.title}
          loading="lazy"
          className={`w-full h-full object-cover transition-transform duration-300 ${
            hovering ? 'opacity-0' : 'group-hover:scale-[1.03]'
          }`}
        />
        {hovering && !short.youtube_video_id && (
          <video autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover">
            <source src={short.video_url_hd} type="video/mp4" />
            {short.video_url_webm && <source src={short.video_url_webm} type="video/webm" />}
          </video>
        )}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />
        <span className="absolute bottom-2 left-2.5 text-white text-[12px] font-semibold tabular-nums drop-shadow">
          {formatViews(short.view_base_count)} views
        </span>
      </div>
      <div>
        <h3 className="text-[14px] font-semibold leading-snug line-clamp-2 text-[var(--text)]">
          {short.title}
        </h3>
      </div>
    </Link>
  );
};
