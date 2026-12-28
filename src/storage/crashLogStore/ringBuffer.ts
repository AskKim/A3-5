/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Filters console noise, tidies saved log entries and keeps a small synchronous log and emergency session trace.
 * PART 2 — FOR AI / DEVELOPERS: Console-noise filter, stored-entry normalization, synchronous localStorage ring and emergency
 * session trace.
 */

import type { DiagnosticLogEntry } from './shared';
import {
  EMERGENCY_SESSION_TRACE_KEY,
  MAX_EMERGENCY_SESSION_ENTRIES,
  MAX_RING_ENTRIES,
  RING_STORAGE_KEY,
  getCutoffTimestampMs,
} from './shared';
import { getDiagnosticConfig } from './config';
import { sanitizeLogString } from './sanitize';
import { getSafeLocalStorage, getSafeSessionStorage } from '../storageProbes';

/** Filters noisy console messages that are not worth retaining. */
export function shouldIgnoreConsoleDiagnosticMessage(message: string): boolean {
  const trimmed = String(message || '').trim();
  if (!trimmed) return false;
  // Vite dev-client logs harmless WebSocket messages when HMR/WS is disabled behind an HTTP preview proxy
  return /^\[vite\]\s+(?:failed to connect to websocket|server connection lost|connecting\.\.\.)/i.test(
    trimmed
  );
}

/** Validates a stored entry and drops ignored console noise. */
export function normalizeStoredDiagnosticEntry(
  entry: DiagnosticLogEntry | null | undefined
): DiagnosticLogEntry | null {
  if (!entry || typeof entry.id !== 'string' || typeof entry.timestampMs !== 'number') {
    return null;
  }
  if (entry.category === 'console' && shouldIgnoreConsoleDiagnosticMessage(entry.message)) {
    return null;
  }
  if (
    entry.category === 'memory' &&
    /^Previous session \([^)]+\) terminated unexpectedly without clean pagehide/i.test(
      entry.message || ''
    )
  ) {
    let heapPct: number | null = null;
    if (entry.details) {
      try {
        const parsed = JSON.parse(entry.details) as { lastHeapPercent?: unknown };
        if (typeof parsed.lastHeapPercent === 'number' && Number.isFinite(parsed.lastHeapPercent)) {
          heapPct = parsed.lastHeapPercent;
        }
      } catch {
        // Ignore unparseable details JSON
      }
    }
    if (heapPct === null) {
      const match = /JS heap\s+([0-9]+(?:\.[0-9]+)?)%/i.exec(entry.message || '');
      if (match) {
        heapPct = Number(match[1]);
      }
    }
    if (heapPct === null || heapPct < 70) {
      return {
        ...entry,
        category: 'lifecycle',
        level: entry.level === 'error' || entry.level === 'fatal' ? 'warn' : entry.level,
      };
    }
  }
  return entry;
}

export function readRingBuffer(): DiagnosticLogEntry[] {
  const ls = getSafeLocalStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(RING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = getCutoffTimestampMs(getDiagnosticConfig().retentionDays);
    const normalized: DiagnosticLogEntry[] = [];
    for (const item of parsed) {
      const clean = normalizeStoredDiagnosticEntry(item as DiagnosticLogEntry);
      if (clean && clean.timestampMs >= cutoff) {
        normalized.push(clean);
      }
    }
    return normalized;
  } catch {
    // Absence is the answer: unreadable crash-log list returns empty.
    return [];
  }
}

/** Reads the synchronous session trace written before a crash. */
export function readEmergencySessionTrace(
  sessionStore: Pick<Storage, 'getItem'> | null | undefined = getSafeSessionStorage()
): DiagnosticLogEntry[] {
  if (!sessionStore) return [];
  try {
    const raw = sessionStore.getItem(EMERGENCY_SESSION_TRACE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item: unknown): item is DiagnosticLogEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { id?: unknown }).id === 'string' &&
        typeof (item as { timestampMs?: unknown }).timestampMs === 'number'
    );
  } catch {
    // Absence is the answer: unreadable emergency session trace returns empty.
    return [];
  }
}

/** Clears the emergency session trace after it is imported. */
export function clearEmergencySessionTrace(
  sessionStore: Pick<Storage, 'removeItem'> | null | undefined = getSafeSessionStorage()
): void {
  if (!sessionStore) return;
  try {
    sessionStore.removeItem(EMERGENCY_SESSION_TRACE_KEY);
  } catch {
    // Ignore
  }
}

/** Writes a compact entry synchronously so it survives a tab kill. */
export function writeEmergencySessionTraceSync(
  entry: DiagnosticLogEntry,
  sessionStore: Pick<Storage, 'getItem' | 'setItem'> | null | undefined = getSafeSessionStorage()
): boolean {
  if (!sessionStore) return false;
  const compactEntry: DiagnosticLogEntry = {
    id: entry.id,
    timestampIso: entry.timestampIso,
    timestampMs: entry.timestampMs,
    sessionId: entry.sessionId,
    level: entry.level,
    category: entry.category,
    route: entry.route,
    message: sanitizeLogString(entry.message, 240),
    stack: entry.stack ? sanitizeLogString(entry.stack, 240) : undefined,
  };
  try {
    const existing = readEmergencySessionTrace(sessionStore).filter((e) => e.id !== entry.id);
    const next = [...existing, compactEntry].slice(-MAX_EMERGENCY_SESSION_ENTRIES);
    sessionStore.setItem(EMERGENCY_SESSION_TRACE_KEY, JSON.stringify(next));
    return true;
  } catch {
    // Fallback: trimmed single-entry emergency trace when full trace exceeds quota.
    try {
      sessionStore.setItem(EMERGENCY_SESSION_TRACE_KEY, JSON.stringify([compactEntry]));
      return true;
    } catch {
      // Best-effort cleanup/fallback: sessionStorage unavailable; must not recurse into logger.
      return false;
    }
  }
}

export function writeRingBufferSync(entry: DiagnosticLogEntry): void {
  let localWriteOk = false;
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      const existing = readRingBuffer();
      const cutoff = getCutoffTimestampMs(getDiagnosticConfig().retentionDays);
      const filtered = [
        ...existing.filter((e) => e.id !== entry.id && e.timestampMs >= cutoff),
        entry,
      ].slice(-MAX_RING_ENTRIES);
      ls.setItem(RING_STORAGE_KEY, JSON.stringify(filtered));
      localWriteOk = true;
    } catch {
      // If localStorage is completely full, trim aggressively and retry once
      try {
        ls.setItem(RING_STORAGE_KEY, JSON.stringify([entry]));
        localWriteOk = true;
      } catch {
        // Best-effort mirror: localStorage failure must not recurse into crash logger.
        localWriteOk = false;
      }
    }
  }
  if (!localWriteOk) {
    writeEmergencySessionTraceSync(entry);
  }
}
