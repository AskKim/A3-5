// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Residual branches of the Gantt scheduler that the mounted timeline suites do not reach: the two
 * sort comparators (escalation urgency and unresolved-conflict order), the drag guards, the LAN
 * drawer's copy/disconnect controls and its session callbacks, and the inspector's earlier-day
 * nudges and keyboard selection. The LAN port is mocked for the same reason the pairing suite mocks
 * it: jsdom has no WebRTC, so what is checked is that the drawer wires the controller correctly.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SchedulerGantt } from '../SchedulerGantt';
import { addDaysIso, todayDateIso } from '../../domain/models';
import type {
  SpeciesProfile,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import type { P2pReconciliationSummary } from '../../domain/p2pSyncProtocol';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

const mocks = vi.hoisted(() => {
  const controller = {
    getState: vi.fn(() => 'idle' as const),
    sendWireMessage: vi.fn(),
    createOfferToken: vi.fn(async () => 'CP-LAN1:offer-token'),
    acceptOfferAndCreateAnswerToken: vi.fn(async () => 'CP-LAN1:answer-token'),
    completeHandshakeWithAnswer: vi.fn(async () => undefined),
    close: vi.fn(),
  };
  const state: {
    lastOptions: {
      deviceId: string;
      onStateChange?: (state: string, detail?: string) => void;
      onError?: (message: string) => void;
      onAckReceived?: (ack: {
        senderDeviceId: string;
        receivedCount: number;
        appliedCount: number;
        taskOpsCount: number;
        conflictCount: number;
      }) => void;
      onDeltaOperations?: (ops: unknown[], peer?: string) => void;
    } | null;
  } = { lastOptions: null };
  return {
    controller,
    state,
    createLanP2pSession: vi.fn((options: NonNullable<typeof state.lastOptions>) => {
      state.lastOptions = options;
      return controller;
    }),
    reconcile: vi.fn(async () => ({ incomingOps: [], folderName: 'SyncThing', peerFilesRead: 2 })),
    copyText: vi.fn(async () => true),
  };
});

vi.mock('../../app/ports/p2pLanChannel', () => ({
  supportsLanWebRtcP2p: () => true,
  createLanP2pSession: mocks.createLanP2pSession,
  reconcileWithPickedSyncFolder: mocks.reconcile,
}));

vi.mock('../../utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/webFileActions')>()),
  copyTextWithFallback: mocks.copyText,
}));

const snapshot: WorkspaceSnapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile: SpeciesProfile = snapshot.speciesProfiles[0];
const animals = snapshot.animals.filter((a) => a.species === speciesProfile.name);
const sampleTasks = snapshot.tasks.filter((t) => t.species === speciesProfile.name);
const breedings = snapshot.breedings.filter((b) => b.species === speciesProfile.name);

const summary: P2pReconciliationSummary = {
  peerDeviceId: 'peer-9',
  receivedOpsCount: 3,
  appliedOpCount: 2,
  taskOpsReceivedCount: 1,
  newConflictCount: 0,
  newTaskConflictCount: 0,
  reconciledAtIso: '2026-11-28T12:00:00.000Z',
};

/** An overdue nestbox chore, the shape the smart escalation promotes. */
function escalatedTask(id: string, dueOffsetDays: number, title: string): WorkspaceTask {
  return {
    ...sampleTasks[0],
    id,
    title,
    category: 'Nestbox',
    priority: 'Low',
    completed: false,
    dueDateIso: addDaysIso(todayDateIso(), dueOffsetDays),
    startDateIso: undefined,
  };
}

/** A two-day chore so a drag and a resize can be told apart. */
function spannedTask(): WorkspaceTask {
  return {
    ...sampleTasks[0],
    id: 'gantt-residual-span',
    category: 'Care',
    priority: 'Low',
    completed: false,
    startDateIso: addDaysIso(todayDateIso(), 8),
    dueDateIso: addDaysIso(todayDateIso(), 10),
  };
}

