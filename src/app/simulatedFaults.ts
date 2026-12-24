/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The in-memory switch list behind the Admin Simulate errors page. A fault
 * lives only in this page's memory, so a reload clears every one of them. While any fault is on,
 * a small bar at the bottom of the screen says SIMULATED and carries the one Stop all simulations
 * button. Every simulated fault is recorded in the live diagnostic log with a SIMULATED tag.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin-only simulation registry (`src/app/simulatedFaults.ts`). Imported only by
 * `SimulateErrorsPage`, so a keeper build leaves it out with the Admin route. Storage, network and
 * OCR seams do not import this module: they read the bridge installed on `globalThis` as
 * `__PEDIGREE_SIMULATED_FAULTS__`, keeping the keeper build free of simulation code. Nothing is
 * written to localStorage, sessionStorage or IndexedDB; a reload starts with an empty set.
 */

export type SimulatedFaultId =
  | 'save-did-not-hold'
  | 'storage-full'
  | 'array-buffer'
  | 'ocr-failure'
  | 'offline'
  | 'update-check-failure'
  | 'boot-panic'
  | 'render-error';

export interface SimulatedFaultBridge {
  isActive: (id: string) => boolean;
  record: (id: string, detail: string) => void;
  /** Seam helper: throws the right save error when a storage fault is active. */
  saveFault: (lane: string, byteLength: number) => void;
}

export interface SimulatedFaultServices {
  logDiagnosticEvent: (params: {
    level: 'warn';
    category: 'storage' | 'memory' | 'runtime' | 'lifecycle' | 'react';
    message: string;
    details: { simulated: true; fault: string };
  }) => unknown;
}

let services: SimulatedFaultServices | null = null;

/** The page hands over the real storage-warning and diagnostics hooks when it mounts. */
export function configureSimulatedFaultServices(next: SimulatedFaultServices): void {
  services = next;
}

const FAULT_LABELS: Record<SimulatedFaultId, string> = {
  'save-did-not-hold': 'Save did not hold',
  'storage-full': 'Storage full',
  'array-buffer': 'ArrayBuffer allocation failure',
  'ocr-failure': 'OCR failure',
  offline: 'Offline',
  'update-check-failure': 'Update-check failure',
  'boot-panic': 'Boot error / panic screen',
  'render-error': 'Unhandled render error',
};

const FAULT_CATEGORIES: Record<
  SimulatedFaultId,
  'storage' | 'memory' | 'runtime' | 'lifecycle' | 'react'
> = {
  'save-did-not-hold': 'storage',
  'storage-full': 'storage',
  'array-buffer': 'memory',
  'ocr-failure': 'runtime',
  offline: 'lifecycle',
  'update-check-failure': 'lifecycle',
  'boot-panic': 'react',
  'render-error': 'react',
};

const MARKER_ATTR = 'data-simulated-fault-marker';
const active = new Set<SimulatedFaultId>();
let snapshot: readonly SimulatedFaultId[] = [];
const listeners = new Set<() => void>();
let markerElement: HTMLElement | null = null;

function publish(): void {
  snapshot = [...active];
  for (const listener of listeners) listener();
}

function logSimulated(faultId: SimulatedFaultId, detail: string): void {
  services?.logDiagnosticEvent({
    level: 'warn',
    category: FAULT_CATEGORIES[faultId],
    message: `SIMULATED ${faultId}: ${detail}`,
    details: { simulated: true, fault: faultId },
  });
}

function saveFault(lane: string, byteLength: number): void {
  if (active.has('save-did-not-hold')) {
    logSimulated('save-did-not-hold', 'Database save refused before writing');
    const error = new Error(
      'The save did not hold: simulated IndexedDB write failure. Your last saved records are kept.'
    );
    error.name = 'DatabaseSaveError';
    throw error;
  }
  if (active.has('storage-full')) {
    logSimulated('storage-full', 'Database save stopped at the quota check');
    const error = new Error(
      'SIMULATED storage full: browser storage quota reached (QuotaExceededError).'
    ) as Error & { code?: number };
    error.name = 'QuotaExceededError';
    error.code = 22;
    throw error;
  }
  if (active.has('array-buffer')) {
    logSimulated('array-buffer', 'Database save stopped at the buffer allocation');
    throw new RangeError(
      'ArrayBuffer allocation failed: simulated buffer overrun / out of memory.'
    );
  }
}

function installBridge(): void {
  (globalThis as unknown as { __PEDIGREE_SIMULATED_FAULTS__?: SimulatedFaultBridge })
    .__PEDIGREE_SIMULATED_FAULTS__ = {
    isActive: (id) => active.has(id as SimulatedFaultId),
    record: (id, detail) => {
      logSimulated(id as SimulatedFaultId, detail);
    },
    saveFault,
  };
}

