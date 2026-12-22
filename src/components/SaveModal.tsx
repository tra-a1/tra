import React, { useState } from 'react';
import { Check, Lock, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SaveModal: React.FC = () => {
  const { saveModalVideoId, closeSaveModal, playlists, toggleVideoInPlaylist, createPlaylist } = useApp();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');

  if (!saveModalVideoId) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const pl = await createPlaylist(name, '', visibility);
    if (pl) {
      await toggleVideoInPlaylist(pl.id, saveModalVideoId);
      setName('');
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="w-full max-w-[340px] rounded-2xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]">
          <h3 className="font-bold text-base">Save video to...</h3>
          <button
            type="button"
            onClick={closeSaveModal}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-2 max-h-64 overflow-y-auto">
          {playlists.length === 0 ? (
            <p className="px-5 py-4 text-sm text-[var(--text-secondary)]">
              Create your first playlist below.
            </p>
          ) : (
            playlists.map((pl) => {
              const checked = pl.video_ids.includes(saveModalVideoId);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => void toggleVideoInPlaylist(pl.id, saveModalVideoId)}
                  className="w-full px-5 py-2.5 flex items-center justify-between hover:bg-[var(--bg-hover)] text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                        checked
                          ? 'bg-[#0F0F0F] dark:bg-white border-transparent text-white dark:text-[#0F0F0F]'
                          : 'border-[var(--text-secondary)]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <span className="text-sm font-medium truncate">{pl.name}</span>
                  </div>
                  {pl.visibility === 'private' && (
                    <Lock className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-[var(--border)] p-4">
          {!creating ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="w-full h-10 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> New playlist
            </button>
          ) : (
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Playlist title"
                autoFocus
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-chip)] border border-transparent focus:border-[#0F0F0F] dark:focus:border-white outline-none text-sm"
              />
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'private' | 'public')}
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-chip)] text-sm outline-none"
              >
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="px-3.5 h-9 rounded-full text-sm font-semibold hover:bg-[var(--bg-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="px-4 h-9 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold disabled:opacity-40"
                >
                  Create
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
