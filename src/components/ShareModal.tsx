import React, { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDuration } from '../lib/format';

export const ShareModal: React.FC = () => {
  const { shareModalTarget, closeShareModal, showToast } = useApp();
  const [startAtCurrent, setStartAtCurrent] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!shareModalTarget) return null;

  const t = Math.floor(shareModalTarget.currentTime || 0);
  const baseUrl = `${window.location.origin}/watch/${encodeURIComponent(shareModalTarget.videoId)}`;
  const shareUrl = startAtCurrent && t > 0 ? `${baseUrl}?t=${t}` : baseUrl;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Link copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Select the link and copy manually');
    }
  };

  const nativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({ title: shareModalTarget.title, url: shareUrl });
      closeShareModal();
    } catch {
      // cancelled
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="w-full max-w-[440px] rounded-2xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base">Share</h3>
          <button
            type="button"
            onClick={closeShareModal}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm font-medium line-clamp-1 mb-3 text-[var(--text-secondary)]">
          {shareModalTarget.title}
        </p>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-chip)] p-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 bg-transparent outline-none text-xs sm:text-sm px-2 tabular-nums"
          />
          <button
            type="button"
            onClick={() => void copy()}
            className="px-4 h-9 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-[var(--accent-hover)]"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {t > 0 && (
          <label className="mt-4 flex items-center gap-2.5 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={startAtCurrent}
              onChange={(e) => setStartAtCurrent(e.target.checked)}
              className="w-4 h-4 accent-[#0F0F0F] dark:accent-white"
            />
            <span>Start at {formatDuration(t)}</span>
          </label>
        )}

        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <button
            type="button"
            onClick={() => void nativeShare()}
            className="mt-4 w-full h-10 rounded-full border border-[var(--border)] hover:bg-[var(--bg-chip)] text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" /> Share via device apps
          </button>
        )}
      </div>
    </div>
  );
};