function dispatchWindowEvent(name: 'online' | 'offline'): void {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(name));
  } catch {
    // A missing window (Node test) has no connectivity listeners to wake.
  }
}

function handleStopSimulatedFaultsClick(): void {
  stopAllSimulatedFaults();
}

function syncMarker(): void {
  if (typeof document === 'undefined' || !document.body) return;
  if (active.size === 0) {
    markerElement?.removeEventListener('click', handleStopSimulatedFaultsClick);
    markerElement?.remove();
    markerElement = null;
    document.querySelectorAll(`[${MARKER_ATTR}]`).forEach((element) => element.remove());
    return;
  }
  if (!markerElement || !markerElement.isConnected) {
    markerElement = document.createElement('div');
    markerElement.setAttribute(MARKER_ATTR, '');
    markerElement.setAttribute('role', 'status');
    markerElement.setAttribute('aria-live', 'polite');
    markerElement.style.cssText = [
      'position:fixed',
      'left:50%',
      'bottom:12px',
      'transform:translateX(-50%)',
      'z-index:9999',
      'max-width:calc(100vw - 24px)',
      'display:flex',
      'flex-wrap:wrap',
      'align-items:center',
      'justify-content:center',
      'gap:8px',
      'padding:8px 12px',
      'border-radius:12px',
      'border:1px solid var(--workspace-terracotta, #a64826)',
      'background:var(--workspace-terracotta-tint, #f5e1d5)',
      'color:var(--workspace-ink, #241e18)',
      'font:600 12px/1.4 system-ui, sans-serif',
      'box-shadow:0 4px 16px rgba(0,0,0,0.18)',
    ].join(';');
    document.body.appendChild(markerElement);
  }
  markerElement.textContent = '';
  const label = document.createElement('span');
  const names = [...active].map((id) => FAULT_LABELS[id]).join(', ');
  label.textContent = `SIMULATED FAULT ACTIVE: ${names}. Test faults only; reload clears them.`;
  const stop = document.createElement('button');
  stop.type = 'button';
  stop.textContent = 'Stop all simulations';
  stop.style.cssText = [
    'min-height:32px',
    'padding:4px 10px',
    'border-radius:8px',
    'border:1px solid var(--workspace-border, #cfc0a8)',
    'background:var(--workspace-surface, #faf5eb)',
    'color:var(--workspace-ink, #241e18)',
    'font:600 12px/1.2 system-ui, sans-serif',
    'cursor:pointer',
  ].join(';');
  stop.addEventListener('click', handleStopSimulatedFaultsClick);
  markerElement.append(label, stop);
}

function refresh(): void {
  publish();
  syncMarker();
}

/** Turns one simulated fault on. Idempotent: pressing the tile twice keeps one active entry. */
export function activateSimulatedFault(id: SimulatedFaultId): void {
  if (active.has(id)) return;
  active.add(id);
  refresh();
  if (id === 'offline') dispatchWindowEvent('offline');
  logSimulated(id, `${FAULT_LABELS[id]} armed from the Admin Simulate errors page`);
}

/** Writes one SIMULATED entry when a seam actually rejects a call. */
export function recordSimulatedFaultTrigger(id: SimulatedFaultId, detail: string): void {
  logSimulated(id, detail);
}

/** Clears every active simulated fault, the marker and any simulated storage warning. */
export function stopAllSimulatedFaults(): void {
  if (active.size === 0) {
    syncMarker();
    return;
  }
  const wasOffline = active.has('offline');
  active.clear();
  refresh();
  if (wasOffline) dispatchWindowEvent('online');
}

/** Test helper: the same clean state a reload gives. */
export function resetSimulatedFaultsForTests(): void {
  stopAllSimulatedFaults();
}

export function getActiveSimulatedFaults(): readonly SimulatedFaultId[] {
  return snapshot;
}

export function subscribeSimulatedFaults(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: the global bridge a seam reads. */
export function getSimulatedFaultBridge(): SimulatedFaultBridge | undefined {
  return (globalThis as unknown as { __PEDIGREE_SIMULATED_FAULTS__?: SimulatedFaultBridge })
    .__PEDIGREE_SIMULATED_FAULTS__;
}

// A fresh module load (a real reload, or a test resetting modules) starts empty and keeps only
// the bridge; a marker left by an older module instance in a test is removed here.
if (typeof document !== 'undefined') {
  document.querySelectorAll(`[${MARKER_ATTR}]`).forEach((element) => element.remove());
}
installBridge();
syncMarker();
