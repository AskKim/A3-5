/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "start over" button. It deletes everything this app keeps in this
 * browser and cannot be undone, so it asks twice: once to open the panel, once for the exact typed
 * phrase. A keeper who wants a copy can download a backup in the same panel before wiping.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared factory-reset action (`FactoryResetPanel`).
 *
 * One component, one action: `wipeEverythingInThisBrowser()` from `@app/ports/factoryWipe`. The
 * Settings page and the Storage Stress page both render this, and a later placement adds the same
 * element rather than a second wipe. It is not the Development screen's factory restore
 * (`restoreFactoryDefaults`), which reloads sample herds and keeps every store.
 *
 * Safety rules this file must keep:
 * - The words say what is deleted and that it cannot be undone, before anything runs.
 * - The typed phrase comes from `DESTRUCTIVE_CONFIRM_PHRASES` in `@domain/developmentGuardrails`,
 *   the same guardrail the developer console uses.
 * - The backup button sits in the confirm step, so a keeper can take one copy first.
 * - A wipe that reports a failure says the app was not reset; it never shows the reset sentence.
 */

import { AlertTriangle, CheckCircle2, Download, ShieldAlert, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  DESTRUCTIVE_CONFIRM_PHRASES,
  isDestructiveActionConfirmationValid,
} from '../domain/developmentGuardrails';
import { exportWorkspaceBackupJson } from '../domain/syncAndExports';
import type { WorkspaceSnapshot } from '../domain/models';
import { reloadToFirstRun, wipeEverythingInThisBrowser } from '../app/ports/factoryWipe';
import { downloadTextFile } from '@utils/webFileActions';

/** How long the reset sentence stays on screen before the page reloads to the first-run screen. */
const RESET_HOLD_MS = 1500;

/** The phrase the keeper types, from the one guardrail list. */
const RESET_PHRASE_ACTION = 'erase_everything' as const;

interface FactoryResetPanelProps {
  /** The live workspace, used only for the optional backup download. */
  snapshot: WorkspaceSnapshot | null;
  /** A stable test id for the section, so each entry point is findable. */
  testId?: string;
}

export function FactoryResetPanel({ snapshot, testId = 'factory-reset-panel' }: FactoryResetPanelProps) {
  const baseId = useId();
  const [confirming, setConfirming] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backupSaved, setBackupSaved] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const wasConfirmingRef = useRef(false);

  const canErase = isDestructiveActionConfirmationValid(RESET_PHRASE_ACTION, phrase) && !busy;

  useEffect(() => {
    if (confirming) {
      wasConfirmingRef.current = true;
      cancelRef.current?.focus();
    } else if (wasConfirmingRef.current) {
      wasConfirmingRef.current = false;
      if (!resetDone) triggerRef.current?.focus();
    }
  }, [confirming, resetDone]);

  const cancelConfirm = () => {
    setConfirming(false);
    setPhrase('');
    setError(null);
  };

  const handleDownloadBackup = async () => {
    if (!snapshot || backupBusy) return;
    setBackupBusy(true);
    setError(null);
    try {
      const json = exportWorkspaceBackupJson(snapshot);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      await downloadTextFile(`pedigree-before-reset-${stamp}.JSON`, json, 'application/json');
      setBackupSaved(true);
    } catch {
      // Reported above the button: a backup that did not download is why nothing was erased.
      setBackupSaved(false);
      setError(
        'The backup could not be downloaded, so nothing was deleted. Check that your browser allows downloads, then try again.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const handleErase = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const report = await wipeEverythingInThisBrowser();
      if (report.failures.length > 0) {
        setError(
          'The app was not reset because this browser would not clear all its data. Reload this page and try again.'
        );
        setBusy(false);
        return;
      }
      setResetDone(true);
      setBusy(false);
      // The sentence is shown before the reload, so a keeper sees what happened on purpose.
      await new Promise<void>((resolve) => setTimeout(resolve, RESET_HOLD_MS));
      reloadToFirstRun();
        } catch {
      // Reported in the alert above the button; the reset sentence is never shown for this path.
      setError(
        'The app was not reset, and nothing else was changed. Reload this page and try again.'
      );
      setBusy(false);
    }
  };

  return (
    <section
      id={`${baseId}-factory-reset`}
      data-testid={testId}
      aria-labelledby={`${baseId}-factory-reset-heading`}
      className="scroll-mt-4 rounded-2xl border border-[var(--workspace-danger)] bg-[var(--workspace-surface)] p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="w-5 h-5 shrink-0 text-[var(--workspace-danger)]" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <h2
            id={`${baseId}-factory-reset-heading`}
            className="font-display text-base font-bold text-[var(--workspace-danger)]"
          >
            Start over: erase everything in this browser
          </h2>
          <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">
            This deletes everything this app keeps in this browser, then opens the first-run screen.
            Your records, photos, notes, settings, backups, offloaded animals, logs and diagnostics,
            and the cached app build all go. <strong>It cannot be undone.</strong> If you want a
            copy, download a backup in the step below before you erase.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-xs leading-relaxed text-[var(--workspace-ink)]"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            Nothing was erased by this press.
          </span>{' '}
          {error}
        </div>
      )}

      {resetDone && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] p-3 text-xs leading-relaxed text-[var(--workspace-ink)]"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            The app is reset.
          </span>{' '}
          This browser now holds no data from this app. It is opening the first-run screen.
        </div>
      )}

      {!confirming && !resetDone && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setConfirming(true);
            setPhrase('');
            setError(null);
            setBackupSaved(false);
          }}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-95"
        >
          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Erase everything in this browser</span>
        </button>
      )}

      {confirming && !resetDone && (
        <div
          role="alertdialog"
          aria-label="Erase every trace of this app in this browser?"
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || busy) return;
            event.preventDefault();
            event.stopPropagation();
            cancelConfirm();
          }}
          className="space-y-3 rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold leading-relaxed text-[var(--workspace-ink)]">
              Erase every trace of this app in this browser?
            </p>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
              This deletes the workspace database and its IndexedDB fallback, every photo,
              offloaded animals, logs and diagnostics, rolling and internal Backup Copies, the browser
              caches and the service worker&apos;s cached build. Your records and settings will be gone from this
              browser. <strong>This cannot be undone.</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!snapshot || backupBusy || busy}
              onClick={() => void handleDownloadBackup()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {backupBusy ? 'Preparing backup...' : 'Download a backup first'}
            </button>
            {backupSaved && (
              <span role="status" className="text-[11px] font-medium text-[var(--workspace-ink)]">
                Backup saved. You can erase now.
              </span>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--workspace-border)]">
            <label
              htmlFor={`${baseId}-factory-reset-phrase`}
              className="block text-[11px] leading-relaxed text-[var(--workspace-ink)]"
            >
              Type{' '}
              <span className="font-mono font-bold">
                {DESTRUCTIVE_CONFIRM_PHRASES.erase_everything}
              </span>{' '}
              to confirm:
            </label>
            <input
              id={`${baseId}-factory-reset-phrase`}
              type="text"
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              placeholder={DESTRUCTIVE_CONFIRM_PHRASES.erase_everything}
              autoComplete="off"
              spellCheck={false}
              disabled={busy}
              className="w-full min-h-[40px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-danger)] font-mono text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canErase}
              onClick={() => void handleErase()}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              {busy ? 'Erasing...' : 'Erase everything, permanently'}
            </button>
            <button
              ref={cancelRef}
              type="button"
              disabled={busy}
              onClick={cancelConfirm}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