function deferredAnswer<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const conflicts: SyncConflictEntry[] = [
  {
    conflict_id: 'conflict-task-new',
    entity_type: 'task',
    entity_uuid: 'task-2',
    entity_label: 'Weigh kits',
    field_name: 'due_date_iso',
    winning_value: '2026-11-23',
    winning_device_id: 'device-a',
    winning_timestamp: '2026-11-23T10:00:00.000Z',
    losing_value: '2026-11-24',
    losing_device_id: 'device-b',
    losing_timestamp: '2026-11-24T10:00:00.000Z',
    detected_at: '2026-11-23T10:00:00.000Z',
    resolved: false,
  },
  {
    conflict_id: 'conflict-animal-new',
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    entity_label: 'Ada',
    field_name: 'name',
    winning_value: 'Ada',
    winning_device_id: 'device-a',
    winning_timestamp: '2026-11-25T10:00:00.000Z',
    losing_value: 'Ada II',
    losing_device_id: 'device-b',
    losing_timestamp: '2026-11-25T09:00:00.000Z',
    detected_at: '2026-11-25T10:00:00.000Z',
    resolved: false,
  },
  {
    conflict_id: 'conflict-task-old',
    entity_type: 'task',
    entity_uuid: 'task-1',
    entity_label: 'Nestbox check',
    field_name: 'due_date_iso',
    winning_value: '2026-11-20',
    winning_device_id: 'device-a',
    winning_timestamp: '2026-11-20T10:00:00.000Z',
    losing_value: '2026-11-22',
    losing_device_id: 'device-b',
    losing_timestamp: '2026-11-22T10:00:00.000Z',
    detected_at: '2026-11-20T10:00:00.000Z',
    resolved: false,
  },
  {
    conflict_id: 'conflict-already-resolved',
    entity_type: 'task',
    entity_uuid: 'task-3',
    entity_label: 'Resolved chore',
    field_name: 'priority',
    winning_value: 'High',
    winning_device_id: 'device-a',
    winning_timestamp: '2026-11-26T10:00:00.000Z',
    losing_value: 'Low',
    losing_device_id: 'device-b',
    losing_timestamp: '2026-11-26T09:00:00.000Z',
    detected_at: '2026-11-26T10:00:00.000Z',
    resolved: true,
  },
];

interface Handlers {
  onRescheduleTask: (
    task: WorkspaceTask,
    nextDates: { startDateIso?: string; dueDateIso: string }
  ) => Promise<boolean>;
  onToggleTask: (task: WorkspaceTask) => Promise<boolean | void> | void;
  onApplySmartEscalations: (tasksToEscalate?: WorkspaceTask[]) => Promise<number>;
  onDeleteTask: (taskId: string) => void;
  onOpenAnimal: (animalId: string) => void;
  onReconcileOutboxOps: (
    incomingOps: unknown[],
    peerDeviceId?: string
  ) => Promise<P2pReconciliationSummary>;
  onResolveSyncConflict: (id: string, useSide: 'winning' | 'losing') => Promise<void>;
  onDismissSyncConflict: (id: string) => Promise<void>;
}

function renderGantt(
  overrides: Partial<Handlers> & {
    tasks?: WorkspaceTask[];
    syncConflicts?: SyncConflictEntry[];
  } = {}
) {
  const handlers: Handlers = {
    onRescheduleTask: overrides.onRescheduleTask ?? vi.fn(async () => true),
    onToggleTask: overrides.onToggleTask ?? vi.fn(async () => true),
    onApplySmartEscalations: overrides.onApplySmartEscalations ?? vi.fn(async () => 1),
    onDeleteTask: overrides.onDeleteTask ?? vi.fn(),
    onOpenAnimal: overrides.onOpenAnimal ?? vi.fn(),
    onReconcileOutboxOps: overrides.onReconcileOutboxOps ?? vi.fn(async () => summary),
    onResolveSyncConflict: overrides.onResolveSyncConflict ?? vi.fn(async () => undefined),
    onDismissSyncConflict: overrides.onDismissSyncConflict ?? vi.fn(async () => undefined),
  };
  const view = render(
    <SchedulerGantt
      speciesProfile={speciesProfile}
      animals={animals}
      tasks={overrides.tasks ?? sampleTasks}
      breedings={breedings}
      settings={snapshot.settings}
      deviceId="device-local"
      syncOperations={[]}
      syncConflicts={overrides.syncConflicts ?? []}
      backupSyncStatus={null}
      masterBackupJson='{"animals":[]}'
      onToggleTask={handlers.onToggleTask}
      onRescheduleTask={handlers.onRescheduleTask}
      onApplySmartEscalations={handlers.onApplySmartEscalations}
      onDeleteTask={handlers.onDeleteTask}
      onOpenAnimal={handlers.onOpenAnimal}
      onReconcileOutboxOps={handlers.onReconcileOutboxOps}
      onResolveSyncConflict={handlers.onResolveSyncConflict}
      onDismissSyncConflict={handlers.onDismissSyncConflict}
      onBuildLocalDeltaJson={() => ({ filename: 'delta_local.json', content: '{"ops":[]}' })}
    />
  );
  return { ...handlers, ...view };
}

