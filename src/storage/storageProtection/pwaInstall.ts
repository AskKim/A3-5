/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Detects iPhone and Android browsers, checks whether the app is installed, and runs the install prompt button.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * PWA install state: iOS and Android browser detection, the install-reminder rule, standalone
 * detection and the install-prompt React hook. Split unchanged out of `storageProtection.ts`, which
 * re-exports every public symbol.
 */

import { useCallback, useEffect, useState } from 'react';
import { logDiagnosticEvent } from '../crashLogger';
import { isWrappedNativeContainer } from './platformBridge';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/** True for iOS/iPadOS browsers, including iPadOS masquerading as macOS. */
export function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const hasMsStream =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { MSStream?: unknown }).MSStream);
  const ua = navigator.userAgent || '';
  const isTraditionalIos = /iPad|iPhone|iPod/.test(ua) && !hasMsStream;
  const uaDataPlatform =
    (navigator as unknown as { userAgentData?: { platform?: string } }).userAgentData?.platform ?? '';
  const isMacPlatform = uaDataPlatform === 'macOS' || /Macintosh/i.test(ua);
  const isIpadOsDesktopUa =
    isMacPlatform && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  return isTraditionalIos || isIpadOsDesktopUa;
}

/** True for an Android browser with a menu install path, excluding WebViews and in-app browsers. */
export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (!/android/i.test(ua)) return false;
  if (/;\s*wv\)/i.test(ua)) return false;
  return !/\b(FBAN|FBAV|FB_IAB|Instagram|Line|MicroMessenger|Twitter|Snapchat|TikTok|BytedanceWebview|Pinterest)\b/i.test(
    ua
  );
}

/** True when the shell should show the install reminder; Android with no prompt still gets the menu route. */
export function shouldShowInstallReminder(
  hasNativeBridge: boolean,
  isInstalled: boolean,
  canPromptInstall: boolean,
  isIos: boolean,
  isAndroid = isAndroidBrowser()
): boolean {
  return !hasNativeBridge && !isInstalled && (canPromptInstall || isIos || isAndroid);
}

/** True when running as an installed standalone PWA. */
export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const legacyStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (legacyStandalone) return true;
  try {
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(display-mode: standalone)').matches;
    }
  } catch {
    // Ignore unsupported matchMedia in legacy WebViews
  }
  return false;
}

/** Install prompt lifecycle for the PWA install button. */
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(isStandalonePwa);
  const [isIos] = useState<boolean>(isIosBrowser);

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    const onMqChange = (e: MediaQueryListEvent) => setIsInstalled(e.matches);
    let usingLegacyListener = false;

    try {
      if (typeof window.matchMedia === 'function') {
        mq = window.matchMedia('(display-mode: standalone)');
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', onMqChange);
        } else if (typeof mq.addListener === 'function') {
          mq.addListener(onMqChange);
          usingLegacyListener = true;
          logDiagnosticEvent({
            level: 'info',
            category: 'runtime',
            message: 'Used legacy MediaQueryList.addListener fallback',
          });
        }
      }
    } catch (err) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: 'matchMedia listener unavailable',
        error: err,
      });
      mq = null;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      try {
        if (mq) {
          if (!usingLegacyListener && typeof mq.removeEventListener === 'function') {
            mq.removeEventListener('change', onMqChange);
          } else if (typeof mq.removeListener === 'function') {
            mq.removeListener(onMqChange);
          }
        }
      } catch {
        // Ignore cleanup failure
      }
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      // The browser can refuse or withdraw the prompt; callers must get a value, not a stray rejection.
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    canPromptInstall: !isWrappedNativeContainer() && Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIos,
    promptInstall,
  };
}
