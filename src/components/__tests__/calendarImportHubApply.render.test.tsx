// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import / Export hub's own calendar review, driven from an .ics file: one pair
 * already in the herd, one where neither animal exists, one unknown species code. Two breeding records
 * land, the animal the title names is added to the herd, and the third entry is reported.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Proves the hub door, not only the domain: the real `ImportExportHubScreen`, its real calendar review,
 * the shared writer (`buildCalendarImportBreedingWriter`) and the real `logBreedingAction`. The adapter
 * below is the only fake — it stands where the SQLite adapter stands — so the records asserted here are
 * the ones the store builds, with their due dates, sire ids and status.
 */
import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Animal, BreedingRecord, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { createEmptyAnimal } from '../../domain/models';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { BreedingDeps } from '../../hooks/workspaceStore/useBreeding';
import { logBreedingAction } from '../../hooks/workspaceStore/useBreeding';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { ImportExportHubScreen } from '../ImportExportHubScreen';

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: vi.fn(async () => undefined),
    downloadTextChunks: vi.fn(async () => undefined),
    downloadBinaryFile: vi.fn(async () => undefined),
  };
});

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:e-herd',
  'SUMMARY:RAB - bred Copper Creek Buck x Daisy',
  'DTSTART;VALUE=DATE:20261203',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-new',
  'SUMMARY:RAB - bred Maple x Clover',
  'DTSTART;VALUE=DATE:20261210',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:e-code',
  'SUMMARY:ZZZ - bred Maple x Clover',
  'DTSTART;VALUE=DATE:20261216',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const buck = makeAnimal('a-buck', {
  name: 'Copper Creek Buck',
  species: 'Rabbit',
  sex: 'Male',
});
const doe = makeAnimal('a-doe', { name: 'Daisy', species: 'Rabbit', sex: 'Female' });

const ledger = {
  animals: [] as Animal[],
  breedings: [] as BreedingRecord[],
  tasks: [] as WorkspaceTask[],
};

function snapshot(): WorkspaceSnapshot {
  return makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [buck, doe],
    settings: makeSettings({
      calendarImport: {
        speciesCodes: { Rabbit: 'RAB' },
        identifierField: 'name',
        pairOrder: 'either',
        titlesHaveNoSpeciesCode: false,
        defaultSpeciesName: '',
      },
    }),
  });
}

const saveCalendarAnimal = vi.fn(async (draft: AnimalSaveDraft) => {
  const animal = createEmptyAnimal({
    ...draft,
    id: draft.id ?? `new-${ledger.animals.length + 1}`,
  });
  ledger.animals.push(animal);
  return animal.id;
});

function breedingDeps(snap: WorkspaceSnapshot): BreedingDeps {
  return {
    snapshot: snap,
    snapshotRef: { current: snap },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: (async <T,>(fn: () => Promise<T>) => fn()) as BreedingDeps['enqueueStoreMutation'],
    adapter: {
      saveAnimalsBatch: async (animals: Animal[]) => {
        ledger.animals.push(...animals);
      },
      saveBreeding: async (breeding: BreedingRecord) => {
        ledger.breedings.push(breeding);
      },
      saveTasksBatch: async (tasks: WorkspaceTask[]) => {
        ledger.tasks.push(...tasks);
      },
      saveTask: async () => undefined,
      deleteTasksBatch: async () => undefined,
      deleteBreeding: async () => undefined,
    },
    deviceId: 'hub-test-device',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-14T10:00:00.000Z',
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify: () => undefined,
    reportPersistenceFailure: () => undefined,
    isOnline: () => false,
    setPendingCalendarSync: () => undefined,
  };
}

type HubProps = React.ComponentProps<typeof ImportExportHubScreen>;