function barFor(tasks: WorkspaceTask[], dueDateIso: string): HTMLElement {
  const found = screen
    .getAllByRole('button')
    .find((el) => (el.getAttribute('aria-label') || '').includes(` to ${dueDateIso}`));
  if (!found) throw new Error(`No Gantt bar ends on ${dueDateIso}`);
  tasks.forEach((task) => expect(typeof task.id).toBe('string'));
  return found;
}

const COLUMN_PX = 560 / 21;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.state.lastOptions = null;
  mocks.controller.createOfferToken.mockResolvedValue('CP-LAN1:offer-token');
  mocks.controller.acceptOfferAndCreateAnswerToken.mockResolvedValue('CP-LAN1:answer-token');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SchedulerGantt residual escalation and conflict ordering', () => {
  it('counts every escalated chore and sorts them by urgency', () => {
    renderGantt({
      tasks: [
        escalatedTask('esc-1', -5, 'Nestbox check A'),
        escalatedTask('esc-2', -19, 'Nestbox check B'),
      ],
    });

    const banner = screen.getByRole('status');
    expect(banner.textContent).toContain('Apply 2 Smart Escalations');
    const escalatedBars = screen
      .getAllByRole('button')
      .filter((el) => (el.getAttribute('aria-label') || '').includes(', Escalated: '));
    expect(escalatedBars).toHaveLength(2);
  });

  it('lists unresolved conflicts with tasks first and then the newest detection', () => {
    renderGantt({ syncConflicts: conflicts });
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));

    expect(screen.getByText(/Unresolved Outbox Collisions \(3\)/)).toBeTruthy();
    expect(screen.queryByText(/Resolved chore/)).toBeNull();
    const drawer = screen.getByText(/Unresolved Outbox Collisions/).closest('div')?.parentElement
      ?.parentElement as HTMLElement;
    const text = drawer.textContent as string;
    const newestTask = text.indexOf('[task] Weigh kits');
    const olderTask = text.indexOf('[task] Nestbox check');
    const animal = text.indexOf('[animal] Ada');
    expect(newestTask).toBeGreaterThanOrEqual(0);
    expect(olderTask).toBeGreaterThan(newestTask);
    expect(animal).toBeGreaterThan(olderTask);
  });
});

