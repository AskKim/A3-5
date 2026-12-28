/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The armed, phrase-gated reset lab at the bottom of the developer console —
 * the four destructive buttons that stay locked until you arm them and type the exact phrase.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational half of the destructive reset lab, moved verbatim out of
 * `src/components/DevelopmentScreen.tsx` so the maintenance tab reads as sections. It owns no state:
 * arming, the four confirmation phrases, the busy locks and the five handlers all come from the
 * screen, and the markup, ids, class names and handler bodies are unchanged. `subunitOpen.destructive_lab`
 * arrives as `isPanelOpen`; every other name is the one the screen uses.
 */

import { CLASSES } from './developmentClasses';
import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  DESTRUCTIVE_CONFIRM_PHRASES,
  DeveloperConsoleSubunitId,
  isDestructiveActionConfirmationValid,
} from '../../domain/developmentGuardrails';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

interface DestructiveResetLabProps {
  baseId: string;
  isPanelOpen: boolean;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  destructiveArmed: boolean;
  setDestructiveArmed: React.Dispatch<React.SetStateAction<boolean>>;
  tmpPurgePhrase: string;
  setTmpPurgePhrase: React.Dispatch<React.SetStateAction<string>>;
  syncResetPhrase: string;
  setSyncResetPhrase: React.Dispatch<React.SetStateAction<string>>;
  wipePhrase: string;
  setWipePhrase: React.Dispatch<React.SetStateAction<string>>;
  factoryResetPhrase: string;
  setFactoryResetPhrase: React.Dispatch<React.SetStateAction<string>>;
  labError: string | null;
  setLabError: React.Dispatch<React.SetStateAction<string | null>>;
  labFeedback: string | null;
  archiveExportLock: ReturnType<typeof useAsyncSubmitLock>;
  destructiveLabLock: ReturnType<typeof useAsyncSubmitLock>;
  handleDownloadPreResetJson: () => Promise<void>;
  handlePurgeTmpAction: () => Promise<void>;
  handleClearSyncOutboxAction: () => Promise<void>;
  handleWipeAllRecordsAction: () => Promise<void>;
  handleFactoryRestoreAction: () => Promise<void>;
}

