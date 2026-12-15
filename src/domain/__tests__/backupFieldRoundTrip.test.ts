/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A backup must bring back every field an animal or a litter has, not only the
 * fields someone remembered to list. The reader used to rebuild each record from a hand-written list,
 * so a field it did not know about vanished on the way back with no warning. This check builds one
 * animal and one litter with every field set, sends them through the compressed vault backup, and
 * names any field that comes back missing or changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The field list is read from the type's own source (`herdRecords.ts`), not typed by hand, so a field
 * added to `Animal` or `BreedingRecord` fails this check until the reader keeps it.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildEmptyShellSnapshot,
  type Animal,
  type BreedingRecord,
  type WorkspaceSnapshot,
} from '../models';
import { deserializeVaultBackupPayload, serializeCompressedVaultBackupZip } from '../backupVault';

const MODEL_SOURCE = readFileSync(new URL('../models/herdRecords.ts', import.meta.url), 'utf8');

/** Field names of one interface, read from the interface body in the model source. */
function fieldsOf(interfaceName: string): string[] {
  const marker = `export interface ${interfaceName} `;
  const start = MODEL_SOURCE.indexOf(marker);
  if (start < 0) throw new Error(`herdRecords.ts has no interface ${interfaceName}`);
  const open = MODEL_SOURCE.indexOf('{', start);
  let depth = 0;
  let end = -1;
  for (let i = open; i < MODEL_SOURCE.length; i += 1) {
    if (MODEL_SOURCE[i] === '{') depth += 1;
    else if (MODEL_SOURCE[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const body = MODEL_SOURCE.slice(open + 1, end)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  const names: string[] = [];
  let member = '';
  depth = 0;
  const take = (): void => {
    const match = /^([A-Za-z_$][\w$]*)\s*[?:]/.exec(member.trim());
    member = '';
    if (match) names.push(match[1]);
  };
  for (const ch of body) {
    if (ch === '{' || ch === '(' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ')' || ch === ']') depth -= 1;
    if (ch === ';' && depth === 0) {
      take();
      continue;
    }
    member += ch;
  }
  take();
  return names;
}

/**
 * `_rev` is the sync counter, not record content: the store assigns it on write and the SQLite rows
 * carry none (`docs/agent/rules/BROWSER_EVIDENCE.md`). Copying it back from a file would fight the
 * counter, so it is the one field this round trip does not compare. Every other field must match,
 * including one added later.
 */
const NOT_RECORD_CONTENT = new Set(['_rev']);

/** One animal with every field the type permits set. */
function everyFieldAnimal(): Animal {
  return {
    id: 'animal-every-field',
    tattoo: 'TAT-0001',
    name: 'Every Field',
    species: 'Rabbit',
    breed: 'Angora',
    variety: 'Chestnut',
    sex: 'Female',
    status: 'Archived',
    archived: true,
    deletedAtIso: '2026-04-01T10:20:30.000Z',
    needsAttention: true,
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
    registrationNumber: 'REG-1234',
    grandChampionNumber: 'GC-5678',
    legsCount: 3,
    cageLocation: 'Row 2',
    breederName: 'Willow Farm',
    ownerName: 'Meadowbrook',
    ownershipType: 'Outside',
    culled: true,
    cullKind: 'Hard',
    cullDateIso: '2026-05-01',
    cullReason: 'Reason text',
    deceasedDateIso: '2026-05-02',
    deathCause: 'Cause text',
    soldDateIso: '2026-05-03',
    salePriceCents: 12000,
    purchaseCostCents: 8000,
    buyerName: 'Buyer Name',
    // The reader itself keeps `forSale` off for an archived animal, so the sample holds the value
    // the reader must return rather than one it must override.
    forSale: false,
    askingPriceCents: 15000,
    saleNotes: 'Sale note',
    sireId: 'p1',
    damId: 'd1',
    notes: 'Notes text',
    importShowName: 'County Fair',
    importShowAward: 'Best of Breed',
    offloadedColdKey: 'cold-2026',
    offloadedAtIso: '2026-05-04T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** One litter with every field the type permits set. */
function everyFieldBreeding(): BreedingRecord {
  return {
    id: 'breeding-every-field',
    species: 'Rabbit',
    sireId: 'animal-every-field',
    damId: 'dam-every-field',
    sireName: 'Every Field',
    damName: 'Every Dam',
    bredDateIso: '2026-01-10',
    expectedDueDateIso: '2026-02-10',
    actualBirthDateIso: '2026-02-09',
    projectedCoiPercent: 12.5,
    liveCount: 6,
    stillbornCount: 1,
    fosteredCount: 2,
    weanedCount: 5,
    weanedDateIso: '2026-04-02',
    offspringCreated: true,
    status: 'Weaned',
    serviceFeeCents: 4500,
    serviceFeeDirection: 'paid',
    ultrasoundDateIso: '2026-01-25',
    ultrasoundResult: 'Positive',
    ultrasoundFetalCount: 7,
    ultrasoundProjectedDueIso: '2026-02-11',
    palpationResult: 'Unsure',
    palpationDateIso: '2026-01-20',
    litterWeightMilestones: [
      {
        id: 'lwm-1',
        ageDays: 21,
        dateIso: '2026-03-02',
        label: '21 days',
        liveCount: 6,
        totalWeightGrams: 3000,
        avgWeightGrams: 500,
      },
    ],
    notes: 'Litter notes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };
}

/** The sample record must set every field the type permits, or the check says which one it missed. */
function uncoveredFields(fields: string[], sample: object): string[] {
  return fields.filter((field) => !NOT_RECORD_CONTENT.has(field) && !(field in sample));
}

/** Field-by-field comparison; every difference is named. */
function differences(
  sample: Record<string, unknown>,
  restored: Record<string, unknown>,
  fields: string[]
): string[] {
  const problems: string[] = [];
  for (const field of fields) {
    // Skipped by name, with its reason: the store assigns `_rev` on write and SQLite rows carry
    // none, so copying it back from a file would fight the counter. Any other field must match.
    if (NOT_RECORD_CONTENT.has(field)) continue;
    if (!(field in restored)) {
      problems.push(`${field} is missing on the way back`);
      continue;
    }
    const before = JSON.stringify(sample[field]);
    const after = JSON.stringify(restored[field]);
    if (before !== after) problems.push(`${field} changed: ${before} -> ${after}`);
  }
  return problems;
}

describe('DEF-DEL-INUSE check: backup-keeps-every-field', () => {
  it('returns every animal and litter field through the compressed vault, and names any that changed', () => {
    const sampleAnimal = everyFieldAnimal();
    const sampleBreeding = everyFieldBreeding();
    const snapshot: WorkspaceSnapshot = {
      ...buildEmptyShellSnapshot(),
      animals: [sampleAnimal],
      breedings: [sampleBreeding],
    };

    const { zipBytes } = serializeCompressedVaultBackupZip(snapshot, { kind: 'manual' });
    const restored = deserializeVaultBackupPayload(
      zipBytes,
      snapshot.settings,
      'every-field.vault.zip'
    ).snapshot;

    const animalFields = fieldsOf('Animal');
    const breedingFields = fieldsOf('BreedingRecord');

    // A field added to the type lands here first: the sample does not set it yet.
    expect(uncoveredFields(animalFields, sampleAnimal), 'Animal fields the sample does not set').toEqual(
      []
    );
    expect(
      uncoveredFields(breedingFields, sampleBreeding),
      'BreedingRecord fields the sample does not set'
    ).toEqual([]);

    const restoredAnimal = restored.animals.find((a) => a.id === sampleAnimal.id);
    expect(restoredAnimal).toBeTruthy();
    expect(
      differences(
        sampleAnimal as unknown as Record<string, unknown>,
        restoredAnimal as unknown as Record<string, unknown>,
        animalFields
      ),
      'Animal fields lost or changed by the backup'
    ).toEqual([]);

    const restoredBreeding = restored.breedings.find((b) => b.id === sampleBreeding.id);
    expect(restoredBreeding).toBeTruthy();
    expect(
      differences(
        sampleBreeding as unknown as Record<string, unknown>,
        restoredBreeding as unknown as Record<string, unknown>,
        breedingFields
      ),
      'BreedingRecord fields lost or changed by the backup'
    ).toEqual([]);
  });
});
