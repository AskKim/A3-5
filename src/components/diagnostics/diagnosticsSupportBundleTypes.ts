/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The troubleshooting pack parameter type.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useDiagnosticsSupportBundle.ts` so the types own their imports.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { DiagnosticsAndSupportPanelProps } from './diagnosticsTypes';

export interface DiagnosticsSupportBundleParams {
  snapshot: DiagnosticsAndSupportPanelProps['snapshot'];
  deviceCapability: DiagnosticsAndSupportPanelProps['deviceCapability'];
  onHydrateSnapshotForExport: DiagnosticsAndSupportPanelProps['onHydrateSnapshotForExport'];
  keeperAction: string;
  actionLock: ReturnType<typeof useAsyncSubmitLock>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
}
