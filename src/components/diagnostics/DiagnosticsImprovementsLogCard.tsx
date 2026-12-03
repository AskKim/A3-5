/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: App improvements and GitHub-overwrite recovery log.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsImprovementsLogCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
 * a `Pick<DiagnosticsBindings, …>` slice of the panel's bindings and renders only.
 */
import {
  Activity,
  Archive,
  Bug,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HardDrive,
  Image as ImageIcon,
  Mail,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  HealthRepairResult,
  HealthReport,
} from '../../domain/dataHealthCheck';
import {
  formatByteSizePure,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import type {
  ImprovementCategory,
  ImprovementEntry,
  ImprovementProseMap,
  ImprovementRelease,
} from '../../domain/improvementRegistry';
import { WorkspaceSnapshot } from '../../domain/models';
import {
  buildErrorLogsJson,
  buildSupportMailtoHref,
  formatSupportReportText,
} from '../../domain/supportBundle';
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import {
  getDiagnosticsPort,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
  type LogRetentionDays,
} from '../../app/ports/diagnostics';
import { getHeavyZipExportGate } from '../../domain/deviceCapability';
import {
  DESTRUCTIVE_CONFIRM_PHRASES,
  isDestructiveActionConfirmationValid,
  validateLogRetentionDaysOverride,
  validateSupportRecipientEmail,
} from '../../domain/developmentGuardrails';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  checkStorageStatus,
  DiagnosticQuotaPreflightResult,
  isQuotaExceededError,
  StorageProtectionStatus,
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';
import { useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import {
  copyTextWithFallback,
  downloadBinaryFile,
  downloadTextFile,
  shareBinaryFileOrDownload,
} from '../../utils/webFileActions';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';

import type { DiagnosticsBindings } from './useDiagnosticsBindings';

export type DiagnosticsImprovementsLogCardProps = Pick<
  DiagnosticsBindings,
  | 'entries'
  | 'expanded'
  | 'improvementReleaseFilter'
  | 'improvementsFeedback'
  | 'improvementsLogId'
  | 'loadImprovementRegistryModule'
  | 'loadInvariantRationales'
  | 'loadedImprovements'
  | 'loadingImprovementsLog'
  | 'manualCopyBox'
  | 'setImprovementReleaseFilter'
  | 'setImprovementsFeedback'
  | 'setLoadingImprovementsLog'
  | 'setManualCopyBox'
  | 'setShowImprovementsLog'
  | 'showImprovementsLog'
  | 'summary'
>;

export function DiagnosticsImprovementsLogCard(props: DiagnosticsImprovementsLogCardProps) {
  const {
    entries,
    expanded,
    improvementReleaseFilter,
    improvementsFeedback,
    improvementsLogId,
    loadImprovementRegistryModule,
    loadInvariantRationales,
    loadedImprovements,
    loadingImprovementsLog,
    manualCopyBox,
    setImprovementReleaseFilter,
    setImprovementsFeedback,
    setLoadingImprovementsLog,
    setManualCopyBox,
    setShowImprovementsLog,
    showImprovementsLog,
    summary,
  } = props;

  return (
    <>
          {/* App Improvements & GitHub-Overwrite Recovery Log (IMP-011) */}
          <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[var(--workspace-ink)]">
              App Improvements &amp; Recovery Log
              {loadedImprovements ? ` (${loadedImprovements.entries.length})` : ''}
            </div>
            <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
              Download or copy the tracked improvements manifest &amp; restoration playbooks.
            </p>
          </div>
          <button
            type="button"
            aria-expanded={showImprovementsLog}
            aria-controls={improvementsLogId}
            onClick={() => {
              const nextOpen = !showImprovementsLog;
              setShowImprovementsLog(nextOpen);
              if (nextOpen && !loadedImprovements && !loadingImprovementsLog) {
                setLoadingImprovementsLog(true);
                void loadImprovementRegistryModule()
                  .catch((err) => {
                    setImprovementsFeedback(
                      err instanceof Error
                        ? err.message
                        : 'Could not load tracked improvements log.'
                    );
                  })
                  .finally(() => {
                    setLoadingImprovementsLog(false);
                  });
              }
            }}
            className="min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
          >
            {showImprovementsLog ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                Hide Log
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                View Tracked Improvements
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                const { formatImprovementsMarkdown, loadImprovementsProse } =
                  await loadImprovementRegistryModule();
                const [rationales, prose] = await Promise.all([
                  loadInvariantRationales(),
                  loadImprovementsProse(),
                ]);
                await downloadTextFile(
                  'IMPROVEMENTS.md',
                  formatImprovementsMarkdown(undefined, rationales, prose),
                  'text/markdown'
                );
                setImprovementsFeedback('Downloaded IMPROVEMENTS.md recovery manual.');
              } catch (err) {
                // The card shows the failure inline, so the catch stays quiet here.
                setImprovementsFeedback(
                  err instanceof Error ? err.message : 'Could not download IMPROVEMENTS.md.'
                );
              }
            }}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download IMPROVEMENTS.md
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                const { buildImprovementsRecoveryJson, loadImprovementsProse } =
                  await loadImprovementRegistryModule();
                const [rationales, prose] = await Promise.all([
                  loadInvariantRationales(),
                  loadImprovementsProse(),
                ]);
                await downloadTextFile(
                  'pedigree-improvements-log.json',
                  buildImprovementsRecoveryJson(undefined, rationales, prose),
                  'application/json'
                );
                setImprovementsFeedback('Downloaded pedigree-improvements-log.json.');
              } catch (err) {
                // The card shows the failure inline, so the catch stays quiet here.
                setImprovementsFeedback(
                  err instanceof Error
                    ? err.message
                    : 'Could not download pedigree-improvements-log.json.'
                );
              }
            }}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Recovery .JSON
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                const { formatImprovementsMarkdown, loadImprovementsProse } =
                  await loadImprovementRegistryModule();
                const [rationales, prose] = await Promise.all([
                  loadInvariantRationales(),
                  loadImprovementsProse(),
                ]);
                const markdown = formatImprovementsMarkdown(undefined, rationales, prose);
                const mode = await copyTextWithFallback(markdown);
                if (mode !== 'unsupported') {
                  setManualCopyBox(null);
                  setImprovementsFeedback('Copied Markdown recovery log to clipboard.');
                } else {
                  setManualCopyBox({
                    target: 'improvements',
                    label: 'Selectable Markdown Recovery Log',
                    text: markdown,
                  });
                  setImprovementsFeedback(
                    'Clipboard unavailable in this browser — copy from the text box below or use Download Recovery .JSON.'
                  );
                }
              } catch (err) {
                // The card shows the failure inline, so the catch stays quiet here.
                setImprovementsFeedback(
                  err instanceof Error ? err.message : 'Could not copy recovery log.'
                );
              }
            }}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            Copy Markdown Log
          </button>
        </div>

        {improvementsFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="p-2 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-[11px] space-y-2"
          >
            <div>{improvementsFeedback}</div>
            {manualCopyBox?.target === 'improvements' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--workspace-ink)]">
                    {manualCopyBox.label} (tap to select all)
                  </span>
                  <button
                    type="button"
                    onClick={() => setManualCopyBox(null)}
                    className="underline text-[var(--workspace-muted)]"
                  >
                    Hide box
                  </button>
                </div>
                <textarea
                  readOnly
                  aria-label={manualCopyBox.label}
                  value={manualCopyBox.text}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.currentTarget.select()}
                  rows={6}
                  className="w-full p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px]"
                />
              </div>
            )}
          </div>
        )}

        {showImprovementsLog && (
          <div id={improvementsLogId} className="space-y-3 max-h-80 overflow-y-auto pt-1">
            {loadingImprovementsLog && !loadedImprovements && (
              <div className="p-3 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)]">
                Loading tracked improvements manifest…
              </div>
            )}
            {loadedImprovements && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] pb-1 border-b border-[var(--workspace-border)]">
                <span className="text-[var(--workspace-muted)] font-medium mr-1">Milestone:</span>
                {(['all', 'alpha-2', 'alpha-3'] as const).map((tab) => {
                  const count =
                    tab === 'all'
                      ? loadedImprovements.entries.length
                      : loadedImprovements.entries.filter(
                          (e) => loadedImprovements.getRelease(e) === tab
                        ).length;
                  const label =
                    tab === 'all'
                      ? 'All'
                      : loadedImprovements.releaseLabels[tab] ?? tab;
                  const isActive = improvementReleaseFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setImprovementReleaseFilter(tab)}
                      className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[var(--workspace-sage)] text-white border-[var(--workspace-sage)]'
                          : 'bg-[var(--workspace-surface)] text-[var(--workspace-muted)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
              </div>
            )}
            {(loadedImprovements?.entries ?? [])
              .filter((entry) => {
                if (improvementReleaseFilter === 'all') return true;
                return loadedImprovements?.getRelease(entry) === improvementReleaseFilter;
              })
              .map((entry) => {
                const rel = loadedImprovements?.getRelease(entry) ?? 'alpha-2';
                const relLabel = loadedImprovements?.releaseLabels[rel] ?? rel;
                return (
                  <div
                    key={entry.id}
                    className="p-3 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--workspace-ink)]">
                        <span className="font-mono text-[var(--workspace-sage)]">{entry.id}</span> ·{' '}
                        {entry.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/30">
                          {relLabel}
                        </span>
                        <span className="text-[11px] font-mono text-[var(--workspace-muted)]">
                          {loadedImprovements?.categoryLabels[entry.category] ?? entry.category}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      {loadedImprovements?.prose[entry.id]?.summary ?? entry.summary ?? ''}
                    </p>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </>
  );
}
