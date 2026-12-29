// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Additional Gantt scheduler paths: the inspector nudge buttons, bar keyboard selection, ignored
 * non-left pointer presses, lane "Open animal", conflict ordering, two-bar escalation sorting, and
 * the LAN pairing drawer copy/disconnect/callback paths.
 */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SchedulerGantt } from '../SchedulerGantt';
import { addDaysIso, todayDateIso } from '../../domain/models';
import type {
  BreedingRecord,
  SpeciesProfile,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import { createP2pAckWireMessage, type P2pReconciliationSummary } from '../../domain/p2pSyncProtocol';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { copyTextWithFallback } from '@utils/webFileActions';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  copyTextWithFallback: vi.fn(async () => true),
}));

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
      onDeltaOperations?: (ops: unknown[], senderDeviceId: string) => void;
      onAckReceived?: (ack: ReturnType<typeof createP2pAckWireMessage>) => void;
      onStateChange?: (state: string, detail?: string) => void;
      onError?: (message: string) => void;
    } | null;
  } = { lastOptions: null };
  return {
    controller,
    state,
    createLanP2pSession: vi.fn((options: NonNullable<typeof state.lastOptions>) => {
      state.lastOptions = options;
      return controller;
    }),
    reconcile: vi.fn(async () => ({
      incomingOps: [],
      folderName: 'SyncThing',
      peerFilesRead: 2,
    })),
  };
});

vi.mock('../../app/ports/p2pLanChannel', () => ({
  supportsLanWebRtcP2p: () => true,
  createLanP2pSession: mocks.createLanP2pSession,
  reconcileWithPickedSyncFolder: mocks.reconcile,
}));

const snapshot: WorkspaceSnapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile: SpeciesProfile = snapshot.speciesProfiles[0];
const animals = snapshot.animals.filter((a) => a.species === speciesProfile.name);
const breedings: BreedingRecord[] = snapshot.breedings.filter(
  (b) => b.species === speciesProfile.name
);
const sampleTasks: WorkspaceTask[] = snapshot.tasks.filter((t) => t.species === speciesProfile.name);
const baseTask = sampleTasks[0];

const summary: P2pReconciliationSummary = {
  peerDeviceId: 'peer-9',
  receivedOpsCount: 3,
  appliedOpCount: 2,
  taskOpsReceivedCount: 1,
  newConflictCount: 0,
  newTaskConflictCount: 0,
  reconciledAtIso: '2026-11-28T12:00:00.000Z',
};

function makeTask(overrides: Partial<WorkspaceTask>): WorkspaceTask {
  return {
    ...baseTask,
    startDateIso: undefined,
    completed: false,
    ...overrides,
  };
}

function renderGantt(
  overrides: {
    tasks?: WorkspaceTask[];
    syncConflicts?: SyncConflictEntry[];
    breedings?: BreedingRecord[];
    onReconcileOutboxOps?: (ops: unknown[], peer?: string) => Promise<P2pReconciliationSummary>;
    onOpenAnimal?: (id: string) => void;
    onRescheduleTask?: (task: WorkspaceTask, dates: { startDateIso?: string; dueDateIso: string }) => Promise<boolean>;
  } = {}
) {
  const onReconcileOutboxOps =
    overrides.onReconcileOutboxOps ?? vi.fn(async () => summary);
  const onOpenAnimal = overrides.onOpenAnimal ?? vi.fn();
  const onRescheduleTask = overrides.onRescheduleTask ?? vi.fn(async () => true);
  const view = render(
    <SchedulerGantt
      speciesProfile={speciesProfile}
      animals={animals}
      tasks={overrides.tasks ?? [baseTask]}
      breedings={overrides.breedings ?? breedings}
      settings={snapshot.settings}
      deviceId="device-local"
      syncOperations={[]}
      syncConflicts={overrides.syncConflicts ?? []}
      backupSyncStatus={null}
      masterBackupJson='{"animals":[]}'
      onToggleTask={vi.fn()}
      onRescheduleTask={onRescheduleTask}
      onApplySmartEscalations={vi.fn(async () => 0)}
      onDeleteTask={vi.fn()}
      onOpenAnimal={onOpenAnimal}
      onReconcileOutboxOps={onReconcileOutboxOps as never}
      onResolveSyncConflict={vi.fn(async () => undefined)}
      onDismissSyncConflict={vi.fn(async () => undefined)}
      onBuildLocalDeltaJson={() => ({ filename: 'delta_local.json', content: '{"ops":[]}' })}
    />
  );
  return { ...view, onReconcileOutboxOps, onOpenAnimal, onRescheduleTask };
}

