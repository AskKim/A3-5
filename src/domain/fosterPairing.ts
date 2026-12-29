/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Foster-kit pairing between two litters born close together. Lists the other
 * same-species mothers that gave birth within ±10 days, and writes the plain-English summary and the
 * structured note line that keeps the linked nurse dam with the litter. Genetic parents never change.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, DOM-free helper for WO-80. Adding `fosterDamId` to `BreedingRecord` would need a new SQLite
 * column (the schema check guards the storage files), so the linked pair rides in a structured
 * `Foster pair:` note line and is logged in the human attention register.
 */

import type { Animal, BreedingRecord } from './models';

const DAY_MS = 86_400_000;

function isAnimalArchived(animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null): boolean {
  if (!animal) return false;
  if (animal.status === 'Archived' || animal.status === 'Deceased' || animal.status === 'Sold') {
    return true;
  }
  return Boolean(animal.archived);
}

function isSameSpecies(a: string | undefined, b: string | undefined): boolean {
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
}
const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** UTC midnight of a valid `YYYY-MM-DD` date, or `null` when the text is not a real date. */
function utcDayMs(iso: string | undefined): number | null {
  const raw = (iso || '').trim().slice(0, 10);
  const match = YMD.exec(raw);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

/** Whole UTC days between two `YYYY-MM-DD` dates, or `null` when either is not a real date. */
export function utcDayDistance(earlierIso: string | undefined, laterIso: string | undefined): number | null {
  const a = utcDayMs(earlierIso);
  const b = utcDayMs(laterIso);
  if (a === null || b === null) return null;
  return Math.round(Math.abs(b - a) / DAY_MS);
}

function gaveBirth(record: BreedingRecord): boolean {
  return (
    (record.status === 'Born' || record.status === 'Weaned') &&
    utcDayMs(record.actualBirthDateIso) !== null
  );
}

function isActiveFemale(animal: Animal | undefined, species: string): animal is Animal {
  return Boolean(
    animal &&
      animal.sex === 'Female' &&
      animal.status === 'Active' &&
      !animal.deletedAtIso &&
      !isAnimalArchived(animal) &&
      isSameSpecies(animal.species, species)
  );
}

/**
 * Other same-species mothers that gave birth within `±windowDays` of the current litter, in record
 * order, one entry per dam. Never includes the current dam or the current record.
 */
export function findEligibleFosterDams(
  breedingRecords: readonly BreedingRecord[],
  animals: readonly Animal[],
  currentRecord: BreedingRecord,
  windowDays = 10
): Animal[] {
  const anchorMs = utcDayMs(currentRecord.actualBirthDateIso);
  if (anchorMs === null) return [];
  const windowMs = Math.max(0, Math.abs(Math.round(Number(windowDays) || 0))) * DAY_MS;
  const animalsById = new Map(animals.map((animal) => [animal.id, animal]));
  const seen = new Set<string>();
  const eligible: Animal[] = [];
  for (const record of breedingRecords) {
    if (!record || record.id === currentRecord.id) continue;
    if (!isSameSpecies(record.species, currentRecord.species)) continue;
    if (!record.damId || record.damId === currentRecord.damId) continue;
    if (seen.has(record.damId)) continue;
    if (!gaveBirth(record)) continue;
    const birthMs = utcDayMs(record.actualBirthDateIso);
    if (birthMs === null || Math.abs(birthMs - anchorMs) > windowMs) continue;
    const dam = animalsById.get(record.damId);
    if (!isActiveFemale(dam, currentRecord.species)) continue;
    seen.add(dam.id);
    eligible.push(dam);
  }
  return eligible;
}

export interface FosterSummaryInput {
  fosteredCount: number;
  nurseDamName: string;
  geneticDamName: string;
}

/** One plain-English sentence for the picker: what the count means and that genetics stay put. */
export function formatFosterSummary({
  fosteredCount,
  nurseDamName,
  geneticDamName,
}: FosterSummaryInput): string {
  const raw = Math.round(Number(fosteredCount) || 0);
  const count = Math.abs(raw);
  const nurse = (nurseDamName || '').trim();
  const genetic = (geneticDamName || '').trim() || 'unknown';
  const kits = count === 1 ? '1 kit' : `${count} kits`;
  const pedigreeLine = `Genetic parents stay unchanged on pedigrees (genetic dam: ${genetic}).`;
  if (count === 0) return `No fostered kits. ${pedigreeLine}`;
  const direction = raw > 0 ? 'fostered in' : 'fostered out';
  if (!nurse) return `${kits} ${direction}. Pick a nurse dam to link. ${pedigreeLine}`;
  return `${kits} ${direction}: nurse dam ${nurse} nurses them. ${pedigreeLine}`;
}

export const FOSTER_PAIR_NOTE_PREFIX = 'Foster pair:';

const FOSTER_NURSE_ID = /\[nurse-id:([^\]\s]+)\]/;

export interface FosterPairNote {
  nurseDamId: string;
  nurseDamName: string;
  geneticDamName?: string;
}

function cleanName(name: string): string {
  return (name || '').replace(/\s+/g, ' ').trim();
}

/** The structured note line stored in `BreedingRecord.notes` for a linked foster pair. */
export function fosterPairNoteLine({ nurseDamName, nurseDamId, geneticDamName }: FosterPairNote): string {
  const nurse = cleanName(nurseDamName) || 'Unnamed';
  const genetic = cleanName(geneticDamName || '');
  const suffix = genetic ? ` (genetic dam: ${genetic})` : '';
  return `${FOSTER_PAIR_NOTE_PREFIX} nurse dam ${nurse}${suffix} [nurse-id:${cleanName(nurseDamId)}]`;
}

/** Removes any `Foster pair:` line, keeping every other note line as typed. */
export function stripFosterPairNote(notes: string): string {
  const text = notes || '';
  const lines = text.split('\n');
  const kept = lines.filter((line) => !line.trim().startsWith(FOSTER_PAIR_NOTE_PREFIX));
  if (kept.length === lines.length) return text;
  return kept.join('\n').replace(/\n+$/, '');
}

/** Reads the linked nurse dam back from a saved note, or `null` when there is no foster line. */
export function parseFosterPairNote(notes: string): FosterPairNote | null {
  const line = (notes || '')
    .split('\n')
    .find((entry) => entry.trim().startsWith(FOSTER_PAIR_NOTE_PREFIX));
  if (!line) return null;
  const idMatch = FOSTER_NURSE_ID.exec(line);
  if (!idMatch) return null;
  const nameMatch = /nurse dam (.*?)(?: \(genetic dam:| \[nurse-id:|$)/.exec(line);
  const geneticMatch = /\(genetic dam: ([^)]*)\)/.exec(line);
  return {
    nurseDamId: idMatch[1].trim(),
    nurseDamName: nameMatch ? nameMatch[1].trim() : '',
    ...(geneticMatch ? { geneticDamName: geneticMatch[1].trim() } : {}),
  };
}

/** Strips the old foster line and writes the new one (or none when `pair` is `null`). */
export function applyFosterPairToNotes(notes: string, pair: FosterPairNote | null): string {
  const base = stripFosterPairNote(notes).replace(/\n+$/, '');
  if (!pair || !cleanName(pair.nurseDamId)) return base;
  const line = fosterPairNoteLine(pair);
  return base ? `${base}\n${line}` : line;
}
