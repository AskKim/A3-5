/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the kindling spreadsheet this app writes back in, so a breeder can
 * keep their litter history in Excel and bring it home again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One reader, no second format: it accepts the headers `kindling-records-csv` writes. A row whose
 * dam or sire is not in the herd is REFUSED with the line number and the missing name, because a
 * silent skip loses a litter and nobody finds out.
 */

import type { Animal, BreedingRecord } from '../models';
import { normalizePalpationResult, normalizeUltrasoundResult } from '../models';
import {
  buildQuickParentAnimal,
  collectSampleManagedAnimalIds,
  kindlingBeforeParentBirthMessage,
} from '../models/helpers';
import { MAX_CSV_ROWS, readCsvFileRows } from '../inputSanitization';
import { normalizeFlexibleDateIso } from '@engine/codecs/archiveAndCsvUtils';

interface KindlingImportRow {
  line: number;
  species: string;
  sireId: string;
  damId: string;
  sireName: string;
  damName: string;
  /** Set when the row names a sire the herd does not hold: a placeholder parent is made for it. */
  missingSireRef?: string;
  /** Set when the row names a dam the herd does not hold: a placeholder parent is made for it. */
  missingDamRef?: string;
  bredDateIso: string;
  expectedDueDateIso: string;
  actualBirthDateIso: string;
  status: BreedingRecord['status'];
  liveCount: number;
  stillbornCount: number;
  fosteredCount: number;
  weanedCount: number;
  notes: string;
  projectedCoiPercent: number;
  ultrasoundProjectedDueIso: string;
  weanedDateIso: string;
  ultrasoundResult: BreedingRecord['ultrasoundResult'];
  ultrasoundFetalCount?: number;
  palpationResult: BreedingRecord['palpationResult'];
  palpationDateIso: string;
}

/** A row the import refused, in words a breeder can act on. */
export interface KindlingImportSkip {
  line: number;
  reason: string;
}

/** The statuses the app has; a file that says Kindled or Palpated maps onto the nearest one. */
const STATUSES: BreedingRecord['status'][] = ['Planned', 'Bred', 'Palpated Positive', 'Born', 'Weaned', 'Missed'];

/** Splits RFC-4180 text into cells: quotes group commas and doubled quotes are one quote. */
function splitCells(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === ',') {
      cells.push(cell);
      cell = '';
    } else cell += ch;
  }
  cells.push(cell);
  return cells;
}

export const KINDLING_CSV_TOO_LARGE = 'Kindling CSV is too large; split it and try again.';

const KINDLING_CSV_ROW_LIMITS = {
  tooLargeMessage: KINDLING_CSV_TOO_LARGE,
  tooManyRowsMessage: `Kindling CSV has more than ${MAX_CSV_ROWS.toLocaleString('en-US')} rows; split it and try again.`,
};

const kindlingNorm = (value: string) => value.trim().toLowerCase();
/** A litter count is a small whole number; anything else refuses the row. */
const kindlingCount = (value: string): number | null => {
  if (!value) return 0;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : null;
};

/**
 * Parses the kindling CSV. `animalIndex` is the whole herd; dam and sire are matched by name
 * first, then by ear ID / tattoo, and a row with either missing parent is refused, never dropped.
 */
