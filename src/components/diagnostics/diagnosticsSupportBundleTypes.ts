/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The support bundle parameter type and the mailto link builder for the built bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useDiagnosticsSupportBundle.ts` so the types and the mail draft link own their imports.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { DiagnosticsAndSupportPanelProps } from './diagnosticsTypes';
import type { DiagnosticSummary } from '../../app/ports/diagnostics';
import { buildSupportMailtoHref } from '../../domain/supportBundleText';

export interface DiagnosticsSupportBundleParams {
  snapshot: DiagnosticsAndSupportPanelProps['snapshot'];
  deviceCapability: DiagnosticsAndSupportPanelProps['deviceCapability'];
  onHydrateSnapshotForExport: DiagnosticsAndSupportPanelProps['onHydrateSnapshotForExport'];
  recipientEmail: string;
  keeperAction: string;
  actionLock: ReturnType<typeof useAsyncSubmitLock>;
  setRecipientEmailError: Dispatch<SetStateAction<string | null>>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
}

export interface DiagnosticsSupportMailMeta {
  filename: string;
  summary: DiagnosticSummary;
  includedData: boolean;
  includedPhotos: boolean;
}

/** Build the prefilled mail draft link for the last built support bundle, or null when none exists. */
export function buildSupportBundleMailtoHref(
  recipientEmail: string,
  meta: DiagnosticsSupportMailMeta | null
): string | null {
  return meta
    ? buildSupportMailtoHref({
        recipientEmail,
        ...meta,
      })
    : null;
}
