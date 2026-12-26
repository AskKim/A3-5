/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Downloading the support log text or JSON, and copying the support text.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useDiagnosticsSupportLogActions.ts` so the log transfer handlers own their imports.
 */
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  buildErrorLogsJson,
  formatSupportReportText,
} from '../../domain/supportBundleText';
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { runningShellBuildInfo } from '@utils/staleShell';
import { COPY_CONFIRMATION_MS } from '@utils/timingConstants';
import {
  copyTextWithFallback,
  downloadTextFile,
} from '@utils/webFileActions';
import type { DiagnosticsAndSupportPanelProps } from './diagnosticsTypes';

export interface DiagnosticsLogTransferDeps {
  snapshot: DiagnosticsAndSupportPanelProps['snapshot'];
  actionLock: ReturnType<typeof useAsyncSubmitLock>;
  keeperAction: string;
  copiedTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  setCopiedSummary: Dispatch<SetStateAction<boolean>>;
  setManualCopyBox: Dispatch<
    SetStateAction<{ target: 'support'; label: string; text: string } | null>
  >;
  setFeedback: Dispatch<SetStateAction<string | null>>;
  onLogsDownloaded: () => void;
}

export function useDiagnosticsLogTransfer(
  snapshot: DiagnosticsLogTransferDeps['snapshot'],
  actionLock: DiagnosticsLogTransferDeps['actionLock'],
  keeperAction: DiagnosticsLogTransferDeps['keeperAction'],
  copiedTimerRef: DiagnosticsLogTransferDeps['copiedTimerRef'],
  setCopiedSummary: DiagnosticsLogTransferDeps['setCopiedSummary'],
  setManualCopyBox: DiagnosticsLogTransferDeps['setManualCopyBox'],
  setFeedback: DiagnosticsLogTransferDeps['setFeedback'],
  onLogsDownloaded: DiagnosticsLogTransferDeps['onLogsDownloaded']
) {
  const handleDownloadLogsTxt = async () => {
    await actionLock.runLocked(async () => {
      const list = await getDiagnosticsPort().listDiagnosticLogs();
      const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
      const filename = `pedigree-error-logs-${formatTimestampedBackupSlug()}.txt`;
      await downloadTextFile(
        filename,
        formatSupportReportText(
          list,
          sum,
          snapshot,
          undefined,
          runningShellBuildInfo(),
          keeperAction
        ),
        'text/plain'
      );
      onLogsDownloaded();
      setFeedback(`Downloaded ${filename} (${list.length} log entries and app details).`);
    });
  };

  const handleDownloadLogsJson = async () => {
    await actionLock.runLocked(async () => {
      const list = await getDiagnosticsPort().listDiagnosticLogs();
      const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
      const filename = `pedigree-error-logs-${formatTimestampedBackupSlug()}.json`;
      await downloadTextFile(
        filename,
        buildErrorLogsJson(list, sum, snapshot, runningShellBuildInfo(), keeperAction),
        'application/json'
      );
      onLogsDownloaded();
      setFeedback(`Downloaded ${filename} (${list.length} log entries and app details).`);
    });
  };

  const handleCopySupportText = async () => {
    const list = await getDiagnosticsPort().listDiagnosticLogs();
    const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
    const report = formatSupportReportText(
      list.slice(0, 60),
      sum,
      undefined,
      undefined,
      runningShellBuildInfo(),
      keeperAction
    );
    const copyMode = await copyTextWithFallback(report);
    if (copyMode !== 'unsupported') {
      setManualCopyBox(null);
      setCopiedSummary(true);
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedSummary(false);
      }, COPY_CONFIRMATION_MS);
    } else {
      setManualCopyBox({
        target: 'support',
        label: 'Selectable Support Text Report',
        text: report,
      });
      setFeedback(
        'Clipboard access is blocked here — copy from the text box below or use Download Error Logs (.TXT).'
      );
    }
  };

  return {
    handleDownloadLogsTxt,
    handleDownloadLogsJson,
    handleCopySupportText,
  };
}
