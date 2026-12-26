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

import { CLASSES } from './developmentClasses';
import { useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { DevelopmentScreenProps } from './developmentTypes';
import { DeveloperConsoleSubunitId, DiagnosticEventCategoryOverride, DiagnosticEventLevelOverride } from '../../domain/developmentGuardrails';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { BootLogPanel } from '../BootLogPanel';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';
import { CheckCircle2, ChevronDown, ChevronUp, Database, Terminal } from 'lucide-react';

function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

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
    injectLogsDiagnosticTrigger(e);
  };
  /** Shown beside the seed button while the herds are built, so the wait is named where it happens. */
  const [seedNote, setSeedNote] = useState<string | null>(null);

  const injectLogsDiagnosticTrigger = (e: FormEvent) => {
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
                className={`${CLASSES.n} ${CLASSES.v} p-4 sm:p-5 space-y-4`}
              >
                <button
                  type="button"
                  aria-expanded={subunitOpen.manual_trigger}
                  aria-controls={`${baseId}-diag-trigger-panel`}
                  onClick={() => toggleSubunit('manual_trigger')}
                  className={CLASSES.D}
                >
                  <div className="min-w-0 flex-1">
                    <h2
                      id={`${baseId}-diag-trigger-heading`}
                      className={`font-display text-lg ${CLASSES.e}`}
                    >
                      Manual Diagnostic Event
                    </h2>
                    <p className={`${CLASSES.A} mt-0.5`}>
                      Record a sanitized lifecycle, storage, or memory breadcrumb into the log ring.
                    </p>
                  </div>
                  <span className={`${CLASSES.u} group-hover:text-[var(--workspace-ink)] pt-0.5`}>
                    <Terminal className={`w-4 h-4 ${CLASSES.m}`} aria-hidden="true" />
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
                      <span className={CLASSES.l}>Level</span>
                      <select
                        value={triggerLevel}
                        onChange={(e) =>
                          setTriggerLevel(e.target.value as DiagnosticEventLevelOverride)
                        }
                        className={`w-full min-h-[38px] px-2.5 py-1.5 ${CLASSES.i} ${CLASSES.N}`}
                      >
                        <option value="info">info</option>
                        <option value="warn">warn</option>
                        <option value="error">error</option>
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className={CLASSES.l}>
                        Category
                      </span>
                      <select
                        value={triggerCategory}
                        onChange={(e) =>
                          setTriggerCategory(e.target.value as DiagnosticEventCategoryOverride)
                        }
                        className={`w-full min-h-[38px] px-2.5 py-1.5 ${CLASSES.i} ${CLASSES.N}`}
                      >
                        <option value="lifecycle">lifecycle</option>
                        <option value="storage">storage</option>
                        <option value="memory">memory</option>
                      </select>
                    </label>
                  </div>

                  <label className="space-y-1 block">
                    <span className={CLASSES.l}>
                      Message (3–200 printable chars)
                    </span>
                    <input
                      type="text"
                      value={triggerMessage}
                      maxLength={200}
                      onChange={(e) => setTriggerMessage(e.target.value)}
                      placeholder="Manual heap / storage verification breadcrumb"
                      className={`w-full min-h-[38px] px-3 py-1.5 ${CLASSES.i} ${CLASSES.N}`}
                    />
                    <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
                      {fieldLengthHint(triggerMessage, 200)}
                    </p>
                  </label>

                  <label className="space-y-1 block">
                    <span className={CLASSES.l}>
                      Optional Field Note
                    </span>
                    <textarea
                      value={triggerNote}
                      maxLength={600}
                      rows={2}
                      onChange={(e) => setTriggerNote(e.target.value)}
                      placeholder="Observed behavior or reproduction context..."
                      className={`w-full px-3 py-2 ${CLASSES.i} ${CLASSES.N}`}
                    />
                    <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
                      {fieldLengthHint(triggerNote, 600)}
                    </p>
                  </label>

                  <div className={`flex ${CLASSES.E}`}>
                    <button
                      type="submit"
                      disabled={blockedTriggerKey === triggerKey}
                      aria-busy={blockedTriggerKey === triggerKey}
                      className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-xl ${CLASSES.q} disabled:opacity-60`}
                    >
                      Record Validated Event
                    </button>
                  </div>

                  {triggerError && (
                    <div
                      role="alert"
                      className={`p-2.5 ${CLASSES.w} text-xs text-[var(--workspace-ink)]`}
                    >
                      {triggerError}
                    </div>
                  )}

                  {triggerFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`${CLASSES.s} text-[var(--workspace-ink)] inline-flex items-center gap-1.5`}
                    >
                      <CheckCircle2 className={`w-4 h-4 ${CLASSES.m}`} aria-hidden="true" />
                      <span>{triggerFeedback}</span>
                    </div>
                  )}
                </form>
                  </div>
                )}
              </section>

              {/* Sample Data Seeding Tool */}
              <section
                aria-labelledby={`${baseId}-testing-fixtures-heading`}
                className={`${CLASSES.n} ${CLASSES.v} p-4 sm:p-5 space-y-3`}
              >
                <button
                  type="button"
                  aria-expanded={subunitOpen.testing_fixtures}
                  aria-controls={`${baseId}-testing-fixtures-panel`}
                  onClick={() => toggleSubunit('testing_fixtures')}
                  className={`w-full text-left flex ${CLASSES.r} gap-3 group`}
                >
                  <div className="min-w-0 flex-1">
                    <h2
                      id={`${baseId}-testing-fixtures-heading`}
                      className={`text-sm font-display ${CLASSES.e}`}
                    >
                      Testing Fixture Generator
                    </h2>
                    <p className={`${CLASSES.c} mt-0.5`}>
                      Seed tagged testing herds across predefined species
                    </p>
                  </div>
                  <span className={`${CLASSES.u} group-hover:text-[var(--workspace-ink)]`}>
                    <Database className={`w-4 h-4 ${CLASSES.m}`} aria-hidden="true" />
                    {subunitOpen.testing_fixtures ? (
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {subunitOpen.testing_fixtures && (
                  <div id={`${baseId}-testing-fixtures-panel`} className="space-y-3 pt-1">
                    <p className={`${CLASSES.c} leading-relaxed`}>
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
                      className={`${CLASSES.f} border ${CLASSES.b} inline-flex items-center gap-1.5`}
                    >
                      <Database className={CLASSES.B} aria-hidden="true" />
                      Seed Sample Testing Data
                    </button>
                    {seedNote && (
                      <p
                        role="status"
                        aria-live="polite"
                        className={CLASSES.c}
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
