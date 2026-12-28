/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One download a breeder can keep or send: the herd spreadsheet, the kindling
 * spreadsheet, and a short README that says what each file holds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Built from the same two CSV builders the single cards use, zipped with the `fflate` copy the
 * archive code already ships. No second format, no second column list: the README is the only prose.
 */

import { strToU8, zipSync } from 'fflate';
import { exportAnimalsCsv, exportBreedingsCsv } from './csvExport';
import type { WorkspaceSnapshot } from './models';

/** The README a stranger can read without this app. */
export const HANDOVER_README = [
  'Pedigree handover pack',
  '',
  'herd.csv',
  '  One row per animal. Columns: Species, ID, Name, Breed, Variety, Sex, Dam Resolved,',
  '  Sire Resolved, Ear Tag / Ear Number, Reg #, GC #, Legs, Date of Birth, Status, Notes.',
  '',
  'kindling.csv',
  '  One row per pairing. Columns: Species, Dam, Sire, Bred_Date, Due_Date, Kindling_Date, Status,',
  '  Live_Born, Stillborn, Fostered, Weaned, Notes.',
  '',
  'Both files are UTF-8 CSV with a byte-order mark, so Excel opens them with the accents intact.',
  'A spreadsheet is not a backup: photos and archived records travel only in the ZIP or',
  'SQLite backup from the Backup section.',
].join('\n');

export function buildHandoverPackFiles(
  snapshot: WorkspaceSnapshot,
  speciesName?: string
): Record<string, string> {
  const scoped = speciesName?.trim() || undefined;
  return {
    'herd.csv': exportAnimalsCsv(
      snapshot.animals,
      snapshot.speciesProfiles,
      snapshot.settings,
      scoped,
      snapshot.animalPhotos ?? [],
      snapshot.shows ?? [],
      snapshot.careLogs ?? []
    ),
    'kindling.csv': exportBreedingsCsv(snapshot.breedings, scoped),
    'README.txt': HANDOVER_README,
  };
}

/** The same three files as one zip, for a breeder who wants a single thing to send. */
export function buildHandoverPackZip(
  snapshot: WorkspaceSnapshot,
  speciesName?: string
): { bytes: Uint8Array; animalCount: number; litterCount: number } {
  const files = buildHandoverPackFiles(snapshot, speciesName);
  const scoped = speciesName?.trim();
  const animalCount = scoped
    ? snapshot.animals.filter((a) => a.species === scoped).length
    : snapshot.animals.length;
  const litterCount = scoped
    ? snapshot.breedings.filter((b) => b.species === scoped).length
    : snapshot.breedings.length;
  const entries: Record<string, Uint8Array> = {};
  for (const [name, text] of Object.entries(files)) entries[name] = strToU8(text);
  return { bytes: zipSync(entries, { level: 6 }), animalCount, litterCount };
}
