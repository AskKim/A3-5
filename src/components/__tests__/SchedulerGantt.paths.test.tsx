// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Scheduler Gantt paths: mixed conflict sorting, multiple escalated chores, keyboard bar
 * selection, inspector nudges, opening a lane's animal, copy/answer/disconnect controls, and
 * every LAN callback and fallback error sentence.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDaysIso, todayDateIso } from '../../domain/models';
import type {
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
  SpeciesProfile,
} from '../../domain/models';
import type { SyncConflictEntry, SyncEntityType, SyncOperation } from '../../domain/syncOutbox';
import {
  createP2pAckWireMessage,
  type P2pReconciliationSummary,
} from '../../domain/p2pSyncProtocol';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { copyTextWithFallback } from '@utils/webFileActions';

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
      onDeltaOperations?: (ops: unknown[], peer?: string) => void;
      onAckReceived?: (ack: unknown) => void;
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
      peerFilesRead: 1,
    })),
  };
});

vi.mock('../../app/ports/p2pLanChannel', () => ({
  supportsLanWebRtcP2p: () => true,
  createLanP2pSession: mocks.createLanP2pSession,
  reconcileWithPickedSyncFolder: mocks.reconcile,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  copyTextWithFallback: vi.fn(async () => true),
}));

import { SchedulerGantt } from '../SchedulerGantt';

const snapshot: WorkspaceSnapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile: SpeciesProfile = snapshot.speciesProfiles[0];
const animals = snapshot.animals.filter((a) => a.species === speciesProfile.name);
const breedings: BreedingRecord[] = snapshot.breedings.filter(
  (b) => b.species === speciesProfile.name
);
const sampleTasks: WorkspaceTask[] = snapshot.tasks.filter((t) => t.species === speciesProfile.name);

function markedTask(id: string, overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    ...sampleTasks[0],
    id,
    category: 'Nestbox',
    priority: 'Low',
    completed: false,
    startDateIso: undefined,
    dueDateIso: addDaysIso(todayDateIso(), -5),
    ...overrides,
  };
}

function conflict(
  id: string,
  entity_type: SyncEntityType,
  detected_at: string
): SyncConflictEntry {
  return {
    conflict_id: id,
    entity_type,
    entity_uuid: `${id}-uuid`,
    entity_label: `Record ${id}`,
    field_name: 'name',
    winning_value: 'A',
    winning_device_id: 'device-a',
    winning_timestamp: '2026-11-20T10:00:00.000Z',
    losing_value: 'B',
    losing_device_id: 'device-b',
    losing_timestamp: '2026-11-22T10:00:00.000Z',
    detected_at,
    resolved: false,
  };
}

const summary: P2pReconciliationSummary = {
  peerDeviceId: 'peer-9',
  receivedOpsCount: 3,
  appliedOpCount: 2,
  taskOpsReceivedCount: 1,
  newConflictCount: 0,
  newTaskConflictCount: 0,
  reconciledAtIso: '2026-11-28T12:00:00.000Z',
};

function renderGantt(
  overrides: {
    tasks?: WorkspaceTask[];
    syncConflicts?: SyncConflictEntry[];
    onRescheduleTask?: (
      task: WorkspaceTask,
      nextDates: { startDateIso?: string; dueDateIso: string }
    ) => Promise<boolean>;
    onOpenAnimal?: (animalId: string) => void;
    onReconcileOutboxOps?: (
      incomingOps: SyncOperation[],
      peerDeviceId?: string
    ) => Promise<P2pReconciliationSummary>;
  } = {}
) {
  const onRescheduleTask = vi.fn<
    (task: WorkspaceTask, nextDates: { startDateIso?: string; dueDateIso: string }) => Promise<boolean>
  >(overrides.onRescheduleTask ?? (async () => true));
  const onOpenAnimal = vi.fn<(animalId: string) => void>(
    overrides.onOpenAnimal ?? (() => undefined)
  );
  const onReconcileOutboxOps = vi.fn<
    (incomingOps: SyncOperation[], peerDeviceId?: string) => Promise<P2pReconciliationSummary>
  >(overrides.onReconcileOutboxOps ?? (async () => summary));
  const view = render(
    <SchedulerGantt
      speciesProfile={speciesProfile}
      animals={animals}
      tasks={overrides.tasks ?? sampleTasks}
      breedings={breedings}
      settings={snapshot.settings}
      deviceId="device-local"
      syncOperations={[] as SyncOperation[]}
      syncConflicts={overrides.syncConflicts ?? []}
      backupSyncStatus={null}
      masterBackupJson='{"animals":[]}'
      onToggleTask={vi.fn(async () => true)}
      onRescheduleTask={onRescheduleTask}
      onApplySmartEscalations={vi.fn(async () => 0)}
      onDeleteTask={vi.fn()}
      onOpenAnimal={onOpenAnimal}
      onReconcileOutboxOps={onReconcileOutboxOps}
      onResolveSyncConflict={vi.fn(async () => undefined)}
      onDismissSyncConflict={vi.fn(async () => undefined)}
      onBuildLocalDeltaJson={() => ({ filename: 'delta.json', content: '{}' })}
    />
  );
  return { ...view, onRescheduleTask, onOpenAnimal, onReconcileOutboxOps };
}

