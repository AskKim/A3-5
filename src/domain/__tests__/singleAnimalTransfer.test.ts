/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the single-animal transfer file round trip: one animal leaves a herd
 * with its own record, photos, tasks and care rows, and arrives whole in a fresh herd through the
 * app's own merge import path. Another animal's rows stay behind, and the fresh herd is not changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused round-trip check for the single-animal transfer file and the `single-animal-transfer-file`
 * exporter. The import leg runs the real `parseWorkspaceBackupJsonWithStamp` reader and the real
 * `installImportedSnapshot` merge path, the same actions the Merge (.JSON) door calls.
 */
import { describe, expect, it } from 'vitest';
import type { Animal, AnimalPhoto, CareLog, WorkspaceSnapshot, WorkspaceTask } from '../models';
import { runExternalExporter } from '../exporters/registry';
import { parseBackupArchiveInput } from '../backupArchive';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import { installImportedSnapshot, type BackupImportPorts } from '../../hooks/workspaceStore/backupImportController';
import { repairWorkspaceDataHealth } from '../dataHealthCheck';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

const TS = '2026-06-01T12:00:00.000Z';
const FULL_IMAGE = 'data:image/png;base64,AA==';
const THUMB_IMAGE = 'data:image/png;base64,BB==';

function subjectAnimal(): Animal {
  return makeAnimal('subject-1', {
    tattoo: 'NZR-501',
    name: 'Clover',
    breed: 'New Zealand',
    variety: 'Red',
    sex: 'Female',
    status: 'Active',
    archived: false,
    deletedAtIso: '2026-04-01T10:20:30.000Z',
    needsAttention: false,
    ignoredConflicts: ['parent_sex_mismatch'],
    needsFixLater: true,
    birthDateIso: '2024-02-29',
    weanedDateIso: '2024-06-01',
    weightGrams: 3210,
    genotype: [{ locus: 'C', allele1: 'C', allele2: 'c' }],
    genotypeRaw: 'C/c',
    rufusLevel: 'High',
    suspectedCarrierOf: ['dilute'],
    confirmedCarrierOf: ['harlequin'],
    clearedCarrierOf: [
      {
        trait: 'wool',
        proofType: 'dna_tested',
        testBreedingCount: 2,
        note: 'Tested clear',
        recordedAt: '2026-05-06',
      },
    ],
    registrationNumber: 'ARBA-NZR-501',
    grandChampionNumber: 'GC-5678',
    legsCount: 3,
    cageLocation: 'Row 2',
    breederName: 'Willow Farm',
    ownerName: 'Meadowbrook',
    ownershipType: 'Outside',
    culled: false,
    salePriceCents: 12000,
    purchaseCostCents: 8000,
    buyerName: 'Buyer Name',
    forSale: true,
    askingPriceCents: 15000,
    saleNotes: 'Sale note',
    sireId: 'sire-1',
    damId: 'dam-1',
    notes: 'Clover notes with a full record.',
    importShowName: 'County Fair',
    importShowAward: 'Best of Breed',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  });
}

function otherAnimal(): Animal {
  return makeAnimal('other-1', {
    tattoo: 'NZR-999',
    name: 'Bramble',
    registrationNumber: 'ARBA-OTHER-999',
    notes: 'Other animal notes',
    updatedAt: '2026-01-02T00:00:00.000Z',
  });
}

function photo(id: string, animalId: string, full: boolean): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: id.endsWith('primary'),
    sortOrder: 0,
    caption: `Photo ${id}`,
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 10,
    height: 10,
    originalBytes: 100,
    storedBytes: 50,
    thumbnailDataUrl: THUMB_IMAGE,
    dataUrl: full ? FULL_IMAGE : '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function task(id: string, linkedAnimalId: string): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title: `Task for ${linkedAnimalId}`,
    category: 'Care',
    priority: 'Normal',
    startDateIso: '2026-06-01',
    dueDateIso: '2026-06-02',
    linkedAnimalId,
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
  };
}

function careLog(id: string, animalId: string): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso: '2026-06-01',
    type: 'Weight Check',
    title: 'Weigh-in',
    weightGrams: 3210,
    showLegEarned: false,
    medicationName: '',
    dosage: '',
    administrationRoute: '',
    withdrawalDays: 0,
    withdrawalClearDateIso: '',
    bodyConditionScore: 0,
    famachaScore: 0,
    fecalEggCount: 0,
    ultrasoundResult: '',
    ultrasoundFetalCount: 0,
    notes: 'Good weight',
    createdAt: TS,
    updatedAt: TS,
  };
}

