/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The troubleshooting pack builder — include options, heavy-bundle and quota warnings, and the built pack share or save.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useDiagnosticsBindings.ts` so the support-bundle concern owns its own imports.
 * Behaviour and every returned state name are unchanged.
 */
import { useMemo, useState } from 'react';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { getHeavyZipExportGate } from '../../domain/deviceCapability';
import {
  DiagnosticQuotaPreflightResult,
  isQuotaExceededError,
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';
import { runningShellBuildInfo } from '@utils/staleShell';
import {
  downloadBinaryFile,
  shareBinaryFileOrDownload,
} from '@utils/webFileActions';
import type { DiagnosticsSupportBundleParams } from './diagnosticsSupportBundleTypes';

export type { DiagnosticsSupportBundleParams } from './diagnosticsSupportBundleTypes';

export function useDiagnosticsSupportBundle(
  snapshot: DiagnosticsSupportBundleParams['snapshot'],
  deviceCapability: DiagnosticsSupportBundleParams['deviceCapability'],
  onHydrateSnapshotForExport: DiagnosticsSupportBundleParams['onHydrateSnapshotForExport'],
  keeperAction: DiagnosticsSupportBundleParams['keeperAction'],
  actionLock: DiagnosticsSupportBundleParams['actionLock'],
  setFeedback: DiagnosticsSupportBundleParams['setFeedback']
) {
  const [includeDataInBundle, setIncludeDataInBundle] = useState(false);
  const [includePhotosInBundle, setIncludePhotosInBundle] = useState(false);
  const [quotaWarningGate, setQuotaWarningGate] = useState<{
    preflight: DiagnosticQuotaPreflightResult;
    attemptShare: boolean;
  } | null>(null);
  const [pendingHeavyBundleAttemptShare, setPendingHeavyBundleAttemptShare] = useState<
    boolean | null
  >(null);

  const totalPhotoBytes = useMemo(
    () => (snapshot.animalPhotos ?? []).reduce((sum, p) => sum + (p.storedBytes || 0), 0),
    [snapshot.animalPhotos]
  );

  const heavyBundleGate = deviceCapability
    ? getHeavyZipExportGate(deviceCapability.assessment, deviceCapability.browserCompatibility)
    : { requiresConfirmation: false, title: '', body: '', advice: '' };

  const handleBuildBundle = async (
    attemptShare: boolean,
    skipCaution = false,
    skipQuotaWarning = false
  ) => {
    const hasEmbeddedPhotos =
      includeDataInBundle && includePhotosInBundle && (snapshot.animalPhotos ?? []).length > 0;
    if (!skipCaution && hasEmbeddedPhotos && heavyBundleGate.requiresConfirmation) {
      setPendingHeavyBundleAttemptShare(attemptShare);
      return;
    }
    setPendingHeavyBundleAttemptShare(null);
    await actionLock.runLocked(async () => {
      setFeedback(null);
      setQuotaWarningGate(null);
      try {
        const estimatedBundleBytes =
          256 * 1024 +
          (includeDataInBundle ? snapshot.animals.length * 1024 : 0) +
          (hasEmbeddedPhotos ? totalPhotoBytes : 0);

        const quotaPreflight = await verifyStorageQuotaForDiagnosticAction({
          operation: 'support_bundle_zip',
          operationLabel: hasEmbeddedPhotos
            ? 'Troubleshooting Pack + Photos (.ZIP)'
            : includeDataInBundle
              ? 'Troubleshooting Pack + Records (.ZIP)'
              : 'Troubleshooting Pack (.ZIP)',
          estimatedRequiredBytes: estimatedBundleBytes,
          requiresOpfsPreferred: true,
        });

        if (!quotaPreflight.allowed) {
          setFeedback(`${quotaPreflight.headline} — ${quotaPreflight.detail}`);
          return;
        }
        if (quotaPreflight.requiresConfirmation && !skipQuotaWarning) {
          setQuotaWarningGate({ preflight: quotaPreflight, attemptShare });
          return;
        }

        const list = await getDiagnosticsPort().listDiagnosticLogs();
        const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
        const bundleSnapshot =
          includeDataInBundle && includePhotosInBundle && onHydrateSnapshotForExport
            ? await onHydrateSnapshotForExport(snapshot)
            : snapshot;
        const built = await getDiagnosticsPort().buildSupportBundleZipOffThread({
          entries: list,
          summary: sum,
          snapshot: bundleSnapshot,
          keeperAction,
          includeData: includeDataInBundle,
          includePhotos: includePhotosInBundle,
          buildInfo: runningShellBuildInfo(),
        });

      if (attemptShare) {
        const mode = await shareBinaryFileOrDownload({
          filename: built.filename,
          bytes: built.bytes,
          mimeType: 'application/zip',
          title: 'Pedigree Troubleshooting Pack',
          text: `Includes ${built.logCount} diagnostic logs${
            built.includedData
              ? ` and ${built.animalCount} animal records${
                  built.includedPhotos ? ` (${built.photoCount} photos)` : ' (photos omitted)'
                }`
              : ''
          }.`,
        });

        setFeedback(
          mode === 'cancelled'
            ? 'Share sheet canceled — no file was saved.'
            : mode === 'shared'
              ? `Opened Share Sheet with ${built.filename} (${formatByteSizePure(
                  built.bytes.byteLength
                )}).`
              : `Saved ${built.filename} (${formatByteSizePure(built.bytes.byteLength)}).`
        );
      } else {
        await downloadBinaryFile(built.filename, built.bytes, 'application/zip');
        setFeedback(
          `Saved ${built.filename} (${formatByteSizePure(built.bytes.byteLength)} — ${
            built.logCount
          } logs${built.includedData ? `, ${built.animalCount} animals` : ''}).`
        );
      }
    } catch (err) {
      getDiagnosticsPort().logDiagnosticEvent({
        level: 'error',
        category: isQuotaExceededError(err) ? 'storage' : 'storage',
        message: isQuotaExceededError(err)
          ? 'Browser storage quota exceeded while building the troubleshooting pack archive'
          : 'Failed to create the troubleshooting pack archive',
        error: err,
      });
      setFeedback(
        isQuotaExceededError(err)
          ? 'Browser storage quota exceeded while staging the .ZIP archive. Untick photos or use the smaller self-check report.'
          : err instanceof Error
            ? err.message
            : 'Could not build the troubleshooting pack. Try unticking photos if memory is low.'
      );
    }
    });
  };

  return {
    includeDataInBundle,
    setIncludeDataInBundle,
    includePhotosInBundle,
    setIncludePhotosInBundle,
    pendingHeavyBundleAttemptShare,
    setPendingHeavyBundleAttemptShare,
    quotaWarningGate,
    setQuotaWarningGate,
    heavyBundleGate,
    totalPhotoBytes,
    handleBuildBundle,
  };
}

