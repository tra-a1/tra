import React from 'react';
import { Link } from 'react-router-dom';
import { Download, Smartphone, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeDate } from '../lib/format';

export const DownloadsPage: React.FC = () => {
  const {
    downloads,
    removeDownload,
    clearDownloads,
    isAppInstalled,
    triggerInstallApp,
  } = useApp();

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <Download className="w-6 h-6" /> Downloads
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Videos you downloaded to this device for instant offline playback.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isAppInstalled && (
            <button
              type="button"
              onClick={() => void triggerInstallApp()}
              className="px-4 h-9 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Smartphone className="w-4 h-4" /> Install App
            </button>
          )}
          {downloads.length > 0 && (
            <button
              type="button"
              onClick={clearDownloads}
              className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Clear list
            </button>
          )}
        </div>
      </div>

      {downloads.length === 0 ? (
        <div className="py-20 text-center space-y-3 rounded-2xl border border-dashed border-[var(--border)] px-6">
          <Download className="w-12 h-12 mx-auto text-[var(--text-secondary)]" />
          <p className="font-bold text-lg">No downloaded videos yet</p>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Open any TraTube video and tap <strong>Download</strong> to save the real MP4 or WebM file straight to your device.
          </p>
          <Link
            to="/"
            className="inline-flex items-center px-5 h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold mt-2"
          >
            Browse videos
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {downloads.map((d) => (
            <div
              key={`${d.video_id}-${d.downloaded_at}`}
              className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-2xl border border-[var(--border)]"
            >
              <Link
                to={`/watch/${encodeURIComponent(d.video_id)}`}
                className="w-full sm:w-44 aspect-video rounded-xl overflow-hidden shrink-0 bg-black/10"
              >
                <img src={d.thumbnail_url} alt={d.title} className="w-full h-full object-cover" />
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/watch/${encodeURIComponent(d.video_id)}`}
                  className="font-bold text-base line-clamp-2 hover:underline"
                >
                  {d.title}
                </Link>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {d.quality} · Saved {formatRelativeDate(d.downloaded_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={d.file_url}
                  download
                  className="px-4 h-9 rounded-full bg-[var(--bg-chip)] hover:bg-[var(--bg-chip-hover)] text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Download again
                </a>
                <button
                  type="button"
                  onClick={() => removeDownload(d.video_id)}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-red-500/10 text-[var(--text-secondary)] hover:text-red-500"
                  aria-label="Remove from Downloads list"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
