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
import { kindlingBeforeParentBirthMessage } from '../models/helpers';
import { MAX_CSV_ROWS, MAX_CSV_TEXT_BYTES } from '../inputSanitization';

interface KindlingImportRow {
  line: number;
  species: string;
  sireId: string;
  damId: string;
  sireName: string;
  damName: string;
  bredDateIso: string;
  expectedDueDateIso: string;
  actualBirthDateIso: string;
  status: BreedingRecord['status'];
  liveCount: number;
  stillbornCount: number;
  fosteredCount: number;
  weanedCount: number;
  notes: string;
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
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      cells.push(cell);
      cell = '';
    } else cell += ch;
  }
  cells.push(cell);
  return cells;
}

/** Reads a whole file: a quoted cell may hold a line break, so rows are joined, not split blindly. */
function readRows(raw: string): string[] {
  if (new TextEncoder().encode(raw).byteLength > MAX_CSV_TEXT_BYTES) {
    throw new Error('This kindling CSV is too large to import. Split it into smaller files and try again.');
  }
  const rows: string[] = [];
  let row = '';
  let quoted = false;
  for (const ch of raw.replace(/^\uFEFF/, '')) {
    if (ch === '"') quoted = !quoted;
    if (ch === '\n' && !quoted) {
      if (row.trim()) {
        rows.push(row.replace(/\r$/, ''));
        if (rows.length > MAX_CSV_ROWS + 1) {
          throw new Error(`This kindling CSV has more than ${MAX_CSV_ROWS.toLocaleString('en-US')} rows. Split it into smaller files and try again.`);
        }
      }
      row = '';
    } else row += ch;
  }
  if (row.trim()) {
    rows.push(row.replace(/\r$/, ''));
    if (rows.length > MAX_CSV_ROWS + 1) {
      throw new Error(`This kindling CSV has more than ${MAX_CSV_ROWS.toLocaleString('en-US')} rows. Split it into smaller files and try again.`);
    }
  }
  return rows;
}

const norm = (value: string) => value.trim().toLowerCase();
const count = (value: string | undefined) => Math.max(0, Math.round(Number(value) || 0));

/**
 * Parses the kindling CSV. `animalIndex` is the whole herd; dam and sire are matched by name
 * first, then by ear ID / tattoo, and a row with either missing parent is refused, never dropped.
 */
function parseKindlingCsv(
  raw: string,
  animals: Animal[]
): { rows: KindlingImportRow[]; skipped: KindlingImportSkip[] } {
  const rows = readRows(raw);
  if (rows.length === 0) return { rows: [], skipped: [] };
  const header = splitCells(rows[0]).map(norm);
  const at = (...names: string[]) => {
    for (const name of names) {
      const i = header.indexOf(name);
      if (i >= 0) return i;
    }
    return -1;
  };
  const cols = {
    species: at('species'),
    sire: at('sire'),
    dam: at('dam'),
    bred: at('bred_date', 'bred'),
    due: at('due_date', 'due'),
    kindled: at('kindled_date', 'kindled'),
    status: at('status'),
    live: at('live_born', 'live'),
    stillborn: at('stillborn'),
    fostered: at('fostered'),
    weaned: at('weaned'),
    notes: at('notes'),
  };
  const findAnimal = (ref: string, sex: 'Male' | 'Female'): Animal | undefined => {
    const key = norm(ref);
    if (!key) return undefined;
    return (
      animals.find((a) => norm(a.name) === key && (!a.sex || a.sex === sex)) ||
      animals.find((a) => norm(a.name) === key) ||
      animals.find((a) => norm(a.tattoo) === key && (!a.sex || a.sex === sex)) ||
      animals.find((a) => norm(a.tattoo) === key)
    );
  };

  const parsed: KindlingImportRow[] = [];
  const skipped: KindlingImportSkip[] = [];
  for (let i = 1; i < rows.length; i++) {
    const cells = splitCells(rows[i]);
    const value = (index: number) => (index >= 0 ? (cells[index] || '').trim() : '');
    const line = i + 1;
    const sireRef = value(cols.sire);
    const damRef = value(cols.dam);
    const sire = findAnimal(sireRef, 'Male');
    const dam = findAnimal(damRef, 'Female');
    if (!dam) {
      skipped.push({
        line,
        reason: `dam "${damRef || 'blank'}" is not in the herd`,
      });
      continue;
    }
    if (!sire) {
      skipped.push({
        line,
        reason: `sire "${sireRef || 'blank'}" is not in the herd`,
      });
      continue;
    }
    const rawStatus = value(cols.status);
    const status =
      STATUSES.find((known) => norm(known) === norm(rawStatus)) ||
      (value(cols.kindled) ? 'Born' : 'Bred');
    parsed.push({
      line,
      species: value(cols.species) || dam.species || 'Rabbit',
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      bredDateIso: value(cols.bred),
      expectedDueDateIso: value(cols.due),
      actualBirthDateIso: value(cols.kindled),
      status,
      liveCount: count(value(cols.live)),
      stillbornCount: count(value(cols.stillborn)),
      fosteredCount: count(value(cols.fostered)),
      weanedCount: count(value(cols.weaned)),
      notes: value(cols.notes),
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
): { records: BreedingRecord[]; existing: number; skipped: KindlingImportSkip[] } {
  const { rows, skipped } = parseKindlingCsv(raw, animals);
  const known = [...breedings];
  const records: BreedingRecord[] = [];
  let existing = 0;
  for (const row of rows) {
    const parentBirthRefusal = kindlingBeforeParentBirthMessage(
      row.actualBirthDateIso,
      animals,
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
      projectedCoiPercent: 0,
      _rev: 1,
      createdAt: stamp.nowIso,
      updatedAt: stamp.nowIso,
    };
    known.push(record);
    records.push(record);
  }
  return { records, existing, skipped };
}
