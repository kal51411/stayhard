import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleAction}
          className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install Mobile App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center justify-between transition-colors"
        >
          <span>Install Stayhard on Phone / Desktop</span>
          <Smartphone className="w-4 h-4 shrink-0" />
        </button>
      )}

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          >
            <div className="w-full sm:max-w-md bg-[#11141A] border border-white/[0.1] rounded-t-3xl sm:rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="install-guide-title"
                  className="font-display text-base font-semibold text-white"
                >
                  Install Stayhard on Your Phone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside leading-relaxed">
                  <li>
                    Open your deployed Vercel link in <strong>Safari</strong>.
                  </li>
                  <li>
                    Tap the <strong>Share</strong> icon at the bottom of Safari.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                    <strong>Add</strong>.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside leading-relaxed">
                  <li>
                    Open your deployed Vercel URL in <strong>Chrome</strong> on Android.
                  </li>
                  <li>
                    Tap the <strong>three-dot menu (⋮)</strong> in the top right.
                  </li>
                  <li>
                    Tap <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong> to install Stayhard like a native
                    app with offline access.
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#161A22] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-white"
              >
                Got It
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
