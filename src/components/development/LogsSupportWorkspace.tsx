/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Workspace 3: the support panel, the validated manual diagnostic trigger and the sample-data seeding tool.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace 3, moved out of `DevelopmentScreen.tsx` by IMP-577: the support panel, log viewer,
 * validated manual diagnostic trigger and sample-data seeding tool, with only the trigger fields
 * and the seed note kept as local state here; the screen validates and records the trigger on
 * submit via `onInjectDiagnosticTrigger`.
 */

import { useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { DevelopmentScreenProps } from './developmentTypes';
import { DeveloperConsoleSubunitId, DiagnosticEventCategoryOverride, DiagnosticEventLevelOverride } from '../../domain/developmentGuardrails';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { BootLogPanel } from '../BootLogPanel';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';
import { CheckCircle2, ChevronDown, ChevronUp, Database, Terminal } from 'lucide-react';

interface LogsSupportWorkspaceProps extends Pick<DevelopmentScreenProps, 'snapshot' | 'storageStatus' | 'deviceCapability' | 'onRefreshStorageStatus' | 'onAnalyzePhotoFootprint' | 'onPruneOrphanPhotos' | 'onReoptimizeOversizedPhotos' | 'onPruneFullResPhotoPayloads' | 'onScanDatabaseHealth' | 'onRepairDatabaseHealth' | 'onResetDatabaseConnection' | 'onPurgeCorruptedCaches' | 'onLocateConflicts' | 'onHydrateSnapshotForExport' | 'onSeedAllSpecies'> {
  baseId: string;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  destructiveLabLock: ReturnType<typeof useAsyncSubmitLock>;
  onInjectDiagnosticTrigger: (values: {
    level: DiagnosticEventLevelOverride;
    message: string;
    note: string;
  }) => boolean;
  triggerCategory: DiagnosticEventCategoryOverride;
  setTriggerCategory: Dispatch<SetStateAction<DiagnosticEventCategoryOverride>>;
  triggerError: string | null;
  triggerFeedback: string | null;
  setTriggerFeedback: Dispatch<SetStateAction<string | null>>;
}

export function LogsSupportWorkspace({ snapshot, storageStatus, deviceCapability, onRefreshStorageStatus, onAnalyzePhotoFootprint, onPruneOrphanPhotos, onReoptimizeOversizedPhotos, onPruneFullResPhotoPayloads, onScanDatabaseHealth, onRepairDatabaseHealth, onResetDatabaseConnection, onPurgeCorruptedCaches, onLocateConflicts, onHydrateSnapshotForExport, onSeedAllSpecies, baseId, subunitOpen, toggleSubunit, destructiveLabLock, onInjectDiagnosticTrigger, triggerCategory, setTriggerCategory, triggerError, triggerFeedback, setTriggerFeedback }: LogsSupportWorkspaceProps) {
  const [triggerLevel, setTriggerLevel] = useState<DiagnosticEventLevelOverride>('info');
  const [triggerMessage, setTriggerMessage] = useState('');
  const [triggerNote, setTriggerNote] = useState('');
  const [blockedTriggerKey, setBlockedTriggerKey] = useState<string | null>(null);
  const lastTriggerRef = useRef<{ key: string; at: number } | null>(null);
  const triggerKey = `${triggerLevel}|${triggerMessage.trim()}|${triggerNote.trim()}`;
  const submitTrigger = (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const last = lastTriggerRef.current;
    if (last && last.key === triggerKey && now - last.at < 400) return;
    lastTriggerRef.current = { key: triggerKey, at: now };
    setBlockedTriggerKey(triggerKey);
    window.setTimeout(() => setBlockedTriggerKey((cur) => (cur === triggerKey ? null : cur)), 400);
    handleInjectDiagnosticTrigger(e);
  };
  /** Shown beside the seed button while the herds are built, so the wait is named where it happens. */
  const [seedNote, setSeedNote] = useState<string | null>(null);

  const handleInjectDiagnosticTrigger = (e: FormEvent) => {
    e.preventDefault();
    if (onInjectDiagnosticTrigger({ level: triggerLevel, message: triggerMessage, note: triggerNote })) {
      setTriggerMessage('');
      setTriggerNote('');
    }
  };

  return (
        <div
          role="tabpanel"
          id={`${baseId}-panel-logs`}
          aria-labelledby={`${baseId}-tab-logs`}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8">
              <DiagnosticsAndSupportPanel
                visibleSections="logs-and-support"
                collapsible
                expanded={subunitOpen.diagnostics_logs}
                onToggleExpanded={() => toggleSubunit('diagnostics_logs')}
                snapshot={snapshot}
                deviceCapability={deviceCapability}
                storageStatus={storageStatus}
                onRefreshStorageStatus={onRefreshStorageStatus}
                onScanDatabaseHealth={onScanDatabaseHealth}
                onRepairDatabaseHealth={onRepairDatabaseHealth}
                onResetDatabaseConnection={onResetDatabaseConnection}
                onPurgeCorruptedCaches={onPurgeCorruptedCaches}
                onLocateConflicts={onLocateConflicts}
                onHydrateSnapshotForExport={onHydrateSnapshotForExport}
                onAnalyzePhotoFootprint={onAnalyzePhotoFootprint}
                onPruneOrphanPhotos={onPruneOrphanPhotos}
                onReoptimizeOversizedPhotos={onReoptimizeOversizedPhotos}
                onPruneFullResPhotoPayloads={onPruneFullResPhotoPayloads}
              />
            </div>

            <div className="lg:col-span-4 space-y-5">
              {/* Boot and crash log — kept beside Logs & Support, where a keeper looks for it. */}
              <BootLogPanel />

              {/* Validated Manual Diagnostic Event Trigger */}
              <section
                aria-labelledby={`${baseId}-diag-trigger-heading`}
                className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
              >
                <button
                  type="button"
                  aria-expanded={subunitOpen.manual_trigger}
                  aria-controls={`${baseId}-diag-trigger-panel`}
                  onClick={() => toggleSubunit('manual_trigger')}
                  className="w-full text-left flex items-start justify-between gap-3 group"
                >
                  <div className="min-w-0 flex-1">
                    <h2
                      id={`${baseId}-diag-trigger-heading`}
                      className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
                    >
                      Manual Diagnostic Event
                    </h2>
                    <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                      Record a sanitized lifecycle, storage, or memory breadcrumb into the log ring.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-0.5">
                    <Terminal className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    {subunitOpen.manual_trigger ? (
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {subunitOpen.manual_trigger && (
                  <div id={`${baseId}-diag-trigger-panel`} className="pt-1">

                <form onSubmit={submitTrigger} className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-medium text-[var(--workspace-muted)]">Level</span>
                      <select
                        value={triggerLevel}
                        onChange={(e) =>
                          setTriggerLevel(e.target.value as DiagnosticEventLevelOverride)
                        }
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                      >
                        <option value="info">info</option>
                        <option value="warn">warn</option>
                        <option value="error">error</option>
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-[11px] font-medium text-[var(--workspace-muted)]">
                        Category
                      </span>
                      <select
                        value={triggerCategory}
                        onChange={(e) =>
                          setTriggerCategory(e.target.value as DiagnosticEventCategoryOverride)
                        }
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                      >
                        <option value="lifecycle">lifecycle</option>
                        <option value="storage">storage</option>
                        <option value="memory">memory</option>
                      </select>
                    </label>
                  </div>

                  <label className="space-y-1 block">
                    <span className="text-[11px] font-medium text-[var(--workspace-muted)]">
                      Message (3–200 printable chars)
                    </span>
                    <input
                      type="text"
                      value={triggerMessage}
                      maxLength={200}
                      onChange={(e) => setTriggerMessage(e.target.value)}
                      placeholder="Manual heap / storage verification breadcrumb"
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[11px] font-medium text-[var(--workspace-muted)]">
                      Optional Field Note
                    </span>
                    <textarea
                      value={triggerNote}
                      maxLength={600}
                      rows={2}
                      onChange={(e) => setTriggerNote(e.target.value)}
                      placeholder="Observed behavior or reproduction context..."
                      className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={blockedTriggerKey === triggerKey}
                      aria-busy={blockedTriggerKey === triggerKey}
                      className="min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-60"
                    >
                      Record Validated Event
                    </button>
                  </div>

                  {triggerError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] text-xs text-[var(--workspace-ink)]"
                    >
                      {triggerError}
                    </div>
                  )}

                  {triggerFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="p-2.5 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>{triggerFeedback}</span>
                    </div>
                  )}
                </form>
                  </div>
                )}
              </section>

              {/* Sample Data Seeding Tool */}
              <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3">
                <button
                  type="button"
                  aria-expanded={subunitOpen.testing_fixtures}
                  aria-controls={`${baseId}-testing-fixtures-panel`}
                  onClick={() => toggleSubunit('testing_fixtures')}
                  className="w-full text-left flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-display font-semibold text-[var(--workspace-ink)]">
                      Testing Fixture Generator
                    </div>
                    <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5 truncate">
                      Seed tagged testing herds across predefined species
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)]">
                    <Database className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    {subunitOpen.testing_fixtures ? (
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {subunitOpen.testing_fixtures && (
                  <div id={`${baseId}-testing-fixtures-panel`} className="space-y-3 pt-1">
                    <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                      Seed predefined testing herds across species for reproduction or layout stress
                      tests. Sample records stay tagged and separately purgeable.
                    </p>
                    <button
                      type="button"
                      disabled={destructiveLabLock.isSubmitting}
                      onClick={() =>
                        void destructiveLabLock.runLocked(async () => {
                          setSeedNote(
                            'Seeding sample herds for every predefined species. This can take a few seconds on a phone — keep this screen open.'
                          );
                          // One paint before the rebuild, so the note is on screen while it runs.
                          await new Promise<void>((resolve) =>
                            requestAnimationFrame(() => resolve())
                          );
                          try {
                            await onSeedAllSpecies();
                            setTriggerFeedback(
                              'Seeded sample testing animals across predefined species.'
                            );
                          } finally {
                            setSeedNote(null);
                          }
                        })
                      }
                      className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Database className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Seed Sample Testing Data
                    </button>
                    {seedNote && (
                      <p
                        role="status"
                        aria-live="polite"
                        className="text-[11px] text-[var(--workspace-muted)]"
                      >
                        {seedNote}
                      </p>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
  );
}
