/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The button that offers to install the app on your device, and the banner that tells you when you are offline.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-App PWA Install Prompt (`PWAInstallButton`) & Offline Mode Banner (`OfflineIndicator`).
 */

import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';
import { useInstallPromptPort } from '../app/ports/installPrompt';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import {
  ANDROID_INSTALL_PROMPT_LINE,
  IPHONE_INSTALL_LINE,
  InstallTapNotice,
} from './InstallTapNotice';

export function PWAInstallButton({
  variant = 'header',
}: {
  variant?: 'header' | 'card';
}) {
  const { canPromptInstall, isInstalled, isIos, promptInstall } = useInstallPromptPort();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [tapLine, setTapLine] = useState<string | null>(null);
  const iosDialogRef = useAccessibleDialog({
    isOpen: showIOSGuide,
    onClose: () => setShowIOSGuide(false),
  });

  if (isInstalled || isDesktopTauriShell()) {
    return null;
  }

  if (canPromptInstall) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setTapLine(ANDROID_INSTALL_PROMPT_LINE);
            void promptInstall();
          }}
          title={ANDROID_INSTALL_PROMPT_LINE}
          className={
            variant === 'header'
              ? 'min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0'
              : 'min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-1.5 whitespace-nowrap'
          }
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Install app
        </button>
        {tapLine && <InstallTapNotice line={tapLine} onDismiss={() => setTapLine(null)} />}
      </>
    );
  }

  if (isIos) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'header'
              ? 'min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0'
              : 'min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap'
          }
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          Install app on iPhone / iPad
        </button>

        {showIOSGuide && (
          <DialogShell
            dialogRef={iosDialogRef}
            ariaLabel="Install app on iPhone / iPad"
            className="fixed inset-0 kb-overlay z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center"
          >
            <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-xl">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-[var(--workspace-ink)]">
                  Install app on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[var(--workspace-muted)] leading-relaxed">
                {IPHONE_INSTALL_LINE}
              </p>
              <ol className="text-xs text-[var(--workspace-muted)] space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  Tap the <strong className="text-[var(--workspace-ink)]">Share</strong> button in the
                  Safari toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-[var(--workspace-ink)]">Add to Home Screen</strong>.
                </li>
                <li>
                  Open it from the Home Screen icon. It works offline and helps Safari keep your
                  herd.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </DialogShell>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const { isOnline } = useInstallPromptPort();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-[var(--workspace-terracotta)]/50 bg-[var(--workspace-surface)]/95 backdrop-blur-sm px-3 py-2 text-xs font-medium text-[var(--workspace-ink)] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
      <span>Offline Mode — Local SQLite database active</span>
    </div>
  );
}