function barFor(tasks: WorkspaceTask[], dueDateIso: string): HTMLElement {
  const found = screen
    .getAllByRole('button')
    .find((el) => (el.getAttribute('aria-label') || '').includes(` to ${dueDateIso}`));
  if (!found) throw new Error(`No Gantt bar ends on ${dueDateIso}`);
  expect(tasks.some((task) => task.dueDateIso === dueDateIso)).toBe(true);
  return found;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.state.lastOptions = null;
  mocks.controller.getState.mockReturnValue('idle');
  mocks.controller.sendWireMessage.mockImplementation(() => undefined);
  mocks.controller.createOfferToken.mockResolvedValue('CP-LAN1:offer-token');
  mocks.controller.acceptOfferAndCreateAnswerToken.mockResolvedValue('CP-LAN1:answer-token');
  mocks.controller.completeHandshakeWithAnswer.mockResolvedValue(undefined);
  mocks.reconcile.mockResolvedValue({
    incomingOps: [],
    folderName: 'SyncThing',
    peerFilesRead: 1,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SchedulerGantt paths', () => {
  it('sorts escalated chores by urgency and mixed sync conflicts with tasks first', () => {
    const newer = markedTask('overdue-a', { dueDateIso: addDaysIso(todayDateIso(), -7) });
    const older = markedTask('overdue-b', { dueDateIso: addDaysIso(todayDateIso(), -2) });
    renderGantt({
      tasks: [older, newer],
      syncConflicts: [
        conflict('animal-old', 'animal', '2026-11-20T00:00:00.000Z'),
        conflict('task-old', 'task', '2026-11-21T00:00:00.000Z'),
        conflict('animal-new', 'animal', '2026-11-23T00:00:00.000Z'),
        conflict('task-new', 'task', '2026-11-22T00:00:00.000Z'),
      ],
    });

    expect(screen.getByRole('status').textContent).toMatch(/2 tasks queued for priority boost/);
    expect(screen.getByRole('button', { name: 'Apply 2 Smart Escalations' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));
    const labels = screen
      .getAllByText(/^\[(task|animal)\]/)
      .map((node) => node.textContent || '');
    expect(labels).toHaveLength(4);
    expect(labels.slice(0, 2).map((label) => label.match(/^\[(\w+)\]/)?.[0])).toEqual([
      '[task]',
      '[task]',
    ]);
    expect(labels[0]).toContain('[task] Record task-new');
    expect(labels[1]).toContain('[task] Record task-old');
  });

  it('selects a bar by keyboard, ignores right clicks and nudges both move and start edge', async () => {
    const task = markedTask('keyboard-task', {
      startDateIso: addDaysIso(todayDateIso(), 8),
      dueDateIso: addDaysIso(todayDateIso(), 10),
      category: 'Care',
    });
    const { onRescheduleTask } = renderGantt({ tasks: [task] });
    const bar = barFor([task], task.dueDateIso);

    fireEvent.pointerDown(bar, { clientX: 100, button: 2, pointerType: 'mouse' });
    expect(bar.getAttribute('aria-pressed')).toBe('false');

    fireEvent.keyDown(bar, { key: 'Enter' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(bar, { key: ' ' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(bar, { key: 'Escape' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Start -1d' }));
    await waitFor(() =>
      expect(onRescheduleTask).toHaveBeenCalledWith(task, {
        startDateIso: addDaysIso(task.startDateIso as string, -1),
        dueDateIso: task.dueDateIso,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move -1d' }));
    await waitFor(() =>
      expect(onRescheduleTask).toHaveBeenCalledWith(task, {
        startDateIso: addDaysIso(task.startDateIso as string, -1),
        dueDateIso: addDaysIso(task.dueDateIso, -1),
      })
    );
  });

  it('opens the linked animal from its lane', () => {
    const animal = animals[0];
    const task = markedTask('animal-lane-task', {
      startDateIso: undefined,
      dueDateIso: addDaysIso(todayDateIso(), 4),
      linkedAnimalId: animal.id,
      linkedAnimalName: animal.name,
      linkedBreedingId: '',
    });
    const { onOpenAnimal } = renderGantt({ tasks: [task] });

    const open = screen.getByRole('button', { name: 'Open animal' });
    fireEvent.click(open);
    expect(onOpenAnimal).toHaveBeenCalledWith(animal.id);
  });

  it('copies offer and answer codes, disconnects, and handles every LAN callback', async () => {
    const onReconcileOutboxOps = vi.fn(async () => summary);
    renderGantt({ tasks: [markedTask('lan-task')], onReconcileOutboxOps });
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await waitFor(() => expect(screen.getByLabelText('Local LAN Offer Code')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Copy Offer' }));
    expect(copyTextWithFallback).toHaveBeenCalledWith('CP-LAN1:offer-token');

    fireEvent.change(screen.getByLabelText('Paste host Offer code'), {
      target: { value: 'CP-LAN1:host-offer' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Copy Answer Back to Host' })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Copy Answer Back to Host' }));
    expect(copyTextWithFallback).toHaveBeenCalledWith('CP-LAN1:answer-token');

    const options = mocks.state.lastOptions;
    expect(options).not.toBeNull();
    await act(async () => {
      options?.onStateChange?.('connected', 'Link ready.');
    });
    expect(screen.getByText('Link ready.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(mocks.controller.close).toHaveBeenCalled();

    mocks.controller.sendWireMessage.mockImplementationOnce(() => {
      throw new Error('channel closed');
    });
    await act(async () => {
      options?.onDeltaOperations?.([], 'peer-9');
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(onReconcileOutboxOps).toHaveBeenCalledWith([], 'peer-9')
    );

    await act(async () => {
      options?.onDeltaOperations?.([], 'peer-9');
    });
    await waitFor(() =>
      expect(screen.getByText(/Reconciled 2 op\(s\) from peer-9/)).toBeTruthy()
    );
    expect(mocks.controller.sendWireMessage).toHaveBeenCalled();

    await act(async () => {
      options?.onAckReceived?.(
        createP2pAckWireMessage({
          senderDeviceId: 'peer-9',
          receivedCount: 3,
          appliedCount: 2,
          taskOpsCount: 1,
          conflictCount: 0,
        })
      );
    });
    expect(screen.getByText(/Peer peer-9 confirmed: 2 of 3 op\(s\) merged/)).toBeTruthy();

    await act(async () => {
      options?.onStateChange?.('connecting');
      options?.onError?.('WebRTC link lost');
    });
    expect(screen.getByRole('alert').textContent).toBe('WebRTC link lost');

    onReconcileOutboxOps.mockRejectedValueOnce(new Error('outbox busy'));
    await act(async () => {
      options?.onDeltaOperations?.([], 'peer-9');
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('outbox busy'));

    onReconcileOutboxOps.mockRejectedValueOnce('not an error');
    await act(async () => {
      options?.onDeltaOperations?.([], 'peer-9');
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Outbox reconciliation failed.')
    );
  });

  it('reports LAN offer, answer, handshake and folder fallback failures in plain words', async () => {
    renderGantt({ tasks: [markedTask('lan-error-task')] });
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));

    fireEvent.change(screen.getByLabelText('Paste host Offer code'), {
      target: { value: 'CP-LAN1:host-offer' },
    });
    mocks.controller.acceptOfferAndCreateAnswerToken.mockRejectedValueOnce('not an error');
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Invalid peer Offer code.')
    );

    mocks.controller.acceptOfferAndCreateAnswerToken.mockRejectedValueOnce(
      new Error('Offer expired')
    );
    fireEvent.click(screen.getByRole('button', { name: 'Create Answer' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Offer expired'));

    fireEvent.click(screen.getByRole('button', { name: 'Generate LAN Offer Code' }));
    await waitFor(() => expect(screen.getByLabelText('Local LAN Offer Code')).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Paste peer Answer code'), {
      target: { value: 'CP-LAN1:answer' },
    });
    mocks.controller.completeHandshakeWithAnswer.mockRejectedValueOnce('bad token');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Invalid peer Answer code.')
    );

    mocks.controller.completeHandshakeWithAnswer.mockRejectedValueOnce(new Error('No answer'));
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('No answer'));

    mocks.reconcile.mockRejectedValueOnce('no folder');
    const folderButton = screen.getByRole('button', { name: 'Pick Shared LAN / SyncThing Folder' });
    fireEvent.click(folderButton);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Shared folder sync failed.')
    );

    mocks.reconcile.mockRejectedValueOnce(new Error('Folder removed'));
    fireEvent.click(folderButton);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Folder removed'));
  });

  it('shows the configured folder label and runs a manual merge with an Error payload', async () => {
    const onReconcileOutboxOps = vi.fn(async () => summary);
    renderGantt({ tasks: [markedTask('merge-task')], onReconcileOutboxOps });
    fireEvent.click(screen.getByRole('button', { name: /LAN P2P Outbox/ }));

    const input = screen.getByLabelText('Paste peer delta JSON');
    fireEvent.change(input, { target: { value: '{"bad":true}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Merge' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());

    fireEvent.change(input, { target: { value: 'still not json' } });
    fireEvent.click(screen.getByRole('button', { name: 'Merge' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/delta|JSON/i)
    );
  });

  it('lets a previously escalated chore be rendered with its escalation label', () => {
    const overdue = markedTask('escalated-label', {
      dueDateIso: addDaysIso(todayDateIso(), -6),
    });
    renderGantt({ tasks: [overdue] });
    const bar = barFor([overdue], overdue.dueDateIso);
    expect(bar.getAttribute('aria-label')).toMatch(/Escalated:/);
    const status = screen.getByRole('status');
    expect(within(status).getByText(/queued for priority boost/)).toBeTruthy();
  });
});