function sourceSnapshot(): WorkspaceSnapshot {
  const base = makeEmptySnapshot();
  return {
    ...base,
    speciesProfiles: base.speciesProfiles.map((sp) =>
      sp.name === 'Rabbit'
        ? { ...sp, memoText: 'Source species memo', memoUpdatedAt: '2026-05-01' }
        : sp
    ),
    animals: [subjectAnimal(), otherAnimal()],
    animalPhotos: [
      photo('subject-primary', 'subject-1', true),
      photo('subject-thumb-only', 'subject-1', false),
      photo('other-primary', 'other-1', true),
    ],
    tasks: [task('task-subject', 'subject-1'), task('task-other', 'other-1')],
    careLogs: [careLog('care-subject', 'subject-1'), careLog('care-other', 'other-1')],
    breedings: [
      {
        id: 'breeding-1',
        species: 'Rabbit',
        sireId: 'sire-1',
        damId: 'subject-1',
        sireName: 'Sire',
        damName: 'Clover',
        bredDateIso: '2026-03-01',
        expectedDueDateIso: '2026-04-01',
        actualBirthDateIso: '',
        projectedCoiPercent: 0,
        liveCount: 0,
        stillbornCount: 0,
        fosteredCount: 0,
        weanedCount: 0,
        offspringCreated: false,
        status: 'Bred',
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ],
  };
}

function freshSnapshot(): WorkspaceSnapshot {
  const base = makeEmptySnapshot();
  return {
    ...base,
    settings: {
      ...base.settings,
      workspaceName: 'Fresh Barn',
      breederName: 'Fresh Breeder',
      updatedAt: '2026-06-02T00:00:00.000Z',
    },
    speciesProfiles: base.speciesProfiles.map((sp) =>
      sp.name === 'Rabbit'
        ? { ...sp, memoText: 'Keep my memo', memoUpdatedAt: '2026-06-02', updatedAt: '2026-06-02' }
        : sp
    ),
    animals: [makeAnimal('resident-1', { tattoo: 'RES-1', name: 'Resident' })],
  };
}

describe('single-animal transfer file round trip', () => {
  it('exports one animal only and arrives whole in a fresh workspace through the merge import', async () => {
    const source = sourceSnapshot();
    const subject = source.animals[0];

    const artifact = runExternalExporter('single-animal-transfer-file', {
      snapshot: source,
      speciesName: 'Rabbit',
      animalId: subject.id,
    });
    expect(artifact.filename.endsWith('.json')).toBe(true);

    // The file itself carries the subject and its own rows only.
    const raw = JSON.parse(artifact.content) as Record<string, unknown[]>;
    expect(raw.animals).toHaveLength(1);
    expect((raw.animals[0] as Animal).id).toBe(subject.id);
    expect((raw.animals[0] as Animal).registrationNumber).toBe('ARBA-NZR-501');
    expect(raw.animalPhotos).toHaveLength(2);
    expect((raw.animalPhotos as AnimalPhoto[]).every((p) => p.animalId === subject.id)).toBe(true);
    expect((raw.tasks as WorkspaceTask[]).map((t) => t.id)).toEqual(['task-subject']);
    expect((raw.careLogs as CareLog[]).map((l) => l.id)).toEqual(['care-subject']);
    expect(raw.breedings).toHaveLength(0);

    // Import the file the way the Merge (.JSON) door does: parse, then merge-install.
    const fresh = freshSnapshot();
    const parsed = parseWorkspaceBackupJsonWithStamp(artifact.content, fresh.settings);
    const replaced: WorkspaceSnapshot[] = [];
    const ports: BackupImportPorts = {
      snapshotRef: { current: fresh },
      saveSafetyRollingBackup: async () => undefined,
      clearPhotoCache: () => undefined,
      replaceSnapshot: async (snapshot) => {
        replaced.push(snapshot);
      },
      clearLocalSyncAndBackupReminderState: async () => undefined,
      clearWipedRecoveryContext: () => undefined,
      reloadFromAdapter: async () => undefined,
      setImportConflictAlert: () => undefined,
      logDiagnosticEvent: () => undefined,
    };
    const result = await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: parsed.snapshot,
      safetyNote: 'Pre-test note',
    });
    expect(result).not.toBeNull();
    const arrived = replaced[0];

    // The resident animal and the fresh workspace's settings and memo are untouched.
    expect(arrived.animals.map((a) => a.id).sort()).toEqual(['resident-1', 'subject-1']);
    expect(arrived.animals.find((a) => a.id === 'resident-1')).toEqual(fresh.animals[0]);
    expect(arrived.settings.workspaceName).toBe('Fresh Barn');
    expect(arrived.settings.breederName).toBe('Fresh Breeder');
    expect(arrived.speciesProfiles.find((sp) => sp.name === 'Rabbit')?.memoText).toBe(
      'Keep my memo'
    );

    // The animal arrives whole, field by field, including the ARBA recovery key; its own notes
    // stay and the species memo lands beside them as a labelled note, not in the Memo Pad.
    const restored = arrived.animals.find((a) => a.id === subject.id)!;
    expect(restored.registrationNumber).toBe('ARBA-NZR-501');
    expect(restored.grandChampionNumber).toBe('GC-5678');
    for (const [field, value] of Object.entries(subject)) {
      if (field === 'notes') continue;
      expect(JSON.stringify(restored[field as keyof Animal]), `field ${field}`).toBe(
        JSON.stringify(value)
      );
    }
    expect(restored.notes).toBe(
      'This animal\'s notes:\nClover notes with a full record.\nSpecies memo from the transfer file:\nSource species memo'
    );

    // Its photos, tasks and care rows arrived; the other animal's stayed behind.
    expect(arrived.animalPhotos.map((p) => p.id).sort()).toEqual([
      'subject-primary',
      'subject-thumb-only',
    ]);
    expect(
      arrived.animalPhotos.find((p) => p.id === 'subject-thumb-only')?.dataUrl
    ).toBe(THUMB_IMAGE);
    expect(arrived.tasks.map((t) => t.id)).toEqual(['task-subject']);
    expect(arrived.careLogs.map((l) => l.id)).toEqual(['care-subject']);
    expect(arrived.breedings).toHaveLength(0);
  });

  it('carries the real export stamps and the Rabbit species memo, not 1970 sentinels', () => {
    const source = sourceSnapshot();
    const subject = source.animals[0];
    const artifact = runExternalExporter('single-animal-transfer-file', {
      snapshot: source,
      speciesName: 'Rabbit',
      animalId: subject.id,
    });
    const raw = JSON.parse(artifact.content) as {
      exportedAtIsoUtc: string;
      settings: { updatedAt: string };
      speciesProfiles: Array<{ name: string; memoText: string; memoUpdatedAt: string; updatedAt: string }>;
    };
    const sourceRabbit = source.speciesProfiles.find((sp) => sp.name === 'Rabbit')!;

    expect(artifact.content).not.toContain('1970-01-01T00:00:00.000Z');
    expect(raw.exportedAtIsoUtc).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(raw.settings.updatedAt).toBe(source.settings.updatedAt);

    const rabbit = raw.speciesProfiles.find((sp) => sp.name === 'Rabbit');
    expect(rabbit?.memoText).toBe('Source species memo');
    expect(rabbit?.memoUpdatedAt).toBe(sourceRabbit.memoUpdatedAt);
    expect(rabbit?.updatedAt).toBe(sourceRabbit.updatedAt);
  });

  it('marks the file as an Animal Transfer File so the receiving door names the shape', () => {
    const source = sourceSnapshot();
    const subject = source.animals[0];
    const artifact = runExternalExporter('single-animal-transfer-file', {
      snapshot: source,
      speciesName: 'Rabbit',
      animalId: subject.id,
    });
    const raw = JSON.parse(artifact.content) as { transferShape?: string };
    expect(raw.transferShape).toBe('single-animal');

    const fresh = freshSnapshot();
    expect(parseWorkspaceBackupJsonWithStamp(artifact.content, fresh.settings).transferShape).toBe(
      'single-animal'
    );
    const archive = parseBackupArchiveInput(
      new TextEncoder().encode(artifact.content),
      artifact.filename,
      fresh.settings
    );
    const inspection = inspectParsedArchiveBeforeRestorePure(archive, fresh, {
      fileName: artifact.filename,
    });
    expect(inspection.transferShape).toBe('single-animal');

    const full = parseWorkspaceBackupJsonWithStamp(
      exportWorkspaceBackupJson(fresh),
      fresh.settings
    );
    expect(full.transferShape).toBeNull();
  });

  async function importTransfer(fresh: WorkspaceSnapshot, source = sourceSnapshot()) {
    const artifact = runExternalExporter('single-animal-transfer-file', {
      snapshot: source,
      speciesName: 'Rabbit',
      animalId: source.animals[0].id,
    });
    const parsed = parseWorkspaceBackupJsonWithStamp(artifact.content, fresh.settings);
    const replaced: WorkspaceSnapshot[] = [];
    const ports: BackupImportPorts = {
      snapshotRef: { current: fresh },
      saveSafetyRollingBackup: async () => undefined,
      clearPhotoCache: () => undefined,
      replaceSnapshot: async (snapshot) => {
        replaced.push(snapshot);
      },
      clearLocalSyncAndBackupReminderState: async () => undefined,
      clearWipedRecoveryContext: () => undefined,
      reloadFromAdapter: async () => undefined,
      setImportConflictAlert: () => undefined,
      logDiagnosticEvent: () => undefined,
    };
    const result = await installImportedSnapshot(ports, {
      mode: 'merge',
      incoming: parsed.snapshot,
      safetyNote: 'Pre-test note',
    });
    expect(result).not.toBeNull();
    return replaced[0];
  }

  it('does not write the seller species memo into the buyer Memo Pad; keeps it as a labelled note', async () => {
    const buyer = freshSnapshot();
    const emptyPad: WorkspaceSnapshot = {
      ...buyer,
      speciesProfiles: buyer.speciesProfiles.map((sp) =>
        sp.name === 'Rabbit' ? { ...sp, memoText: '', memoUpdatedAt: '' } : sp
      ),
    };

    const arrived = await importTransfer(emptyPad);

    // The buyer's empty species Memo Pad stays empty: the seller text never lands there.
    const rabbit = arrived.speciesProfiles.find((sp) => sp.name === 'Rabbit');
    expect(rabbit?.memoText).toBe('');
    expect(rabbit?.memoUpdatedAt).toBe('');
    // The seller text is kept on the imported animal as a labelled note that names its source,
    // beside the animal's own note, which is labelled too.
    const restored = arrived.animals.find((a) => a.id === 'subject-1')!;
    expect(restored.notes).toBe(
      'This animal\'s notes:\nClover notes with a full record.\nSpecies memo from the transfer file:\nSource species memo'
    );
    expect(restored.notes).not.toContain('Rabbit Note:');
  });

  it('adds only the labelled memo note when the imported animal holds no notes of its own', async () => {
    const source = sourceSnapshot();
    source.animals = source.animals.map((a) =>
      a.id === 'subject-1' ? { ...a, notes: '' } : a
    );
    const buyer = freshSnapshot();
    const emptyPad: WorkspaceSnapshot = {
      ...buyer,
      speciesProfiles: buyer.speciesProfiles.map((sp) =>
        sp.name === 'Rabbit' ? { ...sp, memoText: '', memoUpdatedAt: '' } : sp
      ),
    };

    const arrived = await importTransfer(emptyPad, source);

    const restored = arrived.animals.find((a) => a.id === 'subject-1')!;
    expect(restored.notes).toBe('Species memo from the transfer file:\nSource species memo');
  });

  it('keeps the labelled memo note when the repair pass later unlinks a missing parent', async () => {
    const buyer = freshSnapshot();
    const emptyPad: WorkspaceSnapshot = {
      ...buyer,
      speciesProfiles: buyer.speciesProfiles.map((sp) =>
        sp.name === 'Rabbit' ? { ...sp, memoText: '', memoUpdatedAt: '' } : sp
      ),
    };

    const arrived = await importTransfer(emptyPad);
    const repaired = repairWorkspaceDataHealth(arrived).nextSnapshot;
    const restored = repaired.animals.find((a) => a.id === 'subject-1')!;

    expect(restored.notes).toContain('Species memo from the transfer file:\nSource species memo');
    expect(restored.notes).toContain('[Health Repair: unlinked missing sire ID sire-1]');
    expect(restored.notes).toContain('[Health Repair: unlinked missing dam ID dam-1]');
    expect(repaired.speciesProfiles.find((sp) => sp.name === 'Rabbit')?.memoText).toBe('');
  });
});
