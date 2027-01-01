/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The offer to install the app on your device, and the one place that remembers you said no.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `PwaInstallBanner` — the shell's install offer, one line below `sm` and the full line at `sm`
 * and up. Both widths share the same copy, the same two controls and one persisted dismissal flag
 * (`pedigree.installOffer.dismissed.v1`), so a keeper who dismissed the bar on a phone does not meet
 * it again in another shape.
 *
 * Tapping either button replaces the bar with the in-flow tap note under the header, so only one
 * install panel shows at a time and the sticky header is never covered. The note stays in the DOM
 * after the browser prompt closes. On iPhone the bar names Share → Add to Home Screen; on Android
 * without a prompt it names the menu route and tapping that shows the browser-menu line.
 *
 * It stays deliberately free of `DialogShell` and `PWAInstallButton`: the shell chunk that mounts it
 * sits on the boot ceiling, so the bar renders plain buttons and two icons instead of pulling the
 * iOS guide dialog into the first paint. A storage failure (private browsing, quota) shows the
 * offer again next launch; it never throws at boot.
 */
import { useState } from 'react';
import { getSafeLocalStorage } from '../app/ports/storageProbes';
import {
  ANDROID_INSTALL_MENU_LINE,
  ANDROID_INSTALL_PROMPT_LINE,
  IPHONE_INSTALL_LINE,
  InstallTapNotice,
} from './InstallTapNotice';

const INSTALL_OFFER_DISMISSED_KEY = 'pedigree.installOffer.dismissed.v1';

/** True when this browser already dismissed the install offer, or when storage cannot be read. */
export function isInstallOfferDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  const ls = getSafeLocalStorage();
  if (!ls) return false;
  try {
    return ls.getItem(INSTALL_OFFER_DISMISSED_KEY) === '1';
  } catch {
    // Storage is unavailable (private browsing, a WebView): show the offer rather than fail boot.
    return false;
  }
}

/** Remembers the dismissal, so the offer does not return in another shape. */
export function rememberInstallOfferDismissed(): void {
  if (typeof window === 'undefined') return;
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(INSTALL_OFFER_DISMISSED_KEY, '1');
  } catch {
    // Private browsing or a full quota: the offer returns next launch instead of throwing.
  }
}

interface PwaInstallBannerProps {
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
  const [tapLine, setTapLine] = useState<string | null>(null);
  // The Tauri desktop shell is an installed app: the web install offer is a dead end there.
  // Inline Tauri detection (same globals the engine adapter checks): importing the adapter
  // here split it into an unlisted boot chunk once this banner went lazy.
  const inTauriShell =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __TAURI__?: unknown; __TAURI_INTERNALS__?: unknown }).__TAURI__ ||
      (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
  if (inTauriShell || !visible || dismissed) return null;

  const dismiss = () => {
    rememberInstallOfferDismissed();
    setDismissed(true);
  };
  const hint = isIos
    ? IPHONE_INSTALL_LINE
    : canPromptInstall
      ? ANDROID_INSTALL_PROMPT_LINE
      : ANDROID_INSTALL_MENU_LINE;

  if (tapLine) {
    return <InstallTapNotice line={tapLine} onDismiss={() => setTapLine(null)} />;
  }

  return (
    <>
      {/* Phone: informative Alpha-style bar — why installing helps records, kept short. */}
      <div className="t sm:hidden bg-(--workspace-surface) border border-(--workspace-border) rounded-xl px-3 py-2 text-xs">
        <div className="space-y-1">
          <p className="text-[11px] leading-snug text-(--workspace-ink)">
            <strong>Install the app for your records.</strong> Browsers can clear site data;
            installed, this browser is likelier to keep your herd, and it works offline. Still keep backups.
          </p>
          <div className="flex items-center gap-3">
            {canPromptInstall ? (
              <button type="button" onClick={() => { setTapLine(ANDROID_INSTALL_PROMPT_LINE); onInstall(); }} title={hint} className="min-h-11 px-2.5 truncate rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold">Install app</button>
            ) : isIos ? (
              <button type="button" onClick={() => setTapLine(IPHONE_INSTALL_LINE)} title={hint} className="min-h-11 px-2.5 truncate rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold">Share → Add to Home Screen</button>
            ) : (
              <button type="button" onClick={() => setTapLine(ANDROID_INSTALL_MENU_LINE)} title={hint} className="min-h-11 px-2.5 truncate rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold">Menu → Install app</button>
            )}
            <button type="button" aria-label="Dismiss install offer" onClick={dismiss} className="min-h-11 px-1 text-[11px] text-(--workspace-muted) underline">Dismiss</button>
          </div>
        </div>
      </div>

      {/* `sm` and up: the full line, with the same two controls. */}
      <div className="t hidden sm:flex flex-wrap items-center justify-between gap-2 bg-(--workspace-surface) border border-(--workspace-border) rounded-xl px-4 py-2.5 text-xs">
        {isIos && !canPromptInstall ? (
          <button type="button" onClick={() => setTapLine(IPHONE_INSTALL_LINE)} title={hint} className="min-h-11 text-left text-(--workspace-muted) underline">{hint}</button>
        ) : (
          <span className="text-(--workspace-muted)">{hint}</span>
        )}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {canPromptInstall && (
            <button
              type="button"
              onClick={() => {
                setTapLine(ANDROID_INSTALL_PROMPT_LINE);
                onInstall();
              }}
              className="h-11 min-w-11 px-3 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold"
            >
              Install app
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss install offer"
            onClick={dismiss}
            className="h-11 min-w-11 px-2 text-[11px] text-(--workspace-muted) underline"
          >
            Dismiss
          </button>
        </div>
      </div>
    </>
  );
}
