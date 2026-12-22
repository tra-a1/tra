import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, HardDrive, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface QualityOption {
  id: 'hd' | 'sd' | 'webm';
  label: string;
  badge: string;
  url: string;
  ext: string;
}

function formatBytes(bytes: number | null): string {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'tratube-video'
  );
}

export const DownloadModal: React.FC = () => {
  const { downloadModalVideo, closeDownloadModal, recordDownload, showToast } = useApp();
  const [selected, setSelected] = useState<'hd' | 'sd' | 'webm'>('hd');
  const [sizes, setSizes] = useState<Record<string, number | null>>({});
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const options: QualityOption[] = downloadModalVideo && !downloadModalVideo.youtube_video_id
    ? [
        ...(downloadModalVideo.video_url_hd
          ? [
              {
                id: 'hd' as const,
                label: downloadModalVideo.is_short ? 'Vertical HD (MP4)' : '540p HD (MP4)',
                badge: 'Best quality',
                url: downloadModalVideo.video_url_hd,
                ext: 'mp4',
              },
            ]
          : []),
        ...(downloadModalVideo.video_url_sd
          ? [
              {
                id: 'sd' as const,
                label: '360p SD (MP4)',
                badge: 'Smaller file',
                url: downloadModalVideo.video_url_sd,
                ext: 'mp4',
              },
            ]
          : []),
        ...(downloadModalVideo.video_url_webm
          ? [
              {
                id: 'webm' as const,
                label: 'WebM (VP9)',
                badge: 'Open codec',
                url: downloadModalVideo.video_url_webm,
                ext: 'webm',
              },
            ]
          : []),
      ]
    : [];

  useEffect(() => {
    setSelected(options[0]?.id || 'hd');
    setDownloadedId(null);
    if (!downloadModalVideo || downloadModalVideo.youtube_video_id) return;
    let active = true;
    options.forEach((opt) => {
      fetch(opt.url, { method: 'HEAD' })
        .then((res) => {
          const len = res.headers.get('content-length');
          if (active) setSizes((prev) => ({ ...prev, [opt.id]: len ? Number(len) : null }));
        })
        .catch(() => {});
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downloadModalVideo?.id]);

  if (!downloadModalVideo) return null;

  const handleDownload = () => {
    const opt = options.find((o) => o.id === selected) || options[0];
    if (!opt) return;
    const filename = `${slugify(downloadModalVideo.title)}-${opt.id}.${opt.ext}`;
    const a = document.createElement('a');
    a.href = opt.url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();

    recordDownload({
      video_id: downloadModalVideo.id,
      title: downloadModalVideo.title,
      quality: opt.label,
      file_url: opt.url,
      thumbnail_url: downloadModalVideo.thumbnail_url,
      downloaded_at: new Date().toISOString(),
    });
    setDownloadedId(opt.id);
    showToast(`Downloading ${opt.label}`);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="w-full max-w-[420px] rounded-2xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Download className="w-4 h-4" /> Download video
          </h3>
          <button
            type="button"
            onClick={closeDownloadModal}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex gap-3 items-center">
            <img
              src={downloadModalVideo.thumbnail_url}
              alt=""
              className="w-24 aspect-video rounded-lg object-cover shrink-0 bg-black/10"
            />
            <div className="min-w-0">
              <p className="font-semibold text-sm line-clamp-2 leading-snug">{downloadModalVideo.title}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                {downloadModalVideo.channel?.name || 'TraTube'}
              </p>
            </div>
          </div>

          {downloadModalVideo.youtube_video_id ? (
            <div className="rounded-xl bg-[var(--bg-chip)] p-4 space-y-3 text-sm">
              <p className="text-[var(--text-secondary)] leading-relaxed">
                This video is streamed directly from YouTube. Use YouTube directly to save it for offline viewing.
              </p>
              <a
                href={`https://www.youtube.com/watch?v=${downloadModalVideo.youtube_video_id}`}
                target="_blank"
                rel="noreferrer"
                className="w-full h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-semibold inline-flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" /> Open on YouTube
              </a>
            </div>
          ) : options.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No downloadable file is available for this video.</p>
          ) : (
            <>
              <div className="space-y-2">
                {options.map((opt) => {
                  const active = selected === opt.id;
                  const sz = formatBytes(sizes[opt.id] ?? null);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelected(opt.id)}
                      className={`w-full px-4 py-3 rounded-xl border flex items-center justify-between text-left transition-colors ${
                        active
                          ? 'border-[#0F0F0F] dark:border-white bg-[var(--bg-chip)]'
                          : 'border-[var(--border)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            active ? 'border-[#0F0F0F] dark:border-white' : 'border-[var(--text-secondary)]'
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-[#0F0F0F] dark:bg-white" />}
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{opt.label}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">{opt.badge}</p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums inline-flex items-center gap-1">
                        {sz && (
                          <>
                            <HardDrive className="w-3 h-3" />
                            {sz}
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {downloadedId && (
                <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 rounded-xl px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Download started and saved to your Downloads page.</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleDownload}
                className="w-full h-11 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90"
              >
                <Download className="w-4 h-4" /> Download now
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