export function DestructiveResetLab({
  baseId,
  isPanelOpen,
  toggleSubunit,
  destructiveArmed,
  setDestructiveArmed,
  tmpPurgePhrase,
  setTmpPurgePhrase,
  syncResetPhrase,
  setSyncResetPhrase,
  wipePhrase,
  setWipePhrase,
  factoryResetPhrase,
  setFactoryResetPhrase,
  labError,
  setLabError,
  labFeedback,
  archiveExportLock,
  destructiveLabLock,
  handleDownloadPreResetJson,
  handlePurgeTmpAction,
  handleClearSyncOutboxAction,
  handleWipeAllRecordsAction,
  handleFactoryRestoreAction,
}: DestructiveResetLabProps) {
  return (
      <section
        aria-labelledby={`${baseId}-destructive-lab-heading`}
        className={`${CLASSES.n} border-[var(--workspace-danger)] ${CLASSES.R}`}
      >
        <button
          type="button"
          aria-expanded={isPanelOpen}
          aria-controls={`${baseId}-destructive-lab-panel`}
          onClick={() => toggleSubunit('destructive_lab')}
          className={CLASSES.D}
        >
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className={`flex ${CLASSES.E} text-xs font-semibold text-[var(--workspace-danger)]`}>
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>DESTRUCTIVE DEVELOPER &amp; RESET LAB</span>
              <span className={`font-mono ${CLASSES.l}`}>
                · {destructiveArmed ? 'Safety Armed' : 'Locked'}
              </span>
            </div>
            <h2
              id={`${baseId}-destructive-lab-heading`}
              className={`font-display text-lg ${CLASSES.z}`}
            >
              Safeguarded Cache, Sync &amp; Data Reset Controls
            </h2>
            <p className={`${CLASSES.A} leading-relaxed`}>
              All destructive resets stay locked until you toggle <strong>Safety Arm</strong>{' '}
              and type each exact confirmation phrase.
            </p>
          </div>
          <span className={`${CLASSES.u} group-hover:text-[var(--workspace-ink)] pt-0.5`}>
            {destructiveArmed ? (
              <Unlock className="w-4 h-4 text-[var(--workspace-danger)] shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4 text-[var(--workspace-danger)] shrink-0" aria-hidden="true" />
            )}
            {isPanelOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </span>
        </button>

        {isPanelOpen && (
          <div id={`${baseId}-destructive-lab-panel`} className="space-y-4 pt-1">
            <div className={`flex ${CLASSES.E}`}>
              <button
                type="button"
                disabled={archiveExportLock.isSubmitting}
                onClick={() => void handleDownloadPreResetJson()}
                className={`${CLASSES.f} ${CLASSES.L} disabled:opacity-50`}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                {archiveExportLock.isSubmitting ? 'Preparing JSON...' : 'Download Pre-Reset JSON'}
              </button>

              <button
                type="button"
                aria-pressed={destructiveArmed}
                onClick={() => {
                  setDestructiveArmed((armed) => !armed);
                  setTmpPurgePhrase('');
                  setSyncResetPhrase('');
                  setWipePhrase('');
                  setFactoryResetPhrase('');
                  setLabError(null);
                }}
                className={`${CLASSES.f} border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  destructiveArmed
                    ? 'bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] border-[var(--workspace-danger)]'
                    : 'bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                {destructiveArmed ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                    Safety Armed (Lock Again)
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Arm Destructive Controls
                  </>
                )}
              </button>
            </div>

        {labError && (
          <div
            role="alert"
            className={`p-2.5 ${CLASSES.w} text-xs flex items-start gap-2`}
          >
            <AlertTriangle className="w-4 h-4 text-[var(--workspace-danger)] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{labError}</span>
          </div>
        )}

        {labFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`${CLASSES.s} flex items-start gap-2`}
          >
            <CheckCircle2 className={`w-4 h-4 ${CLASSES.m} mt-0.5`} aria-hidden="true" />
            <span>{labFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* 1. Purge OPFS /tmp Scratchpad */}
          <div className={`p-4 ${CLASSES.i} border-[var(--workspace-border)] space-y-2.5`}>
            <div>
              <div className={CLASSES.e}>
                1. Purge OPFS /tmp Scratchpad
              </div>
              <p className={`${CLASSES.c} mt-0.5`}>
                Reclaims abandoned ZIP/PDF temporary export files without touching vault backups
                or herd records.
              </p>
            </div>
            {destructiveArmed && (
              <div className={`space-y-2 pt-2 ${CLASSES.p}`}>
                <div className={CLASSES.c}>
                  Type{' '}
                  <span className={`font-mono ${CLASSES.z}`}>
                    {DESTRUCTIVE_CONFIRM_PHRASES.purge_opfs_tmp}
                  </span>{' '}
                  to execute:
                </div>
                <div className={`flex ${CLASSES.E}`}>
                  <input
                    type="text"
                    value={tmpPurgePhrase}
                    onChange={(e) => setTmpPurgePhrase(e.target.value)}
                    placeholder={DESTRUCTIVE_CONFIRM_PHRASES.purge_opfs_tmp}
                    aria-label="Type purge OPFS /tmp scratchpad confirmation phrase"
                    className={`${CLASSES.x} ${CLASSES.a} font-mono text-xs uppercase`}
                  />
                  <button
                    type="button"
                    disabled={
                      destructiveLabLock.isSubmitting ||
                      !isDestructiveActionConfirmationValid('purge_opfs_tmp', tmpPurgePhrase)
                    }
                    onClick={() => void handlePurgeTmpAction()}
                    className={`min-h-[34px] px-3 ${CLASSES.P} gap-1`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Purge /tmp
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 2. Reset Delta Sync Outbox & Reminders */}
          <div className={`p-4 ${CLASSES.i} border-[var(--workspace-border)] space-y-2.5`}>
            <div>
              <div className={CLASSES.e}>
                2. Reset Delta Sync Outbox &amp; Conflict Queue
              </div>
              <p className={`${CLASSES.c} mt-0.5`}>
                Clears pending peer delta operations and reminder snoozes while preserving
                every animal record.
              </p>
            </div>
            {destructiveArmed && (
              <div className={`space-y-2 pt-2 ${CLASSES.p}`}>
                <div className={CLASSES.c}>
                  Type{' '}
                  <span className={`font-mono ${CLASSES.z}`}>
                    {DESTRUCTIVE_CONFIRM_PHRASES.clear_sync_outbox}
                  </span>{' '}
                  to execute:
                </div>
                <div className={`flex ${CLASSES.E}`}>
                  <input
                    type="text"
                    value={syncResetPhrase}
                    onChange={(e) => setSyncResetPhrase(e.target.value)}
                    placeholder={DESTRUCTIVE_CONFIRM_PHRASES.clear_sync_outbox}
                    aria-label="Type reset delta sync outbox confirmation phrase"
                    className={`${CLASSES.x} ${CLASSES.a} font-mono text-xs uppercase`}
                  />
                  <button
                    type="button"
                    disabled={
                      destructiveLabLock.isSubmitting ||
                      !isDestructiveActionConfirmationValid('clear_sync_outbox', syncResetPhrase)
                    }
                    onClick={() => void handleClearSyncOutboxAction()}
                    className={`min-h-[34px] px-3 ${CLASSES.P} gap-1`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reset Sync Outbox
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Wipe All Workspace Records (Keep Species Settings) */}
          <div className={`p-4 ${CLASSES.w} space-y-2.5`}>
            <div>
              <div className="font-semibold text-[var(--workspace-danger)]">
                3. Clear All Workspace Records (Keep Species Setup)
              </div>
              <p className={`${CLASSES.c} mt-0.5`}>
                Deletes all animals, photos, breedings, tasks, logs, and shows while preserving
                species profiles.
              </p>
            </div>
            {destructiveArmed && (
              <div className={`space-y-2 pt-2 ${CLASSES.p}`}>
                <div className={CLASSES.c}>
                  Type{' '}
                  <span className={`font-mono ${CLASSES.z}`}>
                    {DESTRUCTIVE_CONFIRM_PHRASES.wipe_all_animals}
                  </span>{' '}
                  to wipe:
                </div>
                <div className={`flex ${CLASSES.E}`}>
                  <input
                    type="text"
                    value={wipePhrase}
                    onChange={(e) => setWipePhrase(e.target.value)}
                    placeholder={DESTRUCTIVE_CONFIRM_PHRASES.wipe_all_animals}
                    aria-label="Type wipe all records confirmation phrase"
                    className={`${CLASSES.x} border border-[var(--workspace-danger)] font-mono text-xs uppercase`}
                  />
                  <button
                    type="button"
                    disabled={
                      destructiveLabLock.isSubmitting ||
                      !isDestructiveActionConfirmationValid('wipe_all_animals', wipePhrase)
                    }
                    onClick={() => void handleWipeAllRecordsAction()}
                    className={`min-h-[34px] px-3 ${CLASSES.K} gap-1`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Wipe All Records
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. Factory Reset App & Restore Default Sample Data */}
          <div className={`p-4 ${CLASSES.w} space-y-2.5`}>
            <div>
              <div className="font-semibold text-[var(--workspace-danger)]">
                4. Factory Reset &amp; Reload Sample Herds
              </div>
              <p className={`${CLASSES.c} mt-0.5`}>
                Resets workspace settings, custom species, and all user data, then loads the sample
                herds again — the same sample data the Getting Started screen offers.
              </p>
            </div>
            {destructiveArmed && (
              <div className={`space-y-2 pt-2 ${CLASSES.p}`}>
                <div className={CLASSES.c}>
                  Type{' '}
                  <span className={`font-mono ${CLASSES.z}`}>
                    {DESTRUCTIVE_CONFIRM_PHRASES.factory_restore}
                  </span>{' '}
                  to factory reset:
                </div>
                <div className={`flex ${CLASSES.E}`}>
                  <input
                    type="text"
                    value={factoryResetPhrase}
                    onChange={(e) => setFactoryResetPhrase(e.target.value)}
                    placeholder={DESTRUCTIVE_CONFIRM_PHRASES.factory_restore}
                    aria-label="Type factory reset confirmation phrase"
                    className={`${CLASSES.x} border border-[var(--workspace-danger)] font-mono text-xs uppercase`}
                  />
                  <button
                    type="button"
                    disabled={
                      destructiveLabLock.isSubmitting ||
                      !isDestructiveActionConfirmationValid('factory_restore', factoryResetPhrase)
                    }
                    onClick={() => void handleFactoryRestoreAction()}
                    className={`min-h-[34px] px-3 ${CLASSES.K} gap-1`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Factory Reset App
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
          </div>
        )}
      </section>
  );
}
