/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The queue of error notices that pop up while the app runs: timers, duplicate suppression and who listens for them.
 * PART 2 — FOR AI / DEVELOPERS: Async error toast queue, timers, deduplication and subscribers.
 */

import type { AsyncErrorNotice, DiagnosticCategory } from './shared';
import {
  ASYNC_TOAST_AUTO_DISMISS_MS,
  ASYNC_TOAST_DEDUPE_MS,
  MAX_ACTIVE_ASYNC_TOASTS,
  getCurrentRoute,
} from './shared';
import { generateUuid } from '../../domain/models';
import { isBootStable, recordBootEntry } from '../bootLog';
import { sanitizeLogString } from './sanitize';

const asyncToastSubscribers = new Set<(notices: AsyncErrorNotice[]) => void>();
let activeAsyncToasts: AsyncErrorNotice[] = [];
const asyncToastTimers = new Map<string, ReturnType<typeof setTimeout>>();
const lastToastBySignature = new Map<string, number>();

function notifyAsyncToastSubscribers(): void {
  const snapshot = [...activeAsyncToasts];
  for (const cb of asyncToastSubscribers) {
    try {
      cb(snapshot);
    } catch {
      // Never let UI subscriber crash error toast emitter
    }
  }
}

/** Current async error toasts, newest first. */
export function getActiveAsyncErrorToasts(): AsyncErrorNotice[] {
  return [...activeAsyncToasts];
}

/** Dismisses one async error toast. */
export function dismissAsyncErrorToast(id: string): void {
  const timer = asyncToastTimers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    asyncToastTimers.delete(id);
  }
  const next = activeAsyncToasts.filter((t) => t.id !== id);
  if (next.length !== activeAsyncToasts.length) {
    activeAsyncToasts = next;
    notifyAsyncToastSubscribers();
  }
}

/** Notifies when the async error toast list changes. */
export function subscribeAsyncErrorToasts(
  callback: (notices: AsyncErrorNotice[]) => void
): () => void {
  asyncToastSubscribers.add(callback);
  try {
    callback([...activeAsyncToasts]);
  } catch {
    // Ignore initial callback error
  }
  return () => {
    asyncToastSubscribers.delete(callback);
  };
}

/**
 * Emits a deduplicated, memory-bounded UI notice for uncaught async errors or paused background work.
 * Minor warnings auto-dismiss after 9s; severity issues (storage/quota/memory/write failure) remain
 * sticky until dismissed.
 */
export function emitAsyncErrorToast(params: {
  title: string;
  detail: string;
  severity: 'warning' | 'error';
  sticky?: boolean;
  category?: DiagnosticCategory;
  canOpenDiagnostics?: boolean;
  canOpenBackups?: boolean;
  actionLabel?: string;
  actionJobId?: string;
}): AsyncErrorNotice | null {
  const cleanTitle = sanitizeLogString(params.title, 120);
  const cleanDetail = sanitizeLogString(params.detail, 260);
  const signature = `${params.severity}|${cleanTitle}|${cleanDetail}`.toLowerCase();
  const now = Date.now();

  const lastShown = lastToastBySignature.get(signature);
  if (lastShown !== undefined && now - lastShown < ASYNC_TOAST_DEDUPE_MS) {
    return null;
  }
  lastToastBySignature.set(signature, now);
  if (lastToastBySignature.size > 32) {
    // Keep signature map tightly bounded
    const oldestKey = lastToastBySignature.keys().next().value;
    if (oldestKey !== undefined) {
      lastToastBySignature.delete(oldestKey);
    }
  }

  // Nothing raised while the app is still opening may auto-vanish: before the workspace has
  // painted, a keeper cannot read a toast that dismisses itself in nine seconds. It also goes into
  // the boot record, because the toast is the only place some failures are ever reported.
  const bootInProgress = !isBootStable();
  const sticky = params.sticky ?? (params.severity === 'error' || bootInProgress);
  if (bootInProgress) {
    recordBootEntry({
      kind: 'notice',
      raised: params.title,
      message: params.detail,
      screen: getCurrentRoute(),
    });
  }
  const notice: AsyncErrorNotice = {
    id: generateUuid(),
    timestampMs: now,
    title: cleanTitle,
    detail: cleanDetail,
    severity: params.severity,
    sticky,
    category: params.category || 'promise',
    canOpenDiagnostics: params.canOpenDiagnostics ?? params.severity === 'error',
    canOpenBackups: params.canOpenBackups ?? false,
    actionLabel: params.actionLabel,
    actionJobId: params.actionJobId,
  };

  while (activeAsyncToasts.length >= MAX_ACTIVE_ASYNC_TOASTS) {
    // Drop oldest non-sticky notice first, otherwise oldest notice
    const nonStickyIdx = activeAsyncToasts.findIndex((t) => !t.sticky);
    const dropIdx = nonStickyIdx >= 0 ? nonStickyIdx : 0;
    const [dropped] = activeAsyncToasts.splice(dropIdx, 1);
    if (dropped) {
      const oldTimer = asyncToastTimers.get(dropped.id);
      if (oldTimer !== undefined) {
        clearTimeout(oldTimer);
        asyncToastTimers.delete(dropped.id);
      }
    }
  }

  activeAsyncToasts = [...activeAsyncToasts, notice];
  if (!sticky) {
    const timer = setTimeout(() => {
      asyncToastTimers.delete(notice.id);
      dismissAsyncErrorToast(notice.id);
    }, ASYNC_TOAST_AUTO_DISMISS_MS);
    asyncToastTimers.set(notice.id, timer);
  }
  notifyAsyncToastSubscribers();
  return notice;
}

/** Clears toast state between tests. */
export function resetAsyncErrorToastsForTests(): void {
  for (const timer of asyncToastTimers.values()) {
    clearTimeout(timer);
  }
  asyncToastTimers.clear();
  lastToastBySignature.clear();
  activeAsyncToasts = [];
  notifyAsyncToastSubscribers();
}
