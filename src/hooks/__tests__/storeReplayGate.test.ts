// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A recorded replay of keeper flows through the real workspace store.
 * It records what the store writes, in order, and the final persisted workspace, and fails when a
 * refactor changes either. It is the proof gate for the W1 shape split
 * (`AskKim/staging` `plans/workorder-w1-store-split.yaml`, row P1), written before any source
 * moves.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `storeReplayGate.test.ts` — recorded-replay gate for `useWorkspaceStore`.
 *
 * The store's hook body moves state, closures and call order, so a diff cannot prove a split
 * changed nothing. This gate boots the real hook over `createMemoryStorageAdapter`, runs a fixed
 * keeper session through the public store actions, and records:
 *   - the ordered adapter write log produced by each step (`save:animal:<id>`, `replace`, ...);
 *   - a small result object read back from the live store after each step;
 *   - the final persisted snapshot (`adapter.read()`).
 *
 * Volatile values are normalised before comparing: ISO timestamps become `<iso>`, generated UUIDs
 * become `<uuid>`, and device ids become `<device>`. Everything else — keys, order, values, which
 * collections were written, the number of writes — must match `storeReplay.fixtures.json` exactly.
 *
 * Regenerate the fixture only when a deliberate behaviour change is the point of the landing:
 *   UPDATE_STORE_REPLAY_FIXTURES=1 npx vitest run src/hooks/__tests__/storeReplayGate.test.ts
 * then review the diff of `storeReplay.fixtures.json` in the same commit.
 *
 * The flows: boot, save and edit two parent animals, log a breeding with cascaded chores, save a
 * litter outcome with kits, export and restore a full backup JSON, import a breeding record the
 * CSV path writes, and receive a cross-tab database commit from another tab.
 */
import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { Animal, BreedingRecord, WorkspaceSnapshot } from '../../domain/models';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { publishCrossTabDbCommit } from '../../storage/localSyncChannels';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const FIXTURE_PATH = path.resolve(import.meta.dirname, 'storeReplay.fixtures.json');
// B3 (`b2611b2ed`) moved the new-workspace default delivery mode to `google_calendar`;
// `offline_ics` is now an opt-in override.

const sire = makeAnimal('replay-sire-1', {
  name: 'Atlas',
  sex: 'Male',
  status: 'Active',
  birthDateIso: '2025-01-01',
});
const dam = makeAnimal('replay-dam-1', {
  name: 'Briar',
  sex: 'Female',
  status: 'Active',
  birthDateIso: '2025-01-01',
});

const importedBreeding: BreedingRecord = {
  id: 'replay-import-breeding-1',
  species: 'Rabbit',
  sireId: '',
  damId: '',
  sireName: 'Imported Buck',
  damName: 'Imported Doe',
  bredDateIso: '2026-09-01',
  expectedDueDateIso: '2026-10-02',
  actualBirthDateIso: '2026-10-03',
  status: 'Born',
  notes: 'CSV replay row',
  liveCount: 3,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  projectedCoiPercent: 0,
  offspringCreated: false,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-10-03T00:00:00.000Z',
  _rev: 1,
};

interface StepRecord {
  name: string;
  writes: string[];
  result: unknown;
}

const ISO_TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeValue(value: unknown): unknown {
  if (typeof value === 'string') {
    if (ISO_TS.test(value)) return '<iso>';
    if (UUID_RE.test(value)) return '<uuid>';
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => normalizeValue(item));
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (inner === undefined) continue;
      if (key === 'deviceId' || key === 'device_id') {
        out[key] = '<device>';
        continue;
      }
      out[key] = normalizeValue(inner);
    }
    return out;
  }
  return value;
}

function sortedTitles(tasks: Array<{ title: string }>): string[] {
  return tasks.map((t) => t.title).sort();
}

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
});

beforeEach(() => {
  window.localStorage.clear();
  let uuidCounter = 0;
  vi.spyOn(globalThis.crypto, 'randomUUID').mockImplementation(() => {
    uuidCounter += 1;
    const hex = uuidCounter.toString(16).padStart(12, '0');
    return `00000000-0000-4000-8000-${hex}` as ReturnType<typeof crypto.randomUUID>;
  });
});

