/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Simulate errors page. Each tile arms one real failure path,
 * says in plain words what will happen and which recovery route to look for, and leaves a
 * SIMULATED marker and log entry so nobody mistakes it for a real fault. Nothing here corrupts or
 * changes a keeper record; the storage faults stop the save before any bytes are written. One
 * Stop all simulations button in the marker clears every fault, and a reload clears them too.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin-only in-place page (`SimulateErrorsPage`), mounted by `AdminScreen` like Storage Stress
 * and Lost & Found: no route, no module id, imported only by AdminScreen, so a keeper build stubs
 * AdminScreen and drops the page, this file and `src/app/simulatedFaults.ts` whole. The seams
 * (databaseStore, storageProtection, pwaUpdateManager, pedigreeOcrScanner) read the global bridge
 * from `simulatedFaults.ts`; no seam imports this module or its registry, and this page does not
 * import the storage, OCR or update modules, so Admin gains no chunk or precache neighbour.
 */

import { AlertTriangle, ArrowLeft } from 'lucide-react';
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { CrashErrorBoundary } from './CrashErrorBoundary';
import {
  activateSimulatedFault,
  getActiveSimulatedFaults,
  subscribeSimulatedFaults,
  type SimulatedFaultId,
} from '../app/simulatedFaults';

export interface SimulateErrorsPageProps {
  onBackToAdmin: () => void;
  /** Opens an Admin recovery route the result names: Import/Export or Developer. */
  onOpenRoute?: (route: string) => void;
}

type RecoveryAction = 'backup' | 'hub' | 'developer';

interface FaultTile {
  id: SimulatedFaultId;
  title: string;
  happens: string;
  recovery: string;
  actions: readonly RecoveryAction[];
}

const FAULT_TILES: readonly FaultTile[] = [
  {
    id: 'save-did-not-hold',
    title: 'Save did not hold (IndexedDB write failure)',
    happens:
      'The next database save stops at the IndexedDB write check. The save is refused before any bytes are written, and the app says the save did not hold.',
    recovery:
      'Back Up Now and Import/Export. The save message says the last saved records are kept and nothing was saved.',
    actions: ['backup', 'hub'],
  },
  {
    id: 'storage-full',
    title: 'Storage full',
    happens:
      'The next database save fails with QuotaExceededError, as a full browser store. The red storage warning appears and says the last save did not reach storage.',
    recovery:
      'The red banner says “Export a backup now”. Back Up Now and Import/Export are the recovery routes.',
    actions: ['backup', 'hub'],
  },
  {
    id: 'array-buffer',
    title: 'ArrayBuffer allocation failure (memory)',
    happens:
      'The next database save throws a RangeError for a failed ArrayBuffer allocation, like a buffer overrun or a low-memory phone.',
    recovery:
      'The memory-pressure message names Back Up Now and Import/Export. Close other tabs or use Compact View after saving a backup.',
    actions: ['backup', 'hub'],
  },
  {
    id: 'ocr-failure',
    title: 'OCR failure',
    happens:
      'The next paper-pedigree scan fails before OCR starts and returns the manual-entry result instead of reading the page.',
    recovery:
      'Import/Export keeps the scan preview and lets you enter the pedigree slots manually.',
    actions: ['hub'],
  },
  {
    id: 'offline',
    title: 'Offline',
    happens:
      'The app treats the device as offline: network checks pause, update checks return offline, and cloud work waits.',
    recovery:
      'Admin and Back Up Now still work offline. Reload clears the simulation and restores the network state.',
    actions: ['backup'],
  },
  {
    id: 'update-check-failure',
    title: 'Update-check failure',
    happens:
      'The next update check returns unavailable without fetching version.json or status.json.',
    recovery:
      'Developer’s Check Release Manifest Now shows the update probe finished with status “unavailable”; no reload notice should appear.',
    actions: ['developer'],
  },
  {
    id: 'boot-panic',
    title: 'Boot error / panic screen',
    happens:
      'The real CrashErrorBoundary catches a simulated boot panic and shows its recovery screen instead of a blank page.',
    recovery:
      'The crash screen shows Reload App, Try Recovering Screen, Purge Caches & Safe Reset and Logs Only.',
    actions: [],
  },
  {
    id: 'render-error',
    title: 'Unhandled render error',
    happens:
      'A simulated render throw escapes the Admin page and is caught by the route’s DevelopmentErrorBoundary.',
    recovery:
      'The Developer recovery panel appears with Retry Developer Panel, Back to Settings, All Species Home and Download Crash Logs.',
    actions: [],
  },
];

const RESULT_MESSAGES: Record<SimulatedFaultId, string> = {
  'save-did-not-hold':
    'The save did not hold: simulated IndexedDB write failure. Your last saved records are kept.',
  'storage-full':
    'SIMULATED storage full: browser storage quota reached (QuotaExceededError). The last save did not reach storage.',
  'array-buffer':
    'ArrayBuffer allocation failed: simulated buffer overrun / out of memory.',
  'ocr-failure':
    'Local OCR could not initialize (simulated OCR failure). Enter the pedigree slots manually or try again after Stop all simulations.',
  offline:
    'Offline simulation is active: connectivity reports offline, network checks pause, and Back Up Now still works from Admin.',
  'update-check-failure':
    'Update probe finished with status "unavailable" (simulated update-check failure).',
  'boot-panic': '',
  'render-error': '',
};

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BUTTON_CLASS =
  'min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5';