function parseKindlingCsv(
  raw: string,
  animals: Animal[]
): { rows: KindlingImportRow[]; skipped: KindlingImportSkip[] } {
  const rows = readCsvFileRows(raw, KINDLING_CSV_ROW_LIMITS);
  if (rows.length === 0) return { rows: [], skipped: [] };
  const header = splitCells(rows[0]).map(kindlingNorm);
  const kindlingHeaderIndex = (...names: string[]) => {
    for (const name of names) {
      const i = header.indexOf(name);
      if (i >= 0) return i;
    }
    return -1;
  };
  const cols = {
    species: kindlingHeaderIndex('species'),
    sire: kindlingHeaderIndex('sire'),
    dam: kindlingHeaderIndex('dam'),
    bred: kindlingHeaderIndex('bred_date', 'bred'),
    due: kindlingHeaderIndex('due_date', 'due'),
    kindled: kindlingHeaderIndex('kindling_date', 'kindled_date', 'kindled'),
    status: kindlingHeaderIndex('status'),
    live: kindlingHeaderIndex('live_born', 'live'),
    stillborn: kindlingHeaderIndex('stillborn'),
    fostered: kindlingHeaderIndex('fostered'),
    weaned: kindlingHeaderIndex('weaned'),
    notes: kindlingHeaderIndex('notes'),
    coi: kindlingHeaderIndex('coi_percent', 'projected_coi_percent', 'coi'),
    usProjectedDue: kindlingHeaderIndex(
      'us_projected_due_date',
      'ultrasound_projected_due_date',
      'projected_due_date_us'
    ),
    weanedDate: kindlingHeaderIndex('weaned_date', 'weaneddate'),
    ultrasoundResult: kindlingHeaderIndex('ultrasound_result', 'scan_result'),
    ultrasoundFetalCount: kindlingHeaderIndex('ultrasound_fetal_count', 'fetal_count'),
    palpationResult: kindlingHeaderIndex('palpation_result'),
    palpationDate: kindlingHeaderIndex('palpation_date', 'palpation_date_iso'),
  };
  const findAnimal = (
    ref: string,
    sex: 'Male' | 'Female'
  ): { animal?: Animal; ambiguous?: boolean; wrongSex?: Animal } => {
    const key = kindlingNorm(ref);
    if (!key) return {};
    const byName = animals.filter((a) => kindlingNorm(a.name) === key);
    const byTag = animals.filter((a) => kindlingNorm(a.tattoo) === key);
    const pool = byName.length > 0 ? byName : byTag;
    if (pool.length === 0) return {};
    const sexOk = pool.filter((a) => !a.sex || a.sex === 'Unknown' || a.sex === sex);
    if (sexOk.length === 0) return { wrongSex: pool[0] };
    if (sexOk.length > 1) return { ambiguous: true };
    return { animal: sexOk[0] };
  };

  const parsed: KindlingImportRow[] = [];
  const skipped: KindlingImportSkip[] = [];
  for (let i = 1; i < rows.length; i++) {
    const cells = splitCells(rows[i]);
    const value = (index: number) => (index >= 0 ? (cells[index] || '').trim() : '');
    const line = i + 1;
    const sireRef = value(cols.sire);
    const damRef = value(cols.dam);
    const sireHit = findAnimal(sireRef, 'Male');
    const damHit = findAnimal(damRef, 'Female');
    const refuse = (reason: string) => skipped.push({ line, reason });
    if (damHit.ambiguous) { refuse(`dam "${damRef}" matches more than one animal in the herd; use the ear tag`); continue; }
    if (sireHit.ambiguous) { refuse(`sire "${sireRef}" matches more than one animal in the herd; use the ear tag`); continue; }
    if (damHit.wrongSex) { refuse(`dam "${damRef}" is recorded as ${damHit.wrongSex.sex}, not Female`); continue; }
    if (sireHit.wrongSex) { refuse(`sire "${sireRef}" is recorded as ${sireHit.wrongSex.sex}, not Male`); continue; }
    const dam = damHit.animal;
    const sire = sireHit.animal;
    if (!dam && !damRef) { refuse('dam is blank, so there is no parent to link or name'); continue; }
    if (!sire && !sireRef) { refuse('sire is blank, so there is no parent to link or name'); continue; }
    if (dam && sire && sire.id === dam.id) { refuse('sire and dam are the same animal'); continue; }
    if (dam && sire && kindlingNorm(sire.species) !== kindlingNorm(dam.species)) {
      refuse(`sire is a ${sire.species} and dam is a ${dam.species}`); continue;
    }
    const rowSpecies = value(cols.species);
    const knownSpecies = (dam?.species || sire?.species || '').trim();
    if (rowSpecies && knownSpecies && kindlingNorm(rowSpecies) !== kindlingNorm(knownSpecies)) {
      refuse(`row says species "${rowSpecies}" but the parents are ${knownSpecies}`); continue;
    }
    const dates = {
      bred: value(cols.bred),
      due: value(cols.due),
      kindled: value(cols.kindled),
      usProjected: value(cols.usProjectedDue),
      weanedDate: value(cols.weanedDate),
      palpationDate: value(cols.palpationDate),
    };
    const iso = {
      bred: normalizeFlexibleDateIso(dates.bred),
      due: normalizeFlexibleDateIso(dates.due),
      kindled: normalizeFlexibleDateIso(dates.kindled),
      usProjected: normalizeFlexibleDateIso(dates.usProjected),
      weanedDate: normalizeFlexibleDateIso(dates.weanedDate),
      palpationDate: normalizeFlexibleDateIso(dates.palpationDate),
    };
    const dateLabels: Record<keyof typeof dates, string> = {
      bred: 'bred',
      due: 'due',
      kindled: 'kindled',
      usProjected: 'ultrasound projected due',
      weanedDate: 'weaned',
      palpationDate: 'palpation',
    };
    const badDate = (Object.keys(dates) as Array<keyof typeof dates>).find(
      (k) => dates[k] && !iso[k]
    );
    if (badDate) { refuse(`${dateLabels[badDate]} date "${dates[badDate]}" could not be read`); continue; }
    if (iso.bred && iso.due && iso.due < iso.bred) { refuse('due date is before the bred date'); continue; }
    if (iso.bred && iso.kindled && iso.kindled < iso.bred) { refuse('kindled date is before the bred date'); continue; }
    if (iso.bred && iso.usProjected && iso.usProjected < iso.bred) {
      refuse('ultrasound projected due date is before the bred date');
      continue;
    }
    const coiText = value(cols.coi).replace(/%$/, '').trim();
    const projectedCoiPercent = coiText ? Number(coiText) : 0;
    if (coiText && (!Number.isFinite(projectedCoiPercent) || projectedCoiPercent < 0 || projectedCoiPercent > 100)) {
      refuse(`COI percent "${value(cols.coi)}" is not a number from 0 to 100`);
      continue;
    }
    const fetalText = value(cols.ultrasoundFetalCount);
    let ultrasoundFetalCount: number | undefined;
    if (fetalText) {
      const parsedFetal = kindlingCount(fetalText);
      if (parsedFetal === null) {
        refuse(`ultrasound fetal count "${fetalText}" is not a small whole number`);
        continue;
      }
      ultrasoundFetalCount = parsedFetal;
    }
    const rawUltrasoundResult = value(cols.ultrasoundResult);
    const ultrasoundResult = normalizeUltrasoundResult(rawUltrasoundResult);
    if (rawUltrasoundResult && !ultrasoundResult) {
      refuse(`ultrasound result "${rawUltrasoundResult}" is not Positive, Negative or Inconclusive`);
      continue;
    }
    const rawPalpationResult = value(cols.palpationResult);
    const palpationResult = normalizePalpationResult(rawPalpationResult);
    if (rawPalpationResult && !palpationResult) {
      refuse(`palpation result "${rawPalpationResult}" is not Probably pregnant, Probably not or Unsure`);
      continue;
    }
    const counts = {
      live: kindlingCount(value(cols.live)),
      stillborn: kindlingCount(value(cols.stillborn)),
      fostered: kindlingCount(value(cols.fostered)),
      weaned: kindlingCount(value(cols.weaned)),
    };
    const badCount = (Object.keys(counts) as Array<keyof typeof counts>).find(
      (k) => counts[k] === null
    );
    if (badCount) {
      refuse(`${badCount} count "${value(cols[badCount])}" is not a small whole number`);
      continue;
    }
    const rawStatus = value(cols.status);
    const statusAlias: Record<string, BreedingRecord['status']> = {
      kindled: 'Born', palpated: 'Palpated Positive',
    };
    const status =
      STATUSES.find((known) => kindlingNorm(known) === kindlingNorm(rawStatus)) ||
      statusAlias[kindlingNorm(rawStatus)] ||
      (rawStatus ? undefined : iso.kindled ? 'Born' : 'Bred');
    if (!status) { refuse(`status "${rawStatus}" is not a known breeding status`); continue; }
    parsed.push({
      line,
      species: value(cols.species) || knownSpecies,
      sireId: sire?.id || '',
      damId: dam?.id || '',
      sireName: sire?.name || sireRef,
      damName: dam?.name || damRef,
      ...(sire ? {} : { missingSireRef: sireRef }),
      ...(dam ? {} : { missingDamRef: damRef }),
      bredDateIso: iso.bred,
      expectedDueDateIso: iso.due,
      actualBirthDateIso: iso.kindled,
      status,
      liveCount: counts.live as number,
      stillbornCount: counts.stillborn as number,
      fosteredCount: counts.fostered as number,
      weanedCount: counts.weaned as number,
      notes: value(cols.notes),
      projectedCoiPercent,
      ultrasoundProjectedDueIso: iso.usProjected,
      weanedDateIso: iso.weanedDate,
      ultrasoundResult,
      ...(ultrasoundFetalCount !== undefined ? { ultrasoundFetalCount } : {}),
      palpationResult,
      palpationDateIso: iso.palpationDate,
    });
  }
  return { rows: parsed, skipped };
}

