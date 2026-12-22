import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Download, History, ListVideo, Plus, Smartphone, ThumbsUp, Trash2, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeDate, initialsOf } from '../lib/format';
import { VideoCard } from '../components/VideoCard';
import type { VideoItem } from '../types';

interface LibraryPageProps {
  mode: 'library' | 'history' | 'liked' | 'playlists';
}

export const LibraryPage: React.FC<LibraryPageProps> = ({ mode }) => {
  const {
    user,
    profile,
    allVideos,
    history,
    downloads,
    reactions,
    playlists,
    removeHistoryItem,
    clearHistory,
    createPlaylist,
    openAuthModal,
    ytLikedVideos,
    isAppInstalled,
    triggerInstallApp,
  } = useApp();

  const [newPlName, setNewPlName] = useState('');
  const [creating, setCreating] = useState(false);

  const historyItems = history
    .map((h) => ({ entry: h, video: allVideos.find((v) => v.id === h.video_id) }))
    .filter((x): x is { entry: typeof history[0]; video: VideoItem } => Boolean(x.video));

  const likedVideos = allVideos.filter((v) => reactions[v.id] === 'like');

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    await createPlaylist(newPlName);
    setNewPlName('');
    setCreating(false);
  };

  if (mode === 'history') {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <History className="w-6 h-6" /> Watch history
          </h1>
          {historyItems.length > 0 && (
            <button
              type="button"
              onClick={() => void clearHistory()}
              className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Clear all history
            </button>
          )}
        </div>

        {historyItems.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <History className="w-12 h-12 mx-auto text-[var(--text-secondary)]" />
            <p className="font-bold text-lg">Your watch history is empty</p>
            <p className="text-sm text-[var(--text-secondary)]">
              Videos you watch will show up here with automatic resume points.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {historyItems.map(({ entry, video }) => {
              const pct = entry.duration_sec > 0 ? Math.min(100, (entry.progress_sec / entry.duration_sec) * 100) : 0;
              return (
                <div key={entry.video_id} className="relative flex flex-col gap-1">
                  <VideoCard video={video} layout="row" progressPercent={pct} />
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] sm:pl-[336px] md:pl-[376px]">
                    <span>Watched {formatRelativeDate(entry.watched_at)}</span>
                    <button
                      type="button"
                      onClick={() => void removeHistoryItem(entry.video_id)}
                      className="hover:text-[var(--text)] font-medium"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'liked') {
    const combined = [...likedVideos, ...ytLikedVideos.filter((y) => !likedVideos.some((l) => l.id === y.id))];

    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <ThumbsUp className="w-6 h-6" /> Liked videos
            <span className="text-base font-normal text-[var(--text-secondary)]">({combined.length})</span>
          </h1>
          {!user && (
            <button
              type="button"
              onClick={() => openAuthModal('Sign in or Login with YouTube to sync your likes across devices.')}
              className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-xs font-semibold"
            >
              Sync with account
            </button>
          )}
        </div>
        {combined.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-16 text-center">
            No liked videos yet. Tap the thumbs-up button on any video to save it here immediately.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {combined.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'playlists') {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold">Playlists</h1>
          <button
            type="button"
            onClick={() => setCreating((c) => !c)}
            className="px-4 h-9 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New playlist
          </button>
        </div>

        {creating && (
          <form onSubmit={handleCreatePlaylist} className="mb-6 flex gap-2 max-w-md">
            <input
              type="text"
              value={newPlName}
              onChange={(e) => setNewPlName(e.target.value)}
              placeholder="Playlist title"
              autoFocus
              className="flex-1 h-10 px-4 rounded-full bg-[var(--bg-chip)] outline-none text-sm"
            />
            <button
              type="submit"
              disabled={!newPlName.trim()}
              className="px-5 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold disabled:opacity-40"
            >
              Create
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {playlists.map((pl) => {
            const firstVideo = allVideos.find((v) => v.id === pl.video_ids[0]);
            return (
              <Link
                key={pl.id}
                to={`/playlist/${pl.id}`}
                className="group flex flex-col gap-2.5"
              >
                <div className="relative aspect-video rounded-xl overflow-hidden bg-[var(--bg-chip)] flex items-center justify-center">
                  {firstVideo ? (
                    <img
                      src={firstVideo.thumbnail_url}
                      alt={pl.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                    />
                  ) : (
                    <ListVideo className="w-10 h-10 text-[var(--text-secondary)]" />
                  )}
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-xs font-semibold">
                    {pl.video_ids.length} videos
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-[15px] truncate">{pl.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)] capitalize">
                    {pl.user_id === 'guest' ? 'Saved on this device' : pl.visibility}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  // Library ("You") hub — instant guest access
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-bold text-2xl flex items-center justify-center overflow-hidden shrink-0">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
          ) : user ? (
            initialsOf(profile?.display_name || user.email || 'U')
          ) : (
            <User className="w-8 h-8" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-extrabold truncate">
            {user ? profile?.display_name || 'TraTube User' : 'Guest Viewer'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {user
              ? profile?.handle
              : 'All likes, playlists, comments, and downloads work immediately on this device.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="px-5 h-9 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold"
              >
                Login with YouTube / Google / Email
              </button>
            )}
            {!isAppInstalled && (
              <button
                type="button"
                onClick={() => void triggerInstallApp()}
                className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Smartphone className="w-4 h-4" /> Install App
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Downloads preview */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Download className="w-5 h-5" /> Downloads
          </h2>
          <Link to="/downloads" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text)]">
            View all ({downloads.length})
          </Link>
        </div>
        {downloads.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No downloads yet — tap Download on any video to save the MP4 or WebM file.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {downloads.slice(0, 4).map((d) => (
              <Link
                key={d.video_id}
                to={`/watch/${encodeURIComponent(d.video_id)}`}
                className="group flex flex-col gap-2"
              >
                <div className="aspect-video rounded-xl overflow-hidden bg-[var(--bg-chip)]">
                  <img
                    src={d.thumbnail_url}
                    alt={d.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                  />
                </div>
                <div>
                  <p className="font-semibold text-sm line-clamp-1">{d.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{d.quality}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* History preview */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <History className="w-5 h-5" /> History
          </h2>
          <Link to="/history" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text)]">
            View all
          </Link>
        </div>
        {historyItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {historyItems.slice(0, 4).map(({ entry, video }) => (
              <VideoCard
                key={entry.video_id}
                video={video}
                progressPercent={entry.duration_sec > 0 ? (entry.progress_sec / entry.duration_sec) * 100 : undefined}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">No watch history yet.</p>
        )}
      </section>

      {/* Playlists quick links */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ListVideo className="w-5 h-5" /> Playlists
          </h2>
          <Link to="/playlists" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text)]">
            Manage
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {playlists.slice(0, 6).map((pl) => (
            <Link
              key={pl.id}
              to={`/playlist/${pl.id}`}
              className="flex items-center gap-3 p-4 rounded-2xl border border-[var(--border)] hover:bg-[var(--bg-chip)] transition-colors"
            >
              <Clock className="w-5 h-5 shrink-0 text-[var(--text-secondary)]" />
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{pl.name}</p>
                <p className="text-xs text-[var(--text-secondary)]">{pl.video_ids.length} videos</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
