import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ListVideo, Play, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VideoCard } from '../components/VideoCard';
import type { VideoItem } from '../types';

export const PlaylistPage: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { playlists, allVideos, toggleVideoInPlaylist, deletePlaylist } = useApp();

  const playlist = playlists.find((p) => p.id === id || p.slug === id);

  if (!playlist) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <ListVideo className="w-12 h-12 mx-auto text-[var(--text-secondary)]" />
        <h1 className="text-2xl font-bold">Playlist not found</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sign in or select another playlist from your library.
        </p>
        <Link
          to="/playlists"
          className="inline-flex items-center px-5 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold"
        >
          Go to Playlists
        </Link>
      </div>
    );
  }

  const items = playlist.video_ids
    .map((vid) => allVideos.find((v) => v.id === vid))
    .filter((v): v is VideoItem => Boolean(v));

  const cover = items[0]?.thumbnail_url;
  const isDefault = playlist.slug === 'watch-later' || playlist.slug === 'favorites';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12 flex flex-col lg:flex-row gap-6">
      <div className="w-full lg:w-[340px] shrink-0">
        <div className="rounded-2xl bg-[#0F0F0F] text-white p-5 space-y-4 lg:sticky lg:top-20">
          <div className="aspect-video rounded-xl overflow-hidden bg-white/10 flex items-center justify-center">
            {cover ? (
              <img src={cover} alt={playlist.name} className="w-full h-full object-cover" />
            ) : (
              <ListVideo className="w-10 h-10 text-white/50" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">{playlist.name}</h1>
            <p className="text-xs text-white/70 mt-1 capitalize">
              {playlist.visibility} · {items.length} videos
            </p>
            {playlist.description && (
              <p className="text-sm text-white/80 mt-2">{playlist.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items[0] && (
              <Link
                to={`/watch/${encodeURIComponent(items[0].id)}`}
                className="flex-1 h-10 rounded-full bg-white text-[#0F0F0F] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white/90"
              >
                <Play className="w-4 h-4 fill-current" /> Play all
              </Link>
            )}
            {!isDefault && (
              <button
                type="button"
                onClick={async () => {
                  await deletePlaylist(playlist.id);
                  navigate('/playlists');
                }}
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                aria-label="Delete playlist"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-4">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-16 text-center">
            No videos in this playlist yet. Use the Save button on any video to add it here.
          </p>
        ) : (
          items.map((video) => (
            <div key={video.id} className="space-y-1">
              <VideoCard video={video} layout="row" />
              <div className="sm:pl-[336px] md:pl-[376px]">
                <button
                  type="button"
                  onClick={() => void toggleVideoInPlaylist(playlist.id, video.id)}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-red-500"
                >
                  Remove from playlist
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