interface FaultResult {
  id: SimulatedFaultId;
  message: string;
}

function ThrowSimulatedFault({ error }: { error: Error }): React.ReactNode {
  throw error;
}

export function SimulateErrorsPage({ onBackToAdmin, onOpenRoute }: SimulateErrorsPageProps) {
  const activeFaults = useSyncExternalStore(
    subscribeSimulatedFaults,
    getActiveSimulatedFaults,
    getActiveSimulatedFaults
  );
  const [result, setResult] = useState<FaultResult | null>(null);
  const [panicError, setPanicError] = useState<Error | null>(null);
  const [renderError, setRenderError] = useState<Error | null>(null);

  useEffect(() => {
    if (activeFaults.length === 0) setResult(null);
  }, [activeFaults.length]);

  const runFault = useCallback((tile: FaultTile) => {
    activateSimulatedFault(tile.id);
    if (tile.id === 'boot-panic') {
      setPanicError(new Error('[SIMULATED] Boot error / panic screen from the Admin Simulate errors page'));
      return;
    }
    if (tile.id === 'render-error') {
      setRenderError(new Error('[SIMULATED] Unhandled render error from the Admin Simulate errors page'));
      return;
    }
    setResult({ id: tile.id, message: RESULT_MESSAGES[tile.id] });
  }, []);

  if (panicError) {
    return (
      <CrashErrorBoundary>
        <ThrowSimulatedFault error={panicError} />
      </CrashErrorBoundary>
    );
  }
  if (renderError) {
    throw renderError;
  }

  const resultTile = result ? FAULT_TILES.find((tile) => tile.id === result.id) ?? null : null;

  return (
    <section className="space-y-5" aria-labelledby="simulate-errors-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]"
              aria-hidden="true"
            />
            <h1
              id="simulate-errors-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Simulate errors
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            Admin only. Each tile makes one real error path fail so you can see the recovery screen
            or banner. Nothing here corrupts or changes a saved record, and a reload clears every
            fault.
          </p>
        </div>
        <button type="button" className={BUTTON_CLASS} onClick={onBackToAdmin}>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <div className="rounded-2xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-3.5 text-xs leading-relaxed text-[var(--workspace-ink)]">
        <div className="flex items-start gap-2">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--workspace-terracotta)]"
            aria-hidden="true"
          />
          <p>
            Every simulated fault writes a <span className="font-mono font-semibold">SIMULATED</span>{' '}
            entry to the live diagnostic log. While any fault is active, the bar at the bottom of
            the screen says so and holds the one{' '}
            <span className="font-semibold">Stop all simulations</span> button. Reloading the page
            also clears every fault.
          </p>
        </div>
      </div>

      {result && resultTile ? (
        <section
          data-testid="simulation-result"
          aria-live="polite"
          className="space-y-3 rounded-2xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] p-4"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--workspace-terracotta)]"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-sm font-bold text-[var(--workspace-ink)]">
                {resultTile.title}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">{result.message}</p>
              <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                <span className="font-semibold text-[var(--workspace-ink)]">Recovery route:</span>{' '}
                {resultTile.recovery}
              </p>
            </div>
          </div>
          {resultTile.actions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {resultTile.actions.includes('backup') ? (
                <button type="button" className={BUTTON_CLASS} onClick={onBackToAdmin}>
                  Back Up Now
                </button>
              ) : null}
              {resultTile.actions.includes('hub') ? (
                <button
                  type="button"
                  className={BUTTON_CLASS}
                  onClick={() => onOpenRoute?.('importExport')}
                >
                  Import/Export
                </button>
              ) : null}
              {resultTile.actions.includes('developer') ? (
                <button
                  type="button"
                  className={BUTTON_CLASS}
                  onClick={() => onOpenRoute?.('development')}
                >
                  Developer
                </button>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="space-y-3" aria-labelledby="simulate-errors-tiles-title">
        <h2
          id="simulate-errors-tiles-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Fault tiles
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {FAULT_TILES.map((tile) => {
            const isActive = activeFaults.includes(tile.id);
            return (
              <article key={tile.id} className={`${CARD_CLASS} flex flex-col gap-3`}>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-[var(--workspace-ink)]">
                      {tile.title}
                    </h3>
                    {isActive ? (
                      <span className="inline-flex items-center rounded-full border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--workspace-ink)]">
                        Active
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">{tile.happens}</p>
                  <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                    <span className="font-semibold text-[var(--workspace-ink)]">Recovery route:</span>{' '}
                    {tile.recovery}
                  </p>
                </div>
                <div className="mt-auto">
                  <button
                    type="button"
                    className={`${BUTTON_CLASS} w-full`}
                    onClick={() => runFault(tile)}
                  >
                    {tile.title}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}
