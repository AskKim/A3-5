// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the Print Timeline button on the Scheduler Gantt opens the labeled
 * 2-Week / 30-Day range picker and switches the printable wall sheet between both windows.
 * PART 2 — FOR AI / DEVELOPERS: Mounts the real `SchedulerGantt` with one in-window chore and
 * reads the print preview iframe's srcdoc after the range select changes.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SchedulerGantt } from '../SchedulerGantt';
import { addDaysIso, todayDateIso } from '../../domain/models';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { P2pReconciliationSummary } from '../../domain/p2pSyncProtocol';
import type { SyncOperation } from '../../domain/syncOutbox';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  copyTextWithFallback: vi.fn(async () => true),
}));

const snapshot: WorkspaceSnapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const settings = snapshot.settings;
const animals = snapshot.animals.filter((a) => a.species === speciesProfile.name);
const breedings = snapshot.breedings.filter((b) => b.species === speciesProfile.name);
const sampleTask = snapshot.tasks.filter((t) => t.species === speciesProfile.name)[0];

const today = todayDateIso();
const printTask: WorkspaceTask = {
  ...sampleTask,
  id: 'gantt-print-task',
  title: 'Clean the nestbox',
  category: 'Nestbox',
  priority: 'Normal',
  completed: false,
  startDateIso: addDaysIso(today, 1),
  dueDateIso: addDaysIso(today, 3),
  species: speciesProfile.name,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SchedulerGantt Print Timeline', () => {
  it('opens the labeled range picker and switches from 2-Week to 30-Day', async () => {
    render(
      <SchedulerGantt
        speciesProfile={speciesProfile}
        animals={animals}
        tasks={[printTask]}
        breedings={breedings}
        settings={settings}
        deviceId="device-local"
        syncOperations={[] as SyncOperation[]}
        syncConflicts={[]}
        backupSyncStatus={null}
        masterBackupJson="{}"
        p2pSyncEnabled={false}
        onToggleTask={vi.fn(async () => true)}
        onRescheduleTask={vi.fn(async () => true)}
        onApplySmartEscalations={vi.fn(async () => 1)}
        onDeleteTask={vi.fn()}
        onOpenAnimal={vi.fn()}
        onReconcileOutboxOps={vi.fn(async (): Promise<P2pReconciliationSummary> => ({
          peerDeviceId: 'peer-9',
          receivedOpsCount: 0,
          appliedOpCount: 0,
          taskOpsReceivedCount: 0,
          newConflictCount: 0,
          newTaskConflictCount: 0,
          reconciledAtIso: '2026-11-28T12:00:00.000Z',
        }))}
        onResolveSyncConflict={vi.fn(async () => undefined)}
        onDismissSyncConflict={vi.fn(async () => undefined)}
        onBuildLocalDeltaJson={() => ({ filename: 'delta_local.json', content: '{"ops":[]}' })}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: /Print Timeline/i }, { timeout: 5000 }));

    const select = (await screen.findByLabelText('Print range', {}, { timeout: 5000 })) as HTMLSelectElement;
    expect(select.value).toBe('14');

    const twoWeekSheet = await screen.findByTitle(
      `Gantt Wall Schedule — ${speciesProfile.name} (2-Week)`,
      {},
      { timeout: 5000 }
    );
    expect(twoWeekSheet.getAttribute('srcdoc') ?? '').toContain('Clean the nestbox');

    fireEvent.change(select, { target: { value: '30' } });
    const thirtyDaySheet = await screen.findByTitle(
      `Gantt Wall Schedule — ${speciesProfile.name} (30-Day)`,
      {},
      { timeout: 5000 }
    );
    expect(thirtyDaySheet.getAttribute('srcdoc') ?? '').toContain('Clean the nestbox');
  });
});