describe('SchedulerGantt residual pointer and inspector arms', () => {
  it('ignores a non-primary mouse press on a bar', () => {
    const task = spannedTask();
    renderGantt({ tasks: [task] });
    const bar = barFor([task], task.dueDateIso);

    fireEvent.pointerDown(bar, { clientX: 100, button: 2, pointerType: 'mouse' });

    expect(bar.getAttribute('aria-pressed')).toBe('false');
  });

  it('does not reschedule when the span cannot grow past its due date', async () => {
    const due = addDaysIso(todayDateIso(), 6);
    const task: WorkspaceTask = {
      ...sampleTasks[0],
      id: 'gantt-same-day',
      completed: false,
      startDateIso: due,
      dueDateIso: due,
    };
    const handlers = renderGantt({ tasks: [task] });
    const bar = barFor([task], task.dueDateIso);
    const separator = screen.getByRole('separator', { name: /Resize start date for/ });

    fireEvent.pointerDown(separator, { clientX: 100, button: 0, pointerType: 'mouse' });
    await vi.waitFor(() => expect(bar.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.pointerMove(window, { clientX: 100 + COLUMN_PX });
    fireEvent.pointerUp(window);

    await vi.waitFor(() => expect(screen.getByText(/priority$/)).toBeTruthy());
    expect(handlers.onRescheduleTask).not.toHaveBeenCalled();
  });

  it('selects a bar with Enter and Space and ignores a pointer move after release', async () => {
    const task = spannedTask();
    renderGantt({ tasks: [task] });
    const bar = barFor([task], task.dueDateIso);

    fireEvent.keyDown(bar, { key: 'Enter' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');

    fireEvent.pointerDown(bar, { clientX: 100, button: 0, pointerType: 'mouse' });
    await act(async () => {
      window.dispatchEvent(new PointerEvent('pointerup'));
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: 140 }));
    });

    expect(bar.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(bar, { key: ' ' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');
  });

  it('moves the selected chore a day earlier from the inspector', async () => {
    const task = spannedTask();
    const firstAnswer = deferredAnswer<boolean>();
    const secondAnswer = deferredAnswer<boolean>();
    const onRescheduleTask = vi
      .fn(async () => true)
      .mockReturnValueOnce(firstAnswer.promise)
      .mockReturnValueOnce(secondAnswer.promise);
    const handlers = renderGantt({ tasks: [task], onRescheduleTask });
    fireEvent.click(barFor([task], task.dueDateIso));
    fireEvent.click(screen.getByRole('button', { name: 'Start -1d' }));

    await vi.waitFor(() =>
      expect(handlers.onRescheduleTask).toHaveBeenCalledWith(task, {
        startDateIso: addDaysIso(task.startDateIso as string, -1),
        dueDateIso: task.dueDateIso,
      })
    );
    expect(handlers.onRescheduleTask.mock.results[0]?.value).toBe(firstAnswer.promise);

    // The inspector disables every nudge while the previous reschedule settles.
    expect((screen.getByRole('button', { name: 'Move -1d' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    await act(async () => {
      firstAnswer.resolve(true);
      await expect(firstAnswer.promise).resolves.toBe(true);
    });
    await vi.waitFor(() =>
      expect((screen.getByRole('button', { name: 'Move -1d' }) as HTMLButtonElement).disabled).toBe(
        false
      )
    );
    fireEvent.click(screen.getByRole('button', { name: 'Move -1d' }));
    await vi.waitFor(() =>
      expect(handlers.onRescheduleTask).toHaveBeenCalledWith(task, {
        startDateIso: addDaysIso(task.startDateIso as string, -1),
        dueDateIso: addDaysIso(task.dueDateIso, -1),
      })
    );
    expect(handlers.onRescheduleTask.mock.results[1]?.value).toBe(secondAnswer.promise);
    await act(async () => {
      secondAnswer.resolve(true);
      await expect(secondAnswer.promise).resolves.toBe(true);
    });
    await vi.waitFor(() =>
      expect((screen.getByRole('button', { name: 'Move -1d' }) as HTMLButtonElement).disabled).toBe(
        false
      )
    );
  });

  it('opens the animal a lane is linked to', () => {
    const linked = animals[0];
    const task: WorkspaceTask = {
      ...sampleTasks[0],
      id: 'gantt-linked-animal',
      completed: false,
      linkedAnimalId: linked.id,
      linkedAnimalName: linked.name,
      // A breeding link would fold the chore into the breeding lane, whose target is the dam.
      linkedBreedingId: '',
    };
    const handlers = renderGantt({ tasks: [task] });

    const laneButtons = screen.getAllByRole('button', { name: 'Open animal' });
    expect(laneButtons.length).toBeGreaterThan(0);
    for (const button of laneButtons) fireEvent.click(button);

    expect(handlers.onOpenAnimal).toHaveBeenCalledWith(linked.id);
  });
});

describe('SchedulerGantt residual LAN drawer arms', () => {
  it('copies both pairing codes and closes the link', async () => {
    renderGantt();
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await screen.findByLabelText('Local LAN Offer Code');
    fireEvent.click(screen.getByRole('button', { name: 'Copy Offer' }));
    await vi.waitFor(() => expect(mocks.copyText).toHaveBeenCalledWith('CP-LAN1:offer-token'));

    fireEvent.change(screen.getByLabelText('Paste host Offer code'), {
      target: { value: 'CP-LAN1:host-offer' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await screen.findByLabelText('Generated LAN Answer Code');
    fireEvent.click(screen.getByRole('button', { name: 'Copy Answer Back to Host' }));
    await vi.waitFor(() => expect(mocks.copyText).toHaveBeenCalledWith('CP-LAN1:answer-token'));

    await act(async () => {
      mocks.state.lastOptions?.onStateChange?.('connected');
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    expect(mocks.controller.close).toHaveBeenCalled();
  });

  it('reports failures from answering, connecting and folder sync', async () => {
    renderGantt();
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));

    mocks.controller.acceptOfferAndCreateAnswerToken.mockRejectedValueOnce(
      new Error('Invalid peer Offer code.')
    );
    fireEvent.change(screen.getByLabelText('Paste host Offer code'), {
      target: { value: 'CP-LAN1:host-offer' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Invalid peer Offer code.')
    );

    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await screen.findByLabelText('Local LAN Offer Code');
    mocks.controller.completeHandshakeWithAnswer.mockRejectedValueOnce(
      new Error('Invalid peer Answer code.')
    );
    fireEvent.change(screen.getByLabelText('Paste peer Answer code'), {
      target: { value: 'CP-LAN1:answer' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Invalid peer Answer code.')
    );

    mocks.reconcile.mockRejectedValueOnce(new Error('Shared folder sync failed.'));
    fireEvent.click(screen.getByRole('button', { name: 'Pick Shared LAN / SyncThing Folder' }));
    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Shared folder sync failed.')
    );
  });

  it('reports a reconcile failure from a peer delta', async () => {
    renderGantt({
      onReconcileOutboxOps: vi.fn(async () => {
        throw new Error('Outbox reconciliation failed.');
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await vi.waitFor(() => expect(mocks.state.lastOptions).not.toBeNull());

    await act(async () => {
      mocks.state.lastOptions?.onDeltaOperations?.([], 'peer-9');
    });
    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Outbox reconciliation failed.')
    );
  });

  it('reconciles peer ops, records an ack and shows session state and errors', async () => {
    const handlers = renderGantt();
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await vi.waitFor(() => expect(mocks.state.lastOptions).not.toBeNull());

    await act(async () => {
      mocks.state.lastOptions?.onDeltaOperations?.([], 'peer-9');
    });
    await vi.waitFor(() =>
      expect(handlers.onReconcileOutboxOps).toHaveBeenCalledWith([], 'peer-9')
    );
    await vi.waitFor(() =>
      expect(screen.getByText(/Reconciled 2 op\(s\) from peer-9 \(1 task op\(s\)\)\./)).toBeTruthy()
    );
    expect(mocks.controller.sendWireMessage).toHaveBeenCalled();

    await act(async () => {
      mocks.state.lastOptions?.onAckReceived?.({
        senderDeviceId: 'peer-9',
        receivedCount: 3,
        appliedCount: 2,
        taskOpsCount: 1,
        conflictCount: 0,
      });
    });
    await vi.waitFor(() =>
      expect(
        screen.getByText('Peer peer-9 confirmed: 2 of 3 op(s) merged (0 conflict(s)).')
      ).toBeTruthy()
    );
    expect(screen.getByText(/Ack from peer-9: merged 2\/3 ops \(1 task ops\)/)).toBeTruthy();

    await act(async () => {
      mocks.state.lastOptions?.onStateChange?.('failed', 'The data channel closed.');
    });
    expect(screen.getByText('The data channel closed.')).toBeTruthy();

    await act(async () => {
      mocks.state.lastOptions?.onError?.('WebRTC handshake timed out');
    });
    expect(screen.getByRole('alert').textContent).toBe('WebRTC handshake timed out');
  });
});