/** True when this exact pairing, on this exact bred date, is already on record. */
function isSameLitter(
  row: Pick<KindlingImportRow, 'damId' | 'sireId' | 'bredDateIso'>,
  existing: Pick<BreedingRecord, 'damId' | 'sireId' | 'bredDateIso'>
): boolean {
  return (
    existing.damId === row.damId &&
    existing.sireId === row.sireId &&
    (existing.bredDateIso || '') === (row.bredDateIso || '')
  );
}

/** What one file would add: the records to save, the rows already here, and the refusals. */
export function planKindlingImport(
  raw: string,
  animals: Animal[],
  breedings: Pick<BreedingRecord, 'damId' | 'sireId' | 'bredDateIso'>[],
  stamp: { nowIso: string; newId: () => string }
): {
  records: BreedingRecord[];
  existing: number;
  skipped: KindlingImportSkip[];
  /** Imported records with a sample parent: their offspring will be sample data too. */
  sampleParentRecords: number;
  /** Ids of those records, so the keeper can skip just the sample-parent rows before saving. */
  sampleParentRecordIds: string[];
  /** One placeholder parent per missing sire or dam, marked needsAttention, for the keeper to fix. */
  placeholderParents: Animal[];
  /** How many placeholder parents this file needs. */
  placeholderParentCount: number;
  /** Ids of the records that need a placeholder parent, so the keeper can skip just those rows. */
  placeholderParentRecordIds: string[];
} {
  const { rows, skipped } = parseKindlingCsv(raw, animals);
  const known = [...breedings];
  const records: BreedingRecord[] = [];
  const placeholderParents: Animal[] = [];
  const placeholderParentRecordIds: string[] = [];
  const placeholdersByRef = new Map<string, Animal>();
  const placeholderFor = (ref: string, sex: 'Male' | 'Female', species: string): Animal => {
    const key = `${sex}:${kindlingNorm(ref)}`;
    const found = placeholdersByRef.get(key);
    if (found) {
      if (!found.species && species) found.species = species;
      return found;
    }
    const animal = buildQuickParentAnimal(ref, sex, species, stamp.nowIso);
    placeholdersByRef.set(key, animal);
    placeholderParents.push(animal);
    return animal;
  };
  let existing = 0;
  for (const row of rows) {
    const needsPlaceholder = Boolean(row.missingDamRef || row.missingSireRef);
    if (row.missingDamRef) {
      const placeholderDam = placeholderFor(row.missingDamRef, 'Female', row.species);
      row.damId = placeholderDam.id;
      row.damName = placeholderDam.name;
    }
    if (row.missingSireRef) {
      const placeholderSire = placeholderFor(row.missingSireRef, 'Male', row.species);
      row.sireId = placeholderSire.id;
      row.sireName = placeholderSire.name;
    }
    const parentBirthRefusal = kindlingBeforeParentBirthMessage(
      row.actualBirthDateIso,
      [...animals, ...placeholderParents],
      row
    );
    if (parentBirthRefusal) {
      skipped.push({ line: row.line, reason: parentBirthRefusal });
      continue;
    }
    if (known.some((b) => isSameLitter(row, b))) {
      existing++;
      continue;
    }
    const record: BreedingRecord = {
      id: stamp.newId(),
      species: row.species,
      sireId: row.sireId,
      damId: row.damId,
      sireName: row.sireName,
      damName: row.damName,
      bredDateIso: row.bredDateIso,
      expectedDueDateIso: row.expectedDueDateIso,
      actualBirthDateIso: row.actualBirthDateIso,
      status: row.status,
      notes: row.notes,
      liveCount: row.liveCount,
      stillbornCount: row.stillbornCount,
      fosteredCount: row.fosteredCount,
      weanedCount: row.weanedCount,
      offspringCreated: false,
      projectedCoiPercent: row.projectedCoiPercent,
      ...(row.ultrasoundProjectedDueIso ? { ultrasoundProjectedDueIso: row.ultrasoundProjectedDueIso } : {}),
      ...(row.weanedDateIso ? { weanedDateIso: row.weanedDateIso } : {}),
      ...(row.ultrasoundResult ? { ultrasoundResult: row.ultrasoundResult } : {}),
      ...(row.ultrasoundFetalCount !== undefined ? { ultrasoundFetalCount: row.ultrasoundFetalCount } : {}),
      ...(row.palpationResult ? { palpationResult: row.palpationResult } : {}),
      ...(row.palpationDateIso ? { palpationDateIso: row.palpationDateIso } : {}),
      _rev: 1,
      createdAt: stamp.nowIso,
      updatedAt: stamp.nowIso,
    };
    known.push(record);
    records.push(record);
    if (needsPlaceholder) placeholderParentRecordIds.push(record.id);
  }
  const sampleManagedIds = collectSampleManagedAnimalIds(animals);
  const sampleParentRecordIds = records
    .filter((r) => sampleManagedIds.has(r.sireId) || sampleManagedIds.has(r.damId))
    .map((r) => r.id);
  return {
    records,
    existing,
    skipped,
    sampleParentRecords: sampleParentRecordIds.length,
    sampleParentRecordIds,
    placeholderParents,
    placeholderParentCount: placeholderParents.length,
    placeholderParentRecordIds,
  };
}
