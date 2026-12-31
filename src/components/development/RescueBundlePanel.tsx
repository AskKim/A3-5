/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Thin host wrapper for the Rescue Bundle card and backup link.
 * PART 2 — FOR AI / DEVELOPERS: Delegates UI to `@askkim/pwa-diagnostics/RescueBundlePanel` while
 * supplying the host's read-only zip collector, direct blob download, byte formatter, and module
 * gate. Kept as a local stub target for `MODULE_MOUNTED_PANELS['rescue-bundle']`.
 */

import { useCallback } from 'react';
import {
  RescueBundleLink as PluginRescueBundleLink,
  RescueBundlePanel as PluginRescueBundlePanel,
} from '@askkim/pwa-diagnostics/RescueBundlePanel';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { collectRescueBundle } from '../../app/ports/rescueBundle';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { downloadBlobDirect } from '@utils/webFileActions';
import { runningShellBuildInfo } from '@utils/staleShell';
import type { RescueBundleSourceProps } from './RescueBundlePanelPluginProps';

function useAssembleAndDownload({
  snapshot,
  storageStatus = null,
  engineName = null,
}: RescueBundleSourceProps) {
  return useCallback(async () => {
    const buildInfo = { ...runningShellBuildInfo(), appVersion: CURRENT_APP_VERSION };
    const built = await collectRescueBundle({ snapshot, storageStatus, engineName, buildInfo });
    // Direct blob download: no OPFS /tmp staging write while the bundle is handed over.
    await downloadBlobDirect(
      built.filename,
      new Blob([built.bytes.slice() as unknown as BlobPart], { type: 'application/zip' })
    );
    return {
      ...built,
      summary: {
        ...built.summary,
        items: built.summary.items.map((item) => ({
          ...item,
          reason: item.reason ?? undefined,
        })),
      },
    };
  }, [snapshot, storageStatus, engineName]);
}

export function RescueBundlePanel(props: RescueBundleSourceProps) {
  const assembleAndDownload = useAssembleAndDownload(props);
  return (
    <PluginRescueBundlePanel
      assembleAndDownload={assembleAndDownload}
      formatByteSize={formatByteSizePure}
    />
  );
}

export function RescueBundleLink(props: RescueBundleSourceProps) {
  const assembleAndDownload = useAssembleAndDownload(props);
  return (
    <PluginRescueBundleLink
      assembleAndDownload={assembleAndDownload}
      formatByteSize={formatByteSizePure}
      isEnabled={isModulePanelOn('rescue-bundle')}
    />
  );
}
