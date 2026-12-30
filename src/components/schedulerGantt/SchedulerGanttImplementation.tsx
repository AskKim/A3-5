/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A drag-and-drop timeline of upcoming workspace work, with priority warnings and a panel for reconciling changes between devices.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive Drag-and-Drop Scheduler Gantt Timeline, Smart Priority Escalation,
 * and Local P2P / LAN Outbox Reconciliation Panel (`src/components/SchedulerGantt.tsx`).
 */

import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderSync,
  Layers,
  Printer,
  Radio,
  RefreshCw,
  Send,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import React, { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  GanttBarItem,
  buildGanttTimeline,
  GanttGroupingMode,
  GanttWindowDays,
  resizeTaskStartDateByDays,
  shiftTaskDatesByDays,
} from '../../domain/scheduler';
import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import {
  addDaysIso,
  Animal,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  formatReadableDate,
  SpeciesProfile,
  todayDateIso,
} from '../../domain/models';
import {
  createP2pAckWireMessage,
  createP2pDeltaWireMessage,
  decodeP2pSignalToken,
  deriveP2pPairingSas,
  P2pReconciliationSummary,
  P2pWireMessage,
  parseP2pWireOrDeltaPayload,
} from '../../domain/p2pSyncProtocol';
import { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { BackupSyncStatus } from '../../app/ports/localSyncChannels';
import {
  createLanP2pSession,
  LanP2pSessionController,
  LanP2pSessionState,
  reconcileWithPickedSyncFolder,
  supportsLanWebRtcP2p,
} from '../../app/ports/p2pLanChannel';
import { copyTextWithFallback } from '@utils/webFileActions';
import type { GanttPrintDays, GanttPrintEvent } from '../../domain/ganttPrintSheet';
import {
  SHARED_CLASS_1,
  SHARED_CLASS_3,
  SHARED_CLASS_4,
  SHARED_CLASS_6,
  SHARED_CLASS_7,
  SHARED_CLASS_8,
  SHARED_CLASS_9,
  SHARED_CLASS_10,
  type ActiveDragState,
} from './shared';
import { renderSchedulerGanttP2pDrawer } from './SchedulerGanttP2pDrawer';

const SHARED_CLASS_2 = 'min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-mono text-[11px]';
const SHARED_CLASS_5 = 'min-h-[30px] min-w-[30px] rounded-md hover:bg-[var(--workspace-subtle)] flex items-center justify-center';
import { renderSchedulerGanttChart } from './SchedulerGanttChart';

const PrintPreviewModal = lazy(() =>
  import('../PrintPreviewModal').then((module) => ({ default: module.PrintPreviewModal }))
);


interface SchedulerGanttProps {
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  tasks: WorkspaceTask[];
  breedings: BreedingRecord[];
  settings: WorkspaceSettings;
  deviceId: string;
  syncOperations: SyncOperation[];
  syncConflicts: SyncConflictEntry[];
  backupSyncStatus?: BackupSyncStatus | null;
  masterBackupJson?: string;
  /** `p2p-sync` is a module: when it is hidden the LAN drawer and its trigger are not rendered. */
  p2pSyncEnabled?: boolean;
  onToggleTask: (task: WorkspaceTask) => Promise<boolean | void> | void;
  onRescheduleTask: (
    task: WorkspaceTask,
    nextDates: { startDateIso?: string; dueDateIso: string }
  ) => Promise<boolean>;
  onApplySmartEscalations: (tasksToEscalate?: WorkspaceTask[]) => Promise<number>;
  onDeleteTask: (taskId: string) => void;
  onOpenAnimal: (animalId: string) => void;
  onReconcileOutboxOps: (
    incomingOps: SyncOperation[],
    peerDeviceId?: string
  ) => Promise<P2pReconciliationSummary>;
  onResolveSyncConflict: (conflictId: string, useSide: 'winning' | 'losing') => Promise<void>;
  onDismissSyncConflict: (conflictId: string) => Promise<void>;
  onBuildLocalDeltaJson: () => { filename: string; content: string; markExported?: () => void };
}

export function SchedulerGantt({
  speciesProfile,
  animals,
  tasks,
  breedings,
  settings,
  deviceId,
  syncOperations,
  syncConflicts,
  backupSyncStatus,
  masterBackupJson,
  p2pSyncEnabled = true,
  onToggleTask,
  onRescheduleTask,
  onApplySmartEscalations,
  onDeleteTask,
  onOpenAnimal,
  onReconcileOutboxOps,
  onResolveSyncConflict,
  onDismissSyncConflict,
  onBuildLocalDeltaJson,
}: SchedulerGanttProps) {
  const baseId = useId();
  const today = todayDateIso();

  const [windowStartIso, setWindowStartIso] = useState<string>(() => addDaysIso(today, -3));
  const [windowDays, setWindowDays] = useState<GanttWindowDays>(21);
  const [grouping, setGrouping] = useState<GanttGroupingMode>('breeding_or_animal');
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [escalatingBusy, setEscalatingBusy] = useState(false);
  const [rescheduleBusyId, setRescheduleBusyId] = useState<string | null>(null);
  const [printDays, setPrintDays] = useState<GanttPrintDays>(14);
  const [printSheet, setPrintSheet] = useState<{
    html: string;
    title: string;
    filename: string;
  } | null>(null);
  const [printSheetBusy, setPrintSheetBusy] = useState(false);
  const [printSheetError, setPrintSheetError] = useState<string | null>(null);

  // Drag-and-drop state
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const dragStateRef = useRef<ActiveDragState | null>(null);
  const timelineGridRef = useRef<HTMLDivElement | null>(null);

  // P2P / LAN Outbox Reconciliation drawer state
  const [showP2pDrawer, setShowP2pDrawer] = useState(false);
  const [p2pState, setP2pState] = useState<LanP2pSessionState>('idle');
  const [p2pStatusText, setP2pStatusText] = useState<string>('');
  const [p2pError, setP2pError] = useState<string | null>(null);
  const [localOfferToken, setLocalOfferToken] = useState('');
  const [remoteAnswerInput, setRemoteAnswerInput] = useState('');
  const [remoteOfferInput, setRemoteOfferInput] = useState('');
  const [localAnswerToken, setLocalAnswerToken] = useState('');
  const [manualDeltaInput, setManualDeltaInput] = useState('');
  const [p2pBusy, setP2pBusy] = useState(false);
  const [lastSummary, setLastSummary] = useState<P2pReconciliationSummary | null>(null);
  const [lastPeerAck, setLastPeerAck] = useState<
    Extract<P2pWireMessage, { kind: 'pedigree-p2p-ack-v1' }> | null
  >(null);

  const sessionRef = useRef<LanP2pSessionController | null>(null);
  const onReconcileRef = useRef(onReconcileOutboxOps);
  onReconcileRef.current = onReconcileOutboxOps;
  const onRescheduleRef = useRef(onRescheduleTask);
  onRescheduleRef.current = onRescheduleTask;

  useEffect(() => {
    return () => {
      sessionRef.current?.close();
      sessionRef.current = null;
    };
  }, []);

  const timeline = useMemo(
    () =>
      buildGanttTimeline({
        tasks,
        breedings,
        speciesProfile,
        windowStartIso,
        windowDays,
        grouping,
        includeCompleted,
        todayIso: today,
      }),
    [tasks, breedings, speciesProfile, windowStartIso, windowDays, grouping, includeCompleted, today]
  );

  const taskTitleContext = useMemo(
    () => ({
      animals,
      breedings,
      speciesProfiles: [speciesProfile],
    }),
    [animals, breedings, speciesProfile]
  );

  const printEvents = useMemo<GanttPrintEvent[]>(() => {
    const out: GanttPrintEvent[] = [];
    for (const lane of timeline.lanes) {
      for (const bar of lane.bars) {
        out.push({
          id: `${lane.laneId}:${bar.task.id}`,
          label: formatSystemTaskTitle(bar.task, settings.calendarSync, taskTitleContext),
          startIso: bar.effectiveStartIso,
          endIso: bar.effectiveDueIso,
        });
      }
    }
    return out;
  }, [timeline.lanes, settings.calendarSync, taskTitleContext]);

  const buildPrintSheet = useCallback(
    async (days: GanttPrintDays) => {
      setPrintSheetBusy(true);
      setPrintSheetError(null);
      try {
        const { buildGanttPrintSheetHtml } = await import('../../domain/ganttPrintSheet');
        const doc = buildGanttPrintSheetHtml({
          events: printEvents,
          startIso: today,
          days,
          speciesName: speciesProfile.name,
          workspaceName: settings.workspaceName,
        });
        setPrintSheet({ html: doc.html, title: doc.title, filename: doc.filename });
      } catch {
        // Surfaced to the keeper through the status line below the toolbar button.
        setPrintSheet(null);
        setPrintSheetError('Could not open the print sheet. Try again.');
      } finally {
        setPrintSheetBusy(false);
      }
    },
    [printEvents, today, speciesProfile.name, settings.workspaceName]
  );

  const handlePrintDaysChange = (nextDays: GanttPrintDays) => {
    setPrintDays(nextDays);
    if (printSheet) void buildPrintSheet(nextDays);
  };

  const escalatedBars = useMemo(() => {
    const out: GanttBarItem[] = [];
    for (const lane of timeline.lanes) {
      for (const bar of lane.bars) {
        if (bar.escalation.isEscalated) {
          out.push(bar);
        }
      }
    }
    return out.sort((a, b) => b.escalation.urgencyScore - a.escalation.urgencyScore);
  }, [timeline.lanes]);

  const selectedTask = useMemo(
    () => (selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) ?? null : null),
    [selectedTaskId, tasks]
  );

  const unresolvedConflicts = useMemo(
    () =>
      syncConflicts
        .filter((c) => !c.resolved)
        .sort((a, b) => {
          if (a.entity_type === 'task' && b.entity_type !== 'task') return -1;
          if (b.entity_type === 'task' && a.entity_type !== 'task') return 1;
          return b.detected_at.localeCompare(a.detected_at);
        }),
    [syncConflicts]
  );

  // Global pointer listeners while actively dragging a Gantt bar
  useEffect(() => {
    if (!dragState) return;

    const handleGanttPointerMove = (ev: PointerEvent) => {
      const active = dragStateRef.current;
      if (!active) return;
      const colWidth = Math.max(16, active.trackWidthPx / windowDays);
      const nextDelta = Math.round((ev.clientX - active.startClientX) / colWidth);
      if (nextDelta !== active.deltaDays) {
        const updated = { ...active, deltaDays: nextDelta };
        dragStateRef.current = updated;
        setDragState(updated);
      }
    };

    const commitDrag = async () => {
      const active = dragStateRef.current;
      dragStateRef.current = null;
      setDragState(null);
      if (!active || active.deltaDays === 0) return;

      const ts = new Date().toISOString();
      const updated =
        active.mode === 'move'
          ? shiftTaskDatesByDays(active.task, active.deltaDays, ts)
          : resizeTaskStartDateByDays(active.task, active.deltaDays, ts);
      if (!updated) return;

      setRescheduleBusyId(active.task.id);
      try {
        await onRescheduleRef.current(active.task, {
          startDateIso: updated.startDateIso ?? '',
          dueDateIso: updated.dueDateIso,
        });
      } finally {
        setRescheduleBusyId(null);
      }
    };

    const handlePointerCancel = () => {
      dragStateRef.current = null;
      setDragState(null);
    };

    window.addEventListener('pointermove', handleGanttPointerMove);
    window.addEventListener('pointerup', commitDrag);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handleGanttPointerMove);
      window.removeEventListener('pointerup', commitDrag);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [dragState !== null, windowDays]);

  const startBarDrag = (
    e: React.PointerEvent<HTMLElement>,
    task: WorkspaceTask,
    mode: 'move' | 'resize-start'
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    const trackWidthPx = timelineGridRef.current?.clientWidth || 560;
    const next: ActiveDragState = {
      task,
      mode,
      startClientX: e.clientX,
      trackWidthPx,
      deltaDays: 0,
    };
    dragStateRef.current = next;
    setDragState(next);
    setSelectedTaskId(task.id);
  };

  const handleNudgeTaskDays = async (
    task: WorkspaceTask,
    deltaDays: number,
    mode: 'move' | 'resize-start'
  ) => {
    const ts = new Date().toISOString();
    const updated =
      mode === 'move'
        ? shiftTaskDatesByDays(task, deltaDays, ts)
        : resizeTaskStartDateByDays(task, deltaDays, ts);
    if (!updated) return;
    setRescheduleBusyId(task.id);
    try {
      await onRescheduleTask(task, {
        startDateIso: updated.startDateIso ?? '',
        dueDateIso: updated.dueDateIso,
      });
    } finally {
      setRescheduleBusyId(null);
    }
  };

  const handleApplyEscalationsClick = async () => {
    setEscalatingBusy(true);
    try {
      await onApplySmartEscalations(tasks);
    } finally {
      setEscalatingBusy(false);
    }
  };

  const ensureLanSession = useCallback((): LanP2pSessionController => {
    if (sessionRef.current && sessionRef.current.getState() !== 'closed') {
      return sessionRef.current;
    }
    const ctrl = createLanP2pSession({
      deviceId,
      onDeltaOperations: (ops, senderDeviceId) => {
        void onReconcileRef
          .current(ops, senderDeviceId)
          .then((summary) => {
            setLastSummary(summary);
            setP2pError(null);
            setP2pStatusText(
              `Reconciled ${summary.appliedOpCount} op(s) from ${summary.peerDeviceId} (${summary.taskOpsReceivedCount} task op(s)).`
            );
            try {
              ctrl.sendWireMessage(
                createP2pAckWireMessage({
                  senderDeviceId: deviceId,
                  receivedCount: summary.receivedOpsCount,
                  appliedCount: summary.appliedOpCount,
                  taskOpsCount: summary.taskOpsReceivedCount,
                  conflictCount: summary.newConflictCount,
                })
              );
            } catch {
              // Ignore ack error if channel closed concurrently
            }
          })
          .catch((err) => {
            setP2pError(err instanceof Error ? err.message : 'Outbox reconciliation failed.');
          });
      },
      onAckReceived: (ack) => {
        setLastPeerAck(ack);
        setP2pStatusText(
          `Peer ${ack.senderDeviceId} confirmed: ${ack.appliedCount} of ${ack.receivedCount} op(s) merged (${ack.conflictCount} conflict(s)).`
        );
      },
      onStateChange: (nextState, detail) => {
        setP2pState(nextState);
        if (detail) setP2pStatusText(detail);
      },
      onError: (msg) => {
        setP2pError(msg);
      },
    });
    sessionRef.current = ctrl;
    return ctrl;
  }, [deviceId]);

  /**
   * The verification code both screens must agree on: a digest of the two DTLS fingerprints this
   * exchange really used. A pairing code substituted in transit makes the two devices derive
   * different strings, so a swap is visible before any operation is reconciled.
   */
  const p2pVerificationCode = useMemo(() => {
    const decodeSdp = (token: string): string | null => {
      if (!token.trim()) return null;
      try {
        return decodeP2pSignalToken(token).sdp;
      } catch {
        // A token that cannot be parsed has no description to compare, so there is nothing to
        // report: the panel shows no verification code rather than one derived from nothing.
        return null;
      }
    };
    const offerSdp = decodeSdp(localOfferToken) ?? decodeSdp(remoteOfferInput);
    const answerSdp = decodeSdp(localAnswerToken) ?? decodeSdp(remoteAnswerInput);
    if (!offerSdp || !answerSdp) return null;
    return deriveP2pPairingSas(offerSdp, answerSdp);
  }, [localOfferToken, remoteOfferInput, localAnswerToken, remoteAnswerInput]);

  const handleCreateOffer = async () => {
    setP2pBusy(true);
    setP2pError(null);
    try {
      sessionRef.current?.close();
      sessionRef.current = null;
      const sess = ensureLanSession();
      const token = await sess.createOfferToken();
      setLocalOfferToken(token);
      setLocalAnswerToken('');
      setP2pStatusText('Offer code generated. Share it with your second device on this LAN.');
    } catch (err) {
      // Surfaced to user via setP2pError.
      setP2pError(err instanceof Error ? err.message : 'Unable to create LAN offer.');
    } finally {
      setP2pBusy(false);
    }
  };

  const handleAcceptOffer = async () => {
    setP2pBusy(true);
    setP2pError(null);
    try {
      sessionRef.current?.close();
      sessionRef.current = null;
      const sess = ensureLanSession();
      const answerToken = await sess.acceptOfferAndCreateAnswerToken(remoteOfferInput);
      setLocalAnswerToken(answerToken);
      setP2pStatusText('Answer code ready. Send it back to the host device to open the link.');
    } catch (err) {
      // Surfaced to user via setP2pError.
      setP2pError(err instanceof Error ? err.message : 'Invalid peer Offer code.');
    } finally {
      setP2pBusy(false);
    }
  };

  const handleCompleteHandshake = async () => {
    if (!sessionRef.current) {
      setP2pError('Generate an Offer code first.');
      return;
    }
    setP2pBusy(true);
    setP2pError(null);
    try {
      await sessionRef.current.completeHandshakeWithAnswer(remoteAnswerInput);
    } catch (err) {
      // Surfaced to user via setP2pError.
      setP2pError(err instanceof Error ? err.message : 'Invalid peer Answer code.');
    } finally {
      setP2pBusy(false);
    }
  };

  const handleSendOutboxOverP2p = () => {
    if (!sessionRef.current || p2pState !== 'connected') {
      setP2pError('Complete the LAN P2P pairing first.');
      return;
    }
    setP2pError(null);
    try {
      const msg = createP2pDeltaWireMessage({
        senderDeviceId: deviceId,
        operations: syncOperations,
        includePeerRelays: true,
      });
      sessionRef.current.sendWireMessage(msg);
      setP2pStatusText(
        `Sent ${msg.kind === 'pedigree-p2p-delta-v1' ? msg.operations.length : 0} outbox op(s) to connected peer.`
      );
    } catch (err) {
      // Surfaced to user via setP2pError.
      setP2pError(err instanceof Error ? err.message : 'Failed to send outbox over WebRTC.');
    }
  };

  const handleFolderSyncClick = async () => {
    setP2pBusy(true);
    setP2pError(null);
    try {
      const deltaPayload = onBuildLocalDeltaJson();
      const folderRes = await reconcileWithPickedSyncFolder({
        deviceId,
        localOperations: syncOperations,
        masterBackupJson: masterBackupJson || deltaPayload.content,
      });
      const summary = await onReconcileOutboxOps(
        folderRes.incomingOps,
        `folder:${folderRes.folderName}`
      );
      setLastSummary(summary);
      setP2pStatusText(
        `Folder "${folderRes.folderName}": read ${folderRes.peerFilesRead} peer file(s), merged ${summary.appliedOpCount} op(s).`
      );
    } catch (err) {
      // Surfaced to user via setP2pError.
      setP2pError(err instanceof Error ? err.message : 'Shared folder sync failed.');
    } finally {
      setP2pBusy(false);
    }
  };

  const handleManualReconcileClick = async () => {
    setP2pError(null);
    if (!manualDeltaInput.trim()) return;
    setP2pBusy(true);
    try {
      const parsed = parseP2pWireOrDeltaPayload(manualDeltaInput);
      const summary = await onReconcileOutboxOps(parsed.operations, parsed.senderDeviceId);
      setLastSummary(summary);
      setManualDeltaInput('');
      setP2pStatusText(
        `Manual delta merged: ${summary.appliedOpCount} of ${summary.receivedOpsCount} op(s) applied.`
      );
    } catch (err) {
      // Surfaced to user via setP2pError.
      setP2pError(err instanceof Error ? err.message : 'Could not parse delta JSON payload.');
    } finally {
      setP2pBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Smart Priority Escalation Banner */}
      {(timeline.summary.escalatedCount > 0 || timeline.summary.criticalNestboxOrBirthCount > 0) && (
        <div
          role="status"
          className="rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <div className={SHARED_CLASS_7}>
                Smart Priority Escalation:{' '}
                <span className="font-mono tabular-nums">
                  {timeline.summary.escalatedCount}
                </span>{' '}
                task{timeline.summary.escalatedCount === 1 ? '' : 's'} queued for priority boost
                {timeline.summary.criticalNestboxOrBirthCount > 0 && (
                  <span className="text-[var(--workspace-danger)]">
                    {' '}
                    ({timeline.summary.criticalNestboxOrBirthCount} critical nestbox /{' '}
                    {speciesProfile.birthEventLabel.toLowerCase()})
                  </span>
                )}
              </div>
              {escalatedBars.length > 0 && (
                <div className="text-[11px] text-[var(--workspace-muted)] truncate">
                  {escalatedBars
                    .slice(0, 3)
                    .map(
                      (b) =>
                        `${formatSystemTaskTitle(b.task, settings.calendarSync, taskTitleContext)} (${b.escalation.reason})`
                    )
                    .join(' · ')}
                </div>
              )}
            </div>
          </div>

          {timeline.summary.escalatedCount > 0 && (
            <button
              type="button"
              disabled={escalatingBusy}
              onClick={() => void handleApplyEscalationsClick()}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-semibold whitespace-nowrap disabled:opacity-60"
            >
              {escalatingBusy
                ? 'Escalating...'
                : `Apply ${timeline.summary.escalatedCount} Smart Escalation${
                    timeline.summary.escalatedCount === 1 ? '' : 's'
                  }`}
            </button>
          )}
        </div>
      )}

      {/* Scheduler Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className={SHARED_CLASS_4}>
            <button
              type="button"
              onClick={() => setWindowStartIso((prev) => addDaysIso(prev, -7))}
              aria-label="Shift Gantt timeline back 7 days"
              className={SHARED_CLASS_5}
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setWindowStartIso(addDaysIso(today, -3))}
              className="min-h-[30px] px-2.5 rounded-md hover:bg-[var(--workspace-subtle)] font-medium whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setWindowStartIso((prev) => addDaysIso(prev, 7))}
              aria-label="Shift Gantt timeline forward 7 days"
              className={SHARED_CLASS_5}
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className={SHARED_CLASS_4}>
            {([14, 21, 30] as const).map((daysOpt) => (
              <button
                key={daysOpt}
                type="button"
                aria-pressed={windowDays === daysOpt}
                onClick={() => setWindowDays(daysOpt)}
                className={`min-h-[30px] px-2 py-0.5 rounded-md font-mono text-[11px] font-medium transition-colors whitespace-nowrap ${
                  windowDays === daysOpt
                    ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                    : 'text-[var(--workspace-muted)]'
                }`}
              >
                {daysOpt}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setGrouping((prev) =>
                prev === 'breeding_or_animal' ? 'category' : 'breeding_or_animal'
              )
            }
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Layers className={SHARED_CLASS_8} aria-hidden="true" />
            Group: {grouping === 'breeding_or_animal' ? 'Breeding / Animal' : 'Category'}
          </button>

          <label className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] text-[var(--workspace-muted)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCompleted}
              onChange={(e) => setIncludeCompleted(e.target.checked)}
              className="accent-[var(--workspace-sage)]"
            />
            Show Done
          </label>

          <button
            type="button"
            onClick={() => void buildPrintSheet(printDays)}
            aria-haspopup="dialog"
            disabled={printSheetBusy}
            className="min-h-11 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            <Printer className={SHARED_CLASS_8} aria-hidden="true" />
            Print Timeline
          </button>
          {printSheetError && (
            <span role="status" className="text-[11px] text-[var(--workspace-danger)]">
              {printSheetError}
            </span>
          )}
        </div>

        {p2pSyncEnabled && (
        <button
          type="button"
          aria-expanded={showP2pDrawer}
          onClick={() => setShowP2pDrawer((v) => !v)}
          className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            p2pState === 'connected'
              ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
              : unresolvedConflicts.length > 0
              ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
              : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)]'
          }`}
        >
          <Wifi className={SHARED_CLASS_8} aria-hidden="true" />
          LAN P2P Outbox
          {unresolvedConflicts.length > 0 && (
            <span className="font-mono text-[11px] text-[var(--workspace-danger)] font-semibold">
              ({unresolvedConflicts.length} conflict{unresolvedConflicts.length === 1 ? '' : 's'})
            </span>
          )}
        </button>
        )}
      </div>

      {renderSchedulerGanttP2pDrawer({
        p2pSyncEnabled: p2pSyncEnabled,
        showP2pDrawer: showP2pDrawer,
        setShowP2pDrawer: setShowP2pDrawer,
        deviceId: deviceId,
        syncOperations: syncOperations,
        p2pState: p2pState,
        p2pStatusText: p2pStatusText,
        p2pError: p2pError,
        localOfferToken: localOfferToken,
        remoteAnswerInput: remoteAnswerInput,
        setRemoteAnswerInput: setRemoteAnswerInput,
        remoteOfferInput: remoteOfferInput,
        setRemoteOfferInput: setRemoteOfferInput,
        localAnswerToken: localAnswerToken,
        manualDeltaInput: manualDeltaInput,
        setManualDeltaInput: setManualDeltaInput,
        p2pBusy: p2pBusy,
        lastSummary: lastSummary,
        lastPeerAck: lastPeerAck,
        sessionRef: sessionRef,
        ensureLanSession: ensureLanSession,
        handleCreateOffer: handleCreateOffer,
        handleAcceptOffer: handleAcceptOffer,
        handleCompleteHandshake: handleCompleteHandshake,
        handleSendOutboxOverP2p: handleSendOutboxOverP2p,
        handleFolderSyncClick: handleFolderSyncClick,
        handleManualReconcileClick: handleManualReconcileClick,
        supportsLanWebRtcP2p: supportsLanWebRtcP2p,
        copyTextWithFallback: copyTextWithFallback,
        onBuildLocalDeltaJson: onBuildLocalDeltaJson,
        backupSyncStatus: backupSyncStatus,
        masterBackupJson: masterBackupJson,
        onReconcileOutboxOps: onReconcileOutboxOps,
        onResolveSyncConflict: onResolveSyncConflict,
        onDismissSyncConflict: onDismissSyncConflict,
        syncConflicts: syncConflicts,
        unresolvedConflicts: unresolvedConflicts,
        p2pVerificationCode: p2pVerificationCode,
      })}
      {renderSchedulerGanttChart({
        timeline: timeline,
        windowDays: windowDays,
        timelineGridRef: timelineGridRef,
        dragState: dragState,
        selectedTaskId: selectedTaskId,
        setSelectedTaskId: setSelectedTaskId,
        handleNudgeTaskDays: handleNudgeTaskDays,
        rescheduleBusyId: rescheduleBusyId,
        taskTitleContext: taskTitleContext,
        settings: settings,
        speciesProfile: speciesProfile,
        onOpenAnimal: onOpenAnimal,
        startBarDrag: startBarDrag,
      })}
      {printSheet && (
        <Suspense fallback={null}>
          <PrintPreviewModal
              title={printSheet.title}
              filename={printSheet.filename}
              htmlContent={printSheet.html}
              extraToolbarContent={
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label
                    htmlFor={`${baseId}-print-range`}
                    className="font-medium text-[var(--workspace-ink)]"
                  >
                    Print range
                  </label>
                  <select
                    id={`${baseId}-print-range`}
                    value={printDays}
                    onChange={(e) =>
                      handlePrintDaysChange(Number(e.target.value) === 30 ? 30 : 14)
                    }
                    className="min-h-11 min-w-0 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 py-1 text-xs text-[var(--workspace-ink)]"
                  >
                    <option value={14}>2-Week (14 days)</option>
                    <option value={30}>30-Day (30 days)</option>
                  </select>
                </div>
              }
              onClose={() => setPrintSheet(null)}
            />
        </Suspense>
      )}
      {/* Selected Task Keyboard/Touch Inspector & Quick Actions */}
      {selectedTask && (
        <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="min-w-0 space-y-0.5">
            <div className={SHARED_CLASS_9}>
              {formatSystemTaskTitle(selectedTask, settings.calendarSync, taskTitleContext)}
            </div>
            <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
              {selectedTask.startDateIso
                ? `${formatReadableDate(selectedTask.startDateIso)} → ${formatReadableDate(selectedTask.dueDateIso)}`
                : `Due ${formatReadableDate(selectedTask.dueDateIso)}`}{' '}
              · {selectedTask.category} · {selectedTask.priority} priority
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={rescheduleBusyId === selectedTask.id}
              onClick={() => void handleNudgeTaskDays(selectedTask, -1, 'resize-start')}
              title="Extend span 1 day earlier"
              className="min-h-[32px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-mono text-[11px]"
            >
              Start -1d
            </button>
            <button
              type="button"
              disabled={rescheduleBusyId === selectedTask.id}
              onClick={() => void handleNudgeTaskDays(selectedTask, -1, 'move')}
              className={SHARED_CLASS_2}
            >
              Move -1d
            </button>
            <button
              type="button"
              disabled={rescheduleBusyId === selectedTask.id}
              onClick={() => void handleNudgeTaskDays(selectedTask, 1, 'move')}
              className={SHARED_CLASS_2}
            >
              Move +1d
            </button>
            <button
              type="button"
              onClick={() => void onToggleTask(selectedTask)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold inline-flex items-center gap-1 text-[11px]"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {selectedTask.completed ? 'Reopen' : 'Done'}
            </button>
            <button
              type="button"
              onClick={() => {
                onDeleteTask(selectedTask.id);
                setSelectedTaskId(null);
              }}
              aria-label={`Delete task ${selectedTask.title}`}
              className="min-h-[32px] min-w-[32px] rounded-lg border border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] flex items-center justify-center"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Unscheduled Tasks Strip */}
      {timeline.unscheduledTasks.length > 0 && (
        <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
          <div className="font-semibold text-[var(--workspace-muted)] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            Unscheduled Tasks ({timeline.unscheduledTasks.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {timeline.unscheduledTasks.map(({ task }) => (
              <div
                key={task.id}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center gap-2"
              >
                <span className="truncate max-w-[200px]">
                  {formatSystemTaskTitle(task, settings.calendarSync, taskTitleContext)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void onRescheduleTask(task, { startDateIso: '', dueDateIso: today })
                  }
                  className="text-[11px] font-semibold text-[var(--workspace-sage)] underline whitespace-nowrap"
                >
                  Schedule Today
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
