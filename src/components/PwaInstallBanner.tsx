/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The offer to install the app on your device, and the one place that remembers you said no.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `PwaInstallBanner` — the shell's install offer, one line below `sm` and the full sentence at `sm`
 * and up. Both widths share the same copy, the same two controls and one persisted dismissal flag
 * (`pedigree.installOffer.dismissed.v1`), so a keeper who dismissed the bar on a phone does not meet
 * it again in another shape.
 *
 * It stays deliberately free of `DialogShell` and `PWAInstallButton`: the shell chunk that mounts it
 * sits on the boot ceiling, so the bar renders plain buttons and two icons instead of pulling the
 * iOS guide dialog into the first paint. A storage failure (private browsing, quota) shows the
 * offer again next launch; it never throws at boot.
 */
import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { isDesktopTauriShell } from '@engine/bridge/desktopBridgeAdapter';

const INSTALL_OFFER_DISMISSED_KEY = 'pedigree.installOffer.dismissed.v1';

const INSTALL_HINT =
  'Add The Free Pedigree Project to your home screen for airplane-mode access and elevated storage lock.';
const IOS_INSTALL_HINT =
  'Tap Share, then Add to Home Screen in Safari, so your offline database stays immune to 7-day tab cleanup.';

/** True when this browser already dismissed the install offer, or when storage cannot be read. */
export function isInstallOfferDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(INSTALL_OFFER_DISMISSED_KEY) === '1';
  } catch {
    // Storage is unavailable (private browsing, a WebView): show the offer rather than fail boot.
    return false;
  }
}

/** Remembers the dismissal, so the offer does not return in another shape. */
export function rememberInstallOfferDismissed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INSTALL_OFFER_DISMISSED_KEY, '1');
  } catch {
    // Private browsing or a full quota: the offer returns next launch instead of throwing.
  }
}

export interface PwaInstallBannerProps {
  /** Whether the shell's platform rule says the offer is due; the dismissal is read here. */
  visible: boolean;
  /** iOS offers no programmatic install, so the phone bar names the Share route instead. */
  isIos: boolean;
  /** False on iOS and on browsers that already used their prompt; the offer then only informs. */
  canPromptInstall: boolean;
  /** Opens the browser's install prompt. */
  onInstall: () => void;
}

export function PwaInstallBanner({
  visible,
  isIos,
  canPromptInstall,
  onInstall,
}: PwaInstallBannerProps) {
  const [dismissed, setDismissed] = useState(isInstallOfferDismissed);
  // The Tauri desktop shell is an installed app: the web install offer is a dead end there.
  if (isDesktopTauriShell() || !visible || dismissed) return null;

  const dismiss = () => {
    rememberInstallOfferDismissed();
    setDismissed(true);
  };
  const hint = isIos ? IOS_INSTALL_HINT : INSTALL_HINT;

  return (
    <>
      {/* Phone: one line, 44 px touch targets from the shell rule in `src/index.css`. */}
      <div className="sm:hidden flex items-center gap-2 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-2.5 py-1 text-xs">
        <Download className="w-4 h-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        {canPromptInstall ? (
          <button
            type="button"
            onClick={onInstall}
            title={hint}
            className="flex-1 min-w-0 rounded-lg text-left text-[11px] font-semibold text-[var(--workspace-ink)] truncate"
          >
            Install app for offline use
          </button>
        ) : (
          <span className="flex-1 min-w-0 truncate text-[11px]" title={hint}>
            {isIos ? 'Share → Add to Home Screen' : 'Menu → Install app'}
          </span>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install offer"
          title="Dismiss install offer"
          className="shrink-0 rounded-lg px-1.5 text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* `sm` and up: the full sentence, unchanged in wording, with the same two controls. */}
      <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-4 py-2.5 text-xs">
        <span className="text-[var(--workspace-muted)]">
          {isIos ? (
            <>
              <strong className="text-[var(--workspace-ink)]">Protect Local Herd Data:</strong> Tap{' '}
              <strong>Share</strong> &rarr; <strong>Add to Home Screen</strong> on iOS Safari so your
              offline workspace database stays immune to 7-day tab cleanup.
            </>
          ) : (
            <>
              <strong className="text-[var(--workspace-ink)]">Install Offline Workspace PWA:</strong>{' '}
              Add The Free Pedigree Project to your Home Screen / Desktop for airplane-mode access and
              elevated storage lock.
            </>
          )}
        </span>
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {canPromptInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
            >
              Install App
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="px-2 text-[11px] text-[var(--workspace-muted)] underline"
          >
            Dismiss
          </button>
        </div>
      </div>
    </>
  );
}
