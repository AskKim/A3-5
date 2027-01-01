/**
 * PART 1 — FOR HUMANS: Shared props contract for the Runtime & Sync panels.
 * PART 2 — FOR AI / DEVELOPERS: Shared props contract for the Runtime & Sync panels.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared props contract for the Runtime & Sync panels.
 */


import { CLASSES } from './developmentClasses';



const T = "text-[var(--workspace-muted)]";
const F = " font-sans font-medium " + T;

export const RUNTIME_CLS = {
  a: `p-2.5 ${CLASSES.i} border-[var(--workspace-border)]`,
  b: `${CLASSES.u} group-hover:text-[var(--workspace-ink)] pt-0.5`,
  c: `${CLASSES.n} ${CLASSES.v} p-4 sm:p-5 space-y-4`,
  e: "py-1.5 px-3"+F,
  f: `font-display text-lg ${CLASSES.e}`,
  h: "py-2 px-3"+F,
  i: `flex ${CLASSES.E}`,
  j: `w-4 h-4 ${CLASSES.m}`,
  k: `${CLASSES.A} mt-0.5`,
  l: "text-[10px] "+T,
  m: "font-mono font-bold tabular-nums mt-0.5",
  n: `font-mono text-[11px] ${CLASSES.J}`,
  o: CLASSES.s,
  p: CLASSES.c,
  q: `border ${CLASSES.o} overflow-hidden text-[11px]`,
  r: `font-mono ${CLASSES.c}`,
  s: "bg-[var(--workspace-canvas)]",
  t: CLASSES.e,
  u: "bg-[var(--workspace-surface)]",
  v: `pt-3 ${CLASSES.p} space-y-2`,
  w: "py-1.5 px-3 text-right",
  x: `${CLASSES.H} font-mono`,
  y: "grid grid-cols-1 lg:grid-cols-2 gap-5 items-start",
  z: `text-xs ${CLASSES.e}`,
  A: CLASSES.A,
  B: "w-full text-left border-collapse",
  C: T,
  D: "py-2 px-3 text-right",
} as const;

import type { Dispatch, SetStateAction } from 'react';
import type { BrowserMatrixEntry, DevelopmentScreenProps, LiveResourceSnapshot } from './developmentTypes';
import type { PausedBackgroundJob } from '../../app/ports/backgroundFreezeCoordinator';
import type { detectCurrentBrowserCompatibility } from '../../app/ports/deviceCapabilityDetector';
import type { usePwaUpdateStatus } from '../../app/ports/pwaUpdateManager';
import type { useConnectivityStatus } from '../../app/ports/storageProtection';
import type { DeveloperConsoleSubunitId } from '../../domain/developmentGuardrails';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { PlatformDiagnosticEvent } from '@engine/bridge/index';

export interface RuntimeSyncWorkspaceProps extends Pick<DevelopmentScreenProps, 'deviceId' | 'backupSyncStatus' | 'cloudSyncState' | 'onOpenImportExportHub'> {
  baseId: string;
  connectivity: ReturnType<typeof useConnectivityStatus>;
  pwaUpdate: ReturnType<typeof usePwaUpdateStatus>;
  platformBridge: ReturnType<typeof usePlatformBridge>;
  subunitOpen: Record<DeveloperConsoleSubunitId, boolean>;
  toggleSubunit: (id: DeveloperConsoleSubunitId) => void;
  liveResourceSnapshot: LiveResourceSnapshot;
  pendingOutboxCount: number | null;
  unresolvedConflictCount: number | null;
  updateCheckLock: ReturnType<typeof useAsyncSubmitLock>;
  handleUpdatePolicySelect: (rawPolicy: string) => void;
  updateCheckFeedback: string | null;
  setUpdateCheckFeedback: Dispatch<SetStateAction<string | null>>;
  browserMatrixEntries: BrowserMatrixEntry[];
  handleTerminateIdleWorker: () => void;
  activeBrowserCompat: ReturnType<typeof detectCurrentBrowserCompatibility>;
  workerActionFeedback: string | null;
  pausedJobs: PausedBackgroundJob[];
  setResourceTick: Dispatch<SetStateAction<number>>;
  nativeEvents: PlatformDiagnosticEvent[];
  refreshSyncCounters: () => Promise<void>;
}
