/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the diagnostics summary, tracks the current route, saves settings changes and records session heartbeats.
 * PART 2 — FOR AI / DEVELOPERS: Diagnostics summary, route tracking, config updates and session heartbeat.
 */

import type {
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticSummary,
  SessionHeartbeat,
} from './shared';
import {
  CONFIG_STORAGE_KEY,
  SESSION_HEARTBEAT_KEY,
  SESSION_ID,
  SESSION_STARTED_AT_MS,
  getCurrentRoute,
  setCurrentRoute,
} from './shared';
import { getDiagnosticConfig, normalizeSupportEmail } from './config';
import { getSafeLocalStorage } from '../storageProbes';
import { listDiagnosticLogs, pruneExpiredDiagnosticLogs } from './idbLogHistory';
import { notifySubscribers } from './eventBus';
import { captureMemoryAndStorageSample, captureMemorySample } from './memory';

/** Records the active route on subsequent diagnostic entries. */
export function setCurrentDiagnosticRoute(route: string): void {
  setCurrentRoute(route || 'unknown');
  const hidden =
    typeof document !== 'undefined' && document.visibilityState === 'hidden';
  updateSessionHeartbeat(true, hidden);
}

/** Patches and persists the diagnostic config. */
export function updateDiagnosticConfig(patch: Partial<DiagnosticConfig>): DiagnosticConfig {
  const next: DiagnosticConfig = {
    ...getDiagnosticConfig(),
    ...patch,
  };
  next.supportEmail = normalizeSupportEmail(next.supportEmail);
  if (next.retentionDays !== 3 && next.retentionDays !== 7 && next.retentionDays !== 14) {
    next.retentionDays = 7;
  }
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota issue while saving config
    }
  }
  void pruneExpiredDiagnosticLogs();
  notifySubscribers();
  return next;
}

/** Aggregates counts, retention and memory state for the diagnostics screen. */
export async function getDiagnosticSummary(
  prefetchedEntries?: DiagnosticLogEntry[]
): Promise<DiagnosticSummary> {
  const entries = prefetchedEntries ?? (await listDiagnosticLogs());
  const cfg = getDiagnosticConfig();
  const currentMemory = await captureMemoryAndStorageSample();
  const errorCount = entries.filter((e) => e.level === 'error' || e.level === 'fatal').length;
  const memoryWarningCount = entries.filter(
    (e) => e.category === 'memory' && (e.level === 'warn' || e.level === 'error' || e.level === 'fatal')
  ).length;
  const crashCount = entries.filter(
    (e) => e.level === 'fatal' || e.category === 'react'
  ).length;

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const ua = nav?.userAgent || 'Unknown browser';
  const cores = nav?.hardwareConcurrency ? `${nav.hardwareConcurrency} cores` : 'unknown cores';
  const viewport =
    typeof window !== 'undefined'
      ? `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio || 1}x`
      : 'non-DOM';

  return {
    totalEntries: entries.length,
    errorCount,
    memoryWarningCount,
    crashCount,
    oldestEntryIso: entries.length ? entries[entries.length - 1].timestampIso : null,
    newestEntryIso: entries.length ? entries[0].timestampIso : null,
    currentMemory,
    config: cfg,
    sessionId: SESSION_ID,
    userAgent: ua,
    platformInfo: `${viewport} · ${cores}${currentMemory.deviceMemoryGb ? ` · ${currentMemory.deviceMemoryGb}GB RAM` : ''}`,
  };
}

export function getCurrentDiagnosticRoute(): string {
  return getCurrentRoute();
}

export function updateSessionHeartbeat(active: boolean, backgrounded = false): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    const mem = captureMemorySample();
    const hb: SessionHeartbeat = {
      sessionId: SESSION_ID,
      active,
      backgrounded: active && backgrounded,
      startedAtMs: SESSION_STARTED_AT_MS,
      lastAliveMs: Date.now(),
      lastRoute: getCurrentRoute(),
      lastHeapPercent: mem.heapPercent,
      lastHeapBytes: mem.usedHeapBytes,
    };
    ls.setItem(SESSION_HEARTBEAT_KEY, JSON.stringify(hb));
  } catch {
    // Ignore storage quota / private mode
  }
}
