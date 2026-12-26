/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Install probes, the platform bridge and the Android APK releases link for Settings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSettingsViewDerived` so the settings view hook does not pull in the platform
 * bridge and install hooks. Returns the same fields and the same handler as before.
 */

import { useMemo, useState } from 'react';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  MANUAL_OFFLINE_LINK_MESSAGE,
  useConnectivityStatus,
  usePWAInstall,
} from '../../app/ports/storageProtection';
import {
  ANDROID_APK_RELEASES_URL,
  detectSmartInstallEnvironment,
} from './settingsSyncTypes';

export function useSettingsInstallEnvironment() {
  const [externalLinkNotice, setExternalLinkNotice] = useState<string | null>(null);

  const platformBridge = usePlatformBridge();
  const isOnline = useConnectivityStatus().navigatorOnline;
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePWAInstall();
  const smartInstallEnv = useMemo(
    () =>
      detectSmartInstallEnvironment(
        isInstalled,
        isIos,
        platformBridge.getCapabilities().hasNativeBridge
      ),
    [isInstalled, isIos, platformBridge]
  );

  const openAndroidReleases = () => {
    if (!isOnline) {
      setExternalLinkNotice(MANUAL_OFFLINE_LINK_MESSAGE);
      return;
    }
    setExternalLinkNotice(null);
    if (!platformBridge.openExternalUrl?.(ANDROID_APK_RELEASES_URL) && typeof window !== 'undefined') {
      window.open(ANDROID_APK_RELEASES_URL, '_blank', 'noopener,noreferrer');
    }
  };

  return {
    platformBridge,
    smartInstallEnv,
    canPromptInstall,
    isInstalled,
    isIos,
    promptInstall,
    externalLinkNotice,
    openAndroidReleases,
  };
}