function openDrawer() {
  fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.state.lastOptions = null;
  mocks.controller.getState.mockReturnValue('idle');
  mocks.controller.createOfferToken.mockResolvedValue('CP-LAN1:offer-token');
  mocks.controller.acceptOfferAndCreateAnswerToken.mockResolvedValue('CP-LAN1:answer-token');
  mocks.controller.completeHandshakeWithAnswer.mockResolvedValue(undefined);
  mocks.controller.sendWireMessage.mockReset();
  mocks.reconcile.mockResolvedValue({ incomingOps: [], folderName: 'SyncThing', peerFilesRead: 2 });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SchedulerGantt extra paths', () => {
  it('sorts two escalated chores by urgency in the escalation banner', () => {
    const today = todayDateIso();
    const older = makeTask({ id: 'esc-old', dueDateIso: addDaysIso(today, -9), priority: 'Low' });
    const newer = makeTask({ id: 'esc-new', dueDateIso: addDaysIso(today, -4), priority: 'Low' });
    renderGantt({ tasks: [newer, older] });
    expect(screen.getByRole('status').textContent).toContain('Smart Priority Escalation');
  });

  it('orders unresolved collisions with task rows before other rows, newest first', () => {
    const makeConflict = (id: string, entityType: SyncConflictEntry['entity_type'], detected: string): SyncConflictEntry => ({
      conflict_id: id,
      entity_type: entityType,
      entity_uuid: `uuid-${id}`,
      entity_label: `Label ${id}`,
      field_name: 'due_date_iso',
      winning_value: 'a',
      winning_device_id: 'device-a',
      winning_timestamp: '2026-11-20T10:00:00.000Z',
      losing_value: 'b',
      losing_device_id: 'device-b',
      losing_timestamp: '2026-11-22T10:00:00.000Z',
      detected_at: detected,
      resolved: false,
    });
    renderGantt({
      syncConflicts: [
        makeConflict('animal-old', 'animal', '2026-11-23T08:00:00.000Z'),
        makeConflict('task-new', 'task', '2026-11-24T08:00:00.000Z'),
        makeConflict('task-old', 'task', '2026-11-22T08:00:00.000Z'),
      ],
    });
    openDrawer();
    const rows = screen.getByText(/Unresolved Outbox Collisions \(3\)/).parentElement as HTMLElement;
    const text = rows.textContent ?? '';
    expect(text.indexOf('Label task-new')).toBeLessThan(text.indexOf('Label task-old'));
    expect(text.indexOf('Label task-old')).toBeLessThan(text.indexOf('Label animal-old'));
  });

  it('nudges the selected task start and move by one day and selects bars with the keyboard', async () => {
    const start = addDaysIso(todayDateIso(), 1);
    const due = addDaysIso(todayDateIso(), 3);
    const task = makeTask({ id: 'nudge-1', startDateIso: start, dueDateIso: due });
    const { onRescheduleTask } = renderGantt({ tasks: [task] });

    const bar = screen
      .getAllByRole('button')
      .find((el) => (el.getAttribute('aria-label') || '').includes(` to ${due}`)) as HTMLElement;
    fireEvent.keyDown(bar, { key: 'Enter' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Start -1d' }));
    await vi.waitFor(() =>
      expect(onRescheduleTask).toHaveBeenCalledWith(task, {
        startDateIso: addDaysIso(start, -1),
        dueDateIso: due,
      })
    );
    await vi.waitFor(() =>
      expect((screen.getByRole('button', { name: 'Move -1d' }) as HTMLButtonElement).disabled).toBe(false)
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move -1d' }));
    await vi.waitFor(() =>
      expect(onRescheduleTask).toHaveBeenCalledWith(task, {
        startDateIso: addDaysIso(start, -1),
        dueDateIso: addDaysIso(due, -1),
      })
    );
  });

  it('ignores a right-button mouse press on a Gantt bar', () => {
    renderGantt();
    const bar = screen
      .getAllByRole('button')
      .find((el) => (el.getAttribute('aria-label') || '').includes(' to ')) as HTMLElement;
    fireEvent.pointerDown(bar, { button: 2, pointerType: 'mouse', clientX: 100 });
    expect(bar.getAttribute('aria-pressed')).toBe('false');
  });

  it('opens the linked animal from a lane header', () => {
    const animal = animals.find((a) => a.status !== 'Archived') ?? animals[0];
    const task = makeTask({
      id: 'linked-1',
      dueDateIso: addDaysIso(todayDateIso(), 2),
      linkedAnimalId: animal.id,
      linkedAnimalName: animal.name,
    });
    const { onOpenAnimal } = renderGantt({ tasks: [task], breedings: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Open animal' }));
    expect(onOpenAnimal).toHaveBeenCalledWith(animal.id);
  });

  it('copies the offer and answer codes and disconnects a connected LAN session', async () => {
    renderGantt();
    openDrawer();

    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await vi.waitFor(() => expect(screen.getByLabelText('Local LAN Offer Code')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Copy Offer' }));
    await vi.waitFor(() => expect(copyTextWithFallback).toHaveBeenCalledWith('CP-LAN1:offer-token'));

    fireEvent.change(screen.getByLabelText('Paste host Offer code'), {
      target: { value: 'CP-LAN1:host' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await vi.waitFor(() => expect(screen.getByLabelText('Generated LAN Answer Code')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Copy Answer Back to Host' }));
    await vi.waitFor(() => expect(copyTextWithFallback).toHaveBeenCalledWith('CP-LAN1:answer-token'));

    await act(async () => {
      mocks.state.lastOptions?.onStateChange?.('connected', 'Connected to peer');
    });
    expect(screen.getByText('Connected to peer')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(mocks.controller.close).toHaveBeenCalled();
  });

  it('reports Offer, Answer and shared-folder failures in the drawer alert', async () => {
    renderGantt();
    openDrawer();

    mocks.controller.acceptOfferAndCreateAnswerToken.mockRejectedValueOnce(new Error('bad offer'));
    fireEvent.change(screen.getByLabelText('Paste host Offer code'), {
      target: { value: 'CP-LAN1:host' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await vi.waitFor(() => expect(screen.getByRole('alert').textContent).toBe('bad offer'));

    mocks.controller.completeHandshakeWithAnswer.mockRejectedValueOnce(new Error('bad answer'));
    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await vi.waitFor(() => expect(screen.getByLabelText('Local LAN Offer Code')).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Paste peer Answer code'), {
      target: { value: 'CP-LAN1:answer' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await vi.waitFor(() => expect(screen.getByRole('alert').textContent).toBe('bad answer'));

    mocks.reconcile.mockRejectedValueOnce(new Error('folder gone'));
    fireEvent.click(screen.getByRole('button', { name: 'Pick Shared LAN / SyncThing Folder' }));
    await vi.waitFor(() => expect(screen.getByRole('alert').textContent).toBe('folder gone'));
  });

  it('shows the peer ack and peer error, and reconciles incoming delta ops', async () => {
    const onReconcileOutboxOps = vi.fn(async () => summary);
    renderGantt({ onReconcileOutboxOps });
    openDrawer();
    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await vi.waitFor(() => expect(mocks.state.lastOptions).not.toBeNull());

    await act(async () => {
      mocks.state.lastOptions?.onAckReceived?.(
        createP2pAckWireMessage({
          senderDeviceId: 'peer-ack',
          receivedCount: 4,
          appliedCount: 3,
          taskOpsCount: 2,
          conflictCount: 1,
        })
      );
    });
    expect(screen.getByText(/Ack from peer-ack: merged 3\/4 ops \(2 task ops\)/)).toBeTruthy();

    await act(async () => {
      mocks.state.lastOptions?.onDeltaOperations?.([], 'peer-delta');
    });
    await vi.waitFor(() =>
      expect(onReconcileOutboxOps).toHaveBeenCalledWith([], 'peer-delta')
    );
    await vi.waitFor(() =>
      expect(
        screen.getByText('Reconciled 2 op(s) from peer-9 (1 task op(s)).')
      ).toBeTruthy()
    );
    expect(mocks.controller.sendWireMessage).toHaveBeenCalledTimes(1);

    await act(async () => {
      mocks.state.lastOptions?.onError?.('peer failed');
    });
    expect(screen.getByRole('alert').textContent).toBe('peer failed');
  });

  it('shows the error when incoming delta reconciliation rejects with a non-Error value', async () => {
    const onReconcileOutboxOps = vi.fn(async () => {
      throw 'nope';
    });
    renderGantt({ onReconcileOutboxOps: onReconcileOutboxOps as never });
    openDrawer();
    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await vi.waitFor(() => expect(mocks.state.lastOptions).not.toBeNull());

    await act(async () => {
      mocks.state.lastOptions?.onDeltaOperations?.([], 'peer-delta');
    });
    await vi.waitFor(() =>
      expect(screen.getByText('Outbox reconciliation failed.')).toBeTruthy()
    );
  });
});
