import React from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TraTubeLogo } from './TraTubeLogo';

export const InstallAppModal: React.FC = () => {
  const { installModalOpen, closeInstallModal, canInstallApp, isAppInstalled, triggerInstallApp } = useApp();

  if (!installModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="relative w-full max-w-[400px] rounded-2xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl p-6 space-y-4">
        <button
          type="button"
          onClick={closeInstallModal}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)]"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center gap-2 pt-1">
          <TraTubeLogo />
          <h3 className="text-xl font-bold mt-2">Install TraTube App</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Install TraTube straight to your phone or desktop home screen and use it like a native app.
          </p>
        </div>

        {isAppInstalled ? (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>TraTube is already installed on this device.</span>
          </div>
        ) : canInstallApp ? (
          <button
            type="button"
            onClick={() => void triggerInstallApp()}
            className="w-full h-11 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> Install now
          </button>
        ) : (
          <div className="space-y-3 text-sm rounded-xl bg-[var(--bg-chip)] p-4">
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-bold">On Android / Desktop (Chrome / Edge)</p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Open the browser menu (⋮) and tap <strong>&ldquo;Install app&rdquo;</strong> or{' '}
                  <strong>&ldquo;Add to Home screen&rdquo;</strong>.
                </p>
              </div>
            </div>
            <div className="h-px bg-[var(--border)]" />
            <div className="flex items-start gap-3">
              <Share className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-bold">On iPhone / iPad (Safari)</p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Tap the <strong>Share</strong> button, then choose <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
