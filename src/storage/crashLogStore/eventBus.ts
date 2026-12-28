/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the newest debug messages in memory and tells listeners when the diagnostic log changes.
 * PART 2 — FOR AI / DEVELOPERS: In-memory debug ring and diagnostic-log subscribers for the crash log store.
 */

import type { DiagnosticLogEntry } from './shared';
import { MAX_IN_MEMORY_DEBUG_ENTRIES } from './shared';

const inMemoryDebugEntries: DiagnosticLogEntry[] = [];

/** Adds one debug entry to the in-memory ring, capped at the newest MAX_IN_MEMORY_DEBUG_ENTRIES. */
export function appendInMemoryDebugEntry(entry: DiagnosticLogEntry): void {
  inMemoryDebugEntries.push(entry);
  while (inMemoryDebugEntries.length > MAX_IN_MEMORY_DEBUG_ENTRIES) {
    inMemoryDebugEntries.shift();
  }
}

export function getInMemoryDebugEntries(): DiagnosticLogEntry[] {
  return inMemoryDebugEntries;
}

export function clearInMemoryDebugEntries(): void {
  inMemoryDebugEntries.length = 0;
}

const subscribers = new Set<() => void>();

export function notifySubscribers(): void {
  for (const cb of subscribers) {
    try {
      cb();
    } catch {
      // Never let a diagnostic subscriber crash logging
    }
  }
}

/** Notifies after new diagnostic entries are written. */
export function subscribeDiagnosticLogs(callback: () => void): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}
