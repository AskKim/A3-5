/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The support text and log helpers — retry and retention settings, the support email field, downloading or copying the log text and JSON, and the copied notice timer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useDiagnosticsBindings.ts` so the support-log concern owns its own imports.
 * Behaviour and every returned state name are unchanged.
 */
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  getDiagnosticsPort,
  type LogRetentionDays,
} from '../../app/ports/diagnostics';
import {
  validateLogRetentionDaysOverride,
  validateSupportRecipientEmail,
} from '../../domain/developmentGuardrails';
import type { DiagnosticsAndSupportPanelProps } from './diagnosticsTypes';
import { useDiagnosticsLogTransfer } from './useDiagnosticsLogTransfer';

export interface DiagnosticsSupportLogParams {
  snapshot: DiagnosticsAndSupportPanelProps['snapshot'];
  setConfig: Dispatch<ReturnType<ReturnType<typeof getDiagnosticsPort>['getDiagnosticConfig']>>;
  setFeedback: Dispatch<SetStateAction<string | null>>;
  refreshDiagnostics: () => Promise<void>;
  onLogsDownloaded: () => void;
}

export function useDiagnosticsSupportLogActions(
  snapshot: DiagnosticsSupportLogParams['snapshot'],
  setConfig: DiagnosticsSupportLogParams['setConfig'],
  setFeedback: DiagnosticsSupportLogParams['setFeedback'],
  refreshDiagnostics: DiagnosticsSupportLogParams['refreshDiagnostics'],
  onLogsDownloaded: DiagnosticsSupportLogParams['onLogsDownloaded']
) {
  const [keeperAction, setKeeperAction] = useState('');
  const [recipientEmail, setRecipientEmail] = useState(
    () => getDiagnosticsPort().getDiagnosticConfig().supportEmail
  );
  const [recipientEmailError, setRecipientEmailError] = useState<string | null>(null);
  const actionLock = useAsyncSubmitLock();
  const busyAction = actionLock.isSubmitting;
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [manualCopyBox, setManualCopyBox] = useState<{
    target: 'support';
    label: string;
    text: string;
  } | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const handleToggleVerbose = (enabled: boolean) => {
    const next = getDiagnosticsPort().updateDiagnosticConfig({ verboseEnabled: enabled });
    setConfig(next);
    getDiagnosticsPort().logDiagnosticEvent({
      level: 'info',
      category: 'lifecycle',
      message: `Verbose diagnostic logging ${enabled ? 'enabled' : 'paused (errors/crashes still recorded)'}`,
    });
  };

  const handleRetentionChange = (days: LogRetentionDays) => {
    const validated = validateLogRetentionDaysOverride(days);
    if (!validated.ok) return;
    const next = getDiagnosticsPort().updateDiagnosticConfig({ retentionDays: validated.days });
    setConfig(next);
    void refreshDiagnostics();
  };

  const handleSupportEmailChange = (email: string) => {
    setRecipientEmail(email);
    const check = validateSupportRecipientEmail(email);
    setRecipientEmailError(check.ok ? null : check.error);
    // Persist the address the user was given, so the draft is addressed next time too. An empty
    // field is a valid state and keeps the draft unaddressed.
    if (check.ok) {
      setConfig(getDiagnosticsPort().updateDiagnosticConfig({ supportEmail: email }));
    }
  };

  const { handleDownloadLogsTxt, handleDownloadLogsJson, handleCopySupportText } =
    useDiagnosticsLogTransfer(
      snapshot,
      actionLock,
      keeperAction,
      copiedTimerRef,
      setCopiedSummary,
      setManualCopyBox,
      setFeedback,
      onLogsDownloaded
    );

  return {
    actionLock,
    busyAction,
    keeperAction,
    setKeeperAction,
    recipientEmail,
    setRecipientEmail,
    recipientEmailError,
    setRecipientEmailError,
    copiedSummary,
    setCopiedSummary,
    copiedTimerRef,
    manualCopyBox,
    setManualCopyBox,
    handleToggleVerbose,
    handleRetentionChange,
    handleSupportEmailChange,
    handleDownloadLogsTxt,
    handleDownloadLogsJson,
    handleCopySupportText,
  };
}