describe('workspace store recorded replay gate', () => {
  it('replays the keeper flows with the recorded writes and persisted snapshot', async () => {
    const initial = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [structuredClone(sire), structuredClone(dam)],
    });
    const adapter = createMemoryStorageAdapter(initial);
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    const store = () => view.result.current;
    const steps: StepRecord[] = [];
    let cursor = 0;

    function takeWrites(): string[] {
      const fresh = adapter.writes.slice(cursor);
      cursor = adapter.writes.length;
      return fresh.map((line) => String(normalizeValue(line)));
    }

    async function step(
      name: string,
      action: () => Promise<unknown> | unknown,
      settle: () => void,
      read: () => unknown
    ): Promise<void> {
      await act(async () => {
        await action();
      });
      await waitFor(settle, { timeout: 10_000 });
      steps.push({ name, writes: takeWrites(), result: normalizeValue(read() ?? null) });
    }

    await waitFor(() => expect(store().isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(store().snapshot).not.toBeNull(), { timeout: 10_000 });

    await step(
      'boot',
      () => {
        store().setRoute('breeding');
      },
      () => expect(store().route).toBe('breeding'),
      () => ({
        route: store().route,
        animalIds: store().snapshot!.animals.map((a) => a.id).sort(),
        species: store().snapshot!.speciesProfiles.map((s) => s.name).sort(),
      })
    );

    await step(
      'save-parent',
      async () => {
        const editedDam = {
          ...store().snapshot!.animals.find((a) => a.id === dam.id)!,
        } as Animal;
        editedDam.name = 'Briar Updated';
        await store().saveAnimal(editedDam);
        store().setRoute('herd');
      },
      () =>
        expect(store().snapshot!.animals.find((a) => a.id === dam.id)?.name).toBe('Briar Updated'),
      () => ({
        animals: store().snapshot!.animals.map((a) => `${a.id}|${a.name}|${a.sex}|${a.status}`),
        activeNames: (store().activeSpeciesData?.animals ?? []).map((a) => a.name).sort(),
        statusMessage: store().statusMessage,
      })
    );

    await step(
      'log-breeding',
      async () => {
        const current = store().snapshot!;
        await store().logBreedingWithCascade({
          sire: current.animals.find((a) => a.id === sire.id)!,
          dam: current.animals.find((a) => a.id === dam.id)!,
          bredDateIso: '2026-12-01',
          status: 'Bred',
          notes: 'Replay pairing',
          autoScheduleChores: true,
          suppressStatusMessage: true,
        });
      },
      () => expect(store().snapshot!.breedings.length).toBe(1),
      () => {
        const breeding = store().snapshot!.breedings[0];
        const linked = store().snapshot!.tasks.filter((t) => t.linkedBreedingId === breeding.id);
        return {
          breeding: {
            status: breeding.status,
            sireId: breeding.sireId,
            damId: breeding.damId,
            bredDateIso: breeding.bredDateIso,
            expectedDueDateIso: breeding.expectedDueDateIso,
          },
          linkedChoreCount: linked.length,
          linkedChoreTitles: sortedTitles(linked),
          linkedChoresOpen: linked.filter((t) => !t.completed).length,
        };
      }
    );

    await step(
      'litter-outcome',
      async () => {
        const breeding = store().snapshot!.breedings[0];
        await store().updateBreedingOutcome(breeding, {
          status: 'Born',
          actualBirthDateIso: '2026-12-20',
          liveCount: 2,
          stillbornCount: 0,
          fosteredCount: 0,
          weanedCount: 0,
          notes: 'Replay litter',
          registerJuniorCount: 2,
          shiftPostBirthTasksToActualDate: true,
        });
      },
      () => expect(store().snapshot!.breedings[0].status).toBe('Born'),
      () => {
        const after = store().snapshot!.breedings[0];
        const kits = store()
          .snapshot!.animals.filter((a) => a.damId === dam.id && a.sireId === sire.id);
        const linked = store().snapshot!.tasks.filter((t) => t.linkedBreedingId === after.id);
        return {
          status: after.status,
          actualBirthDateIso: after.actualBirthDateIso,
          liveCount: after.liveCount,
          stillbornCount: after.stillbornCount,
          kitCount: kits.length,
          kits: kits
            .map((k) => `${k.name ?? ''}|${k.status}|${k.sex}|${k.birthDateIso}`)
            .sort(),
          linkedChoreCount: linked.length,
          linkedChoreTitles: sortedTitles(linked),
          linkedChoresOpen: linked.filter((t) => !t.completed).length,
        };
      }
    );

    let backupJson = '';
    await step(
      'export-backup',
      () => {
        backupJson = exportWorkspaceBackupJson(store().snapshot!);
      },
      () => expect(backupJson.length).toBeGreaterThan(100),
      () => {
        const parsed = JSON.parse(backupJson) as { workspaceName?: string; animals?: unknown[] };
        return {
          workspaceName: parsed.workspaceName,
          animalCount: parsed.animals?.length ?? null,
          hasLitter: backupJson.includes('Replay litter'),
        };
      }
    );

    await step(
      'restore-backup',
      async () => {
        const before = store().snapshot!;
        const restored = {
          ...before,
          animals: before.animals.map((a) =>
            a.id === dam.id ? { ...a, name: 'Briar Restored' } : a
          ),
        } as WorkspaceSnapshot;
        await store().importJsonBackup(exportWorkspaceBackupJson(restored), 'replace');
      },
      () =>
        expect(store().snapshot!.animals.find((a) => a.id === dam.id)?.name).toBe('Briar Restored'),
      () => ({
        restoredName: store().snapshot!.animals.find((a) => a.id === dam.id)?.name,
        activeName: store().activeSpeciesData?.animals.find((a) => a.id === dam.id)?.name,
        animalCount: store().snapshot!.animals.length,
      })
    );

    await step(
      'import-csv-breeding',
      async () => {
        await store().saveImportedBreedings([structuredClone(importedBreeding)]);
      },
      () =>
        expect(store().snapshot!.breedings.some((b) => b.id === importedBreeding.id)).toBe(true),
      () => {
        const imported = store().snapshot!.breedings.find((b) => b.id === importedBreeding.id)!;
        return {
          breedingIds: store()
            .snapshot!.breedings.map((b) => b.id)
            .sort(),
          imported: {
            status: imported.status,
            liveCount: imported.liveCount,
            sireName: imported.sireName,
            damName: imported.damName,
            bredDateIso: imported.bredDateIso,
          },
        };
      }
    );

    await step(
      'cross-tab-commit',
      () => {
        // Another tab writes a remote change, then announces the new database epoch on the bus.
        const persisted = structuredClone(adapter.read());
        persisted.animals = persisted.animals.map((a) =>
          a.id === sire.id ? { ...a, name: 'Atlas Remote' } : a
        );
        adapter.seed(persisted);
        publishCrossTabDbCommit({
          epoch: 9_000_001,
          writerTabId: 'replay-other-tab',
          reason: 'replay-remote',
        });
      },
      () =>
        expect(store().snapshot!.animals.find((a) => a.id === sire.id)?.name).toBe('Atlas Remote'),
      () => ({
        sireName: store().snapshot!.animals.find((a) => a.id === sire.id)?.name,
        statusMessage: store().statusMessage,
      })
    );

    const actual = {
      version: 1,
      steps: normalizeValue(steps) as StepRecord[],
      persisted: normalizeValue(adapter.read()) as WorkspaceSnapshot,
    };

    if (process.env.UPDATE_STORE_REPLAY_FIXTURES === '1') {
      fs.writeFileSync(FIXTURE_PATH, `${JSON.stringify(actual, null, 2)}\n`);
    }

    const recorded = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8')) as typeof actual;
    expect(actual).toEqual(recorded);

    // Guard the gate itself: a replay that wrote nothing, or skipped a flow, would be vacuous.
    expect(actual.steps.map((entry) => entry.name)).toEqual([
      'boot',
      'save-parent',
      'log-breeding',
      'litter-outcome',
      'export-backup',
      'restore-backup',
      'import-csv-breeding',
      'cross-tab-commit',
    ]);
    const totalWrites = actual.steps.reduce((sum, entry) => sum + entry.writes.length, 0);
    expect(totalWrites).toBeGreaterThan(10);
    expect(actual.persisted.breedings.map((b) => b.id).sort()).toEqual([
      '<uuid>',
      importedBreeding.id,
    ]);
  });
});