function renderHub() {
  const snap = snapshot();
  const writeCalendarBreeding: NonNullable<HubProps['writeCalendarBreeding']> = (params) => {
    const animals = [...snap.animals];
    for (const animal of ledger.animals) {
      if (!animals.some((saved) => saved.id === animal.id)) animals.push(animal);
    }
    return logBreedingAction(breedingDeps({ ...snap, animals }), params);
  };

  render(
    <SyncConflictSliceProvider
      syncConflicts={[]}
      resolveSyncConflict={async () => undefined}
      dismissSyncConflict={async () => undefined}
    >
      <SyncStateSliceProvider
        backupStatus={null}
        syncOperations={[]}
        backupSyncStatus={null}
        pruneSyncWarning={null}
        storageStatus={null}
        cloudSyncState={null}
        cloudSyncBusy={false}
      >
        <VaultSliceProvider
          opfsSupported
          opfsVaultBackups={[]}
          rollingBackups={[]}
          coldStoreBundles={[]}
          onSaveManualOpfsVaultBackup={async () => undefined}
          onCreateVerifiedPreUpgradeBackup={async () => null}
          onRestoreOpfsVaultBackup={async () => undefined}
          onDeleteOpfsVaultBackup={async () => undefined}
          onRestoreRollingBackup={async () => undefined}
        >
          <ImportExportHubScreen
            snapshot={snap}
            engineName="SQLite WASM + IndexedDB"
            activeSpeciesName="Rabbit"
            deviceId="hub-test-device"
            initialSection="imports"
            onOpenSettings={vi.fn()}
            recordBackupExport={vi.fn()}
            onUpdateSettings={vi.fn()}
            onApplyPlatformImport={vi.fn(async () => undefined)}
            onImportJson={vi.fn(async () => undefined)}
            onImportBackupArchive={vi.fn(async () => undefined)}
            onImportDeltaOperations={vi.fn(async () => undefined)}
            onBuildLocalDeltaJson={() => ({ filename: 'delta.json', content: '{}' })}
            onExportSqliteBytes={vi.fn(async () => null)}
            onImportSqliteBytes={vi.fn(async () => undefined)}
            saveCalendarAnimal={saveCalendarAnimal}
            writeCalendarBreeding={writeCalendarBreeding}
          />
        </VaultSliceProvider>
      </SyncStateSliceProvider>
    </SyncConflictSliceProvider>
  );
}

beforeEach(() => {
  ledger.animals.length = 0;
  ledger.breedings.length = 0;
  ledger.tasks.length = 0;
  saveCalendarAnimal.mockClear();
});

afterEach(cleanup);

describe('calendar import through the hub', () => {
  it('creates the missing pair, saves both breedings and reports the unknown code', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Review a Calendar \(\.ICS\) File/i }));

    // The review's own file field, not the backup restorer's: the hub carries several.
    const input = screen.getByLabelText(/Calendar file \(\.ics or \.cal\)/i) as HTMLInputElement;
    const file = new File([ICS], 'breedings.ics', { type: 'text/calendar' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(document.body.textContent).toContain('3 entries'));
    expect(document.body.textContent).toContain('2 ready');
    expect(document.body.textContent).toContain('1 skipped');
    // The unknown code is reported before anything is written, so it is never dropped in silence.
    expect(document.body.textContent).toContain('ZZZ - bred Maple x Clover');
    expect(document.body.textContent).toContain('has no species');

    fireEvent.click(screen.getByRole('button', { name: 'Create 2 pairings' }));

    await waitFor(() => expect(ledger.breedings).toHaveLength(2));

    const [herdPairing, newPairing] = ledger.breedings;
    expect(herdPairing).toMatchObject({
      species: 'Rabbit',
      sireId: 'a-buck',
      damId: 'a-doe',
      sireName: 'Copper Creek Buck',
      damName: 'Daisy',
      bredDateIso: '2026-12-03',
      expectedDueDateIso: '2027-01-03',
      status: 'Bred',
    });
    expect(newPairing).toMatchObject({
      species: 'Rabbit',
      sireName: 'Maple',
      damName: 'Clover',
      bredDateIso: '2026-12-10',
      expectedDueDateIso: '2027-01-10',
      status: 'Bred',
    });
    // The animals the title named are in the herd, and the pairing points at them.
    expect(ledger.animals.map((animal) => animal.name).sort()).toEqual(['Clover', 'Maple']);
    expect(ledger.animals.map((animal) => animal.sex).sort()).toEqual(['Female', 'Male']);
    expect([newPairing.sireId, newPairing.damId]).toEqual(
      expect.arrayContaining(ledger.animals.map((animal) => animal.id))
    );

    expect(screen.getByRole('status').textContent).toContain('Created 2 breeding records.');
    expect(screen.getByRole('status').textContent).toContain('1 entry skipped.');
  });
});
