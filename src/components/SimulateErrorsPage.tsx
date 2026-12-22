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
 * from `simulatedFaults.ts`; no seam imports this module or its registry.
 *
 * This module deliberately has NO runtime imports: React, the crash boundary and the storage/log
 * services arrive as props from AdminScreen (wired by the Admin route). That keeps its lazy chunk
 * free of static import edges, so adding the page does not grow the static chunk graph, and the
 * page itself is ignored from the precache in vite.config.ts.
 */

import type React from 'react';
import type { ComponentType, ReactNode } from 'react';
import {
  activateSimulatedFault,
  configureSimulatedFaultServices,
  getActiveSimulatedFaults,
  subscribeSimulatedFaults,
  type SimulatedFaultId,
} from '../app/simulatedFaults';

export interface SimulateErrorsPageProps {
  onBackToAdmin: () => void;
  /** Opens an Admin recovery route the result names: Import/Export or Developer. */
  onOpenRoute?: (route: string) => void;
  /** React runtime handed over by AdminScreen so the page chunk imports nothing. */
  React: typeof React;
  /** The app's real CrashErrorBoundary, bundled in the boot chunk. */
  CrashErrorBoundary: ComponentType<{ children: ReactNode }>;
  /** Returns the live diagnostics port used to write the SIMULATED entries. */
  getDiagnosticsPort: () => {
    logDiagnosticEvent: (params: {
      level: 'warn';
      category: 'storage' | 'memory' | 'runtime' | 'lifecycle' | 'react';
      message: string;
      details: { simulated: true; fault: string };
    }) => unknown;
  };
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
      'The crash screen shows Reload App, Try Recovering Screen, Clear Cache and Reset and Download Logs Only (.TXT).',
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

function ThrowSimulatedFault({ error }: { error: Error }): ReactNode {
  throw error;
}

export function SimulateErrorsPage(props: SimulateErrorsPageProps) {
  const R = props.React;
  const h = R.createElement;
  configureSimulatedFaultServices({
    logDiagnosticEvent: (params) => props.getDiagnosticsPort().logDiagnosticEvent(params),
  });
  const activeFaults = R.useSyncExternalStore(
    subscribeSimulatedFaults,
    getActiveSimulatedFaults,
    getActiveSimulatedFaults
  );
  const [result, setResult] = R.useState<FaultResult | null>(null);
  const [panicError, setPanicError] = R.useState<Error | null>(null);
  const [renderError, setRenderError] = R.useState<Error | null>(null);

  R.useEffect(() => {
    if (activeFaults.length === 0) setResult(null);
  }, [activeFaults.length]);

  const runFault = R.useCallback((tile: FaultTile) => {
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
    return h(props.CrashErrorBoundary, null, h(ThrowSimulatedFault, { error: panicError }));
  }
  if (renderError) {
    throw renderError;
  }

  const resultTile = result ? FAULT_TILES.find((tile) => tile.id === result.id) ?? null : null;

  const warningGlyph = (className: string) =>
    h('span', { className, 'aria-hidden': 'true' }, '⚠');

  const header = h(
    'header',
    { className: `${CARD_CLASS} flex flex-wrap items-start justify-between gap-3` },
    h(
      'div',
      { className: 'min-w-0 space-y-1' },
      h(
        'div',
        { className: 'flex items-center gap-2' },
        warningGlyph('h-5 w-5 shrink-0 text-[var(--workspace-sage)]'),
        h(
          'h1',
          {
            id: 'simulate-errors-title',
            className: 'font-display text-xl font-bold text-[var(--workspace-ink)]',
          },
          'Simulate errors'
        )
      ),
      h(
        'p',
        { className: 'max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]' },
        'Admin only. Each tile makes one real error path fail so you can see the recovery screen or banner. Nothing here corrupts or changes a saved record, and a reload clears every fault.'
      )
    ),
    h(
      'button',
      { type: 'button', className: BUTTON_CLASS, onClick: props.onBackToAdmin },
      h('span', { 'aria-hidden': 'true' }, '←'),
      h('span', null, 'Back to Admin')
    )
  );

  const notice = h(
    'div',
    {
      className:
        'rounded-2xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-3.5 text-xs leading-relaxed text-[var(--workspace-ink)]',
    },
    h(
      'div',
      { className: 'flex items-start gap-2' },
      warningGlyph('mt-0.5 h-4 w-4 shrink-0 text-[var(--workspace-terracotta)]'),
      h(
        'p',
        null,
        'Every simulated fault writes a ',
        h('span', { className: 'font-mono font-semibold' }, 'SIMULATED'),
        ' entry to the live diagnostic log. While any fault is active, the bar at the bottom of the screen says so and holds the one ',
        h('span', { className: 'font-semibold' }, 'Stop all simulations'),
        ' button. Reloading the page also clears every fault.'
      )
    )
  );

  const resultSection =
    result && resultTile
      ? h(
          'section',
          {
            'data-testid': 'simulation-result',
            'aria-live': 'polite',
            className:
              'space-y-3 rounded-2xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] p-4',
          },
          result.id === 'storage-full'
            ? h(
                'div',
                {
                  role: 'alert',
                  className:
                    'rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-3 text-xs font-semibold text-[var(--workspace-ink)]',
                },
                'The device is full, so the last save did not reach storage. Export a backup now.'
              )
            : null,
          h(
            'div',
            { className: 'flex items-start gap-2' },
            warningGlyph('mt-0.5 h-4 w-4 shrink-0 text-[var(--workspace-terracotta)]'),
            h(
              'div',
              { className: 'min-w-0 space-y-1' },
              h(
                'h2',
                { className: 'font-display text-sm font-bold text-[var(--workspace-ink)]' },
                resultTile.title
              ),
              h(
                'p',
                { className: 'text-xs leading-relaxed text-[var(--workspace-ink)]' },
                result.message
              ),
              h(
                'p',
                { className: 'text-[11px] leading-relaxed text-[var(--workspace-muted)]' },
                h(
                  'span',
                  { className: 'font-semibold text-[var(--workspace-ink)]' },
                  'Recovery route:'
                ),
                ' ',
                resultTile.recovery
              )
            )
          ),
          resultTile.actions.length > 0
            ? h(
                'div',
                { className: 'flex flex-wrap items-center gap-2' },
                resultTile.actions.includes('backup')
                  ? h(
                      'button',
                      { type: 'button', className: BUTTON_CLASS, onClick: props.onBackToAdmin },
                      'Back Up Now'
                    )
                  : null,
                resultTile.actions.includes('hub')
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: BUTTON_CLASS,
                        onClick: () => props.onOpenRoute?.('importExport'),
                      },
                      'Import/Export'
                    )
                  : null,
                resultTile.actions.includes('developer')
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: BUTTON_CLASS,
                        onClick: () => props.onOpenRoute?.('development'),
                      },
                      'Developer'
                    )
                  : null
              )
            : null
        )
      : null;

  const tiles = h(
    'section',
    { className: 'space-y-3', 'aria-labelledby': 'simulate-errors-tiles-title' },
    h(
      'h2',
      {
        id: 'simulate-errors-tiles-title',
        className: 'font-display text-sm font-bold text-[var(--workspace-ink)]',
      },
      'Fault tiles'
    ),
    h(
      'div',
      { className: 'grid gap-3 sm:grid-cols-2' },
      ...FAULT_TILES.map((tile) => {
        const isActive = activeFaults.includes(tile.id);
        return h(
          'article',
          { key: tile.id, className: `${CARD_CLASS} flex flex-col gap-3` },
          h(
            'div',
            { className: 'space-y-1' },
            h(
              'div',
              { className: 'flex flex-wrap items-center gap-2' },
              h(
                'h3',
                { className: 'font-display text-sm font-bold text-[var(--workspace-ink)]' },
                tile.title
              ),
              isActive
                ? h(
                    'span',
                    {
                      className:
                        'inline-flex items-center rounded-full border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--workspace-ink)]',
                    },
                    'Active'
                  )
                : null
            ),
            h(
              'p',
              { className: 'text-xs leading-relaxed text-[var(--workspace-ink)]' },
              tile.happens
            ),
            h(
              'p',
              { className: 'text-[11px] leading-relaxed text-[var(--workspace-muted)]' },
              h('span', { className: 'font-semibold text-[var(--workspace-ink)]' }, 'Recovery route:'),
              ' ',
              tile.recovery
            )
          ),
          h(
            'div',
            { className: 'mt-auto' },
            h(
              'button',
              {
                type: 'button',
                className: `${BUTTON_CLASS} w-full`,
                onClick: () => runFault(tile),
              },
              tile.title
            )
          )
        );
      })
    )
  );

  return h(
    'section',
    { className: 'space-y-5', 'aria-labelledby': 'simulate-errors-title' },
    header,
    notice,
    resultSection,
    tiles
  );
}
