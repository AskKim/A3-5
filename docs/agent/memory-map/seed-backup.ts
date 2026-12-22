/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS
 *
 * This makes the herd the heap measurement runs on. It reads the committed CSVs, runs the app's own
 * importer over them, and writes one file: a backup `.JSON` in the shape the app's Restore reads.
 * No browser, no click, no server. `npm run measure -- --all` calls it for you; run it alone only to
 * look at the file.
 *
 *     npx tsx docs/agent/memory-map/seed-backup.ts /tmp/mm-seed/seed-backup.json
 *
 * PART 2 — FOR AI / DEVELOPERS
 *
 * Why this exists: the seed used to import the herd through the Import / Export hub, and the keeper
 * build hides the external importer (`csv-importer` is in `src/app/moduleHiderIds.ts`), so that route
 * is gone on the build the map measures. This file builds the same data with the same domain code the
 * hub would have used — `UniversalPedigreeImporter.parse` — and then serialises it with the app's own
 * `exportWorkspaceBackupJson`, so restore reads exactly what an export writes.
 *
 * The data set rule holds: nothing here is bundled, `src/`, `public/` and `dist/` are untouched, and
 * every byte is regenerated from `herd-large-427.csv` on each run.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { UniversalPedigreeImporter } from '../../../src/domain/importers/csvPedigreeImporter';
import { exportWorkspaceBackupJson } from '../../../src/domain/syncAndExports';
import { buildFullPredefinedSampleSnapshot } from '../../../src/domain/sampleData';
import { isAnimalActive } from '../../../src/domain/models/helpers';
import type { WorkspaceSnapshot } from '../../../src/domain/models';

const here = dirname(fileURLToPath(import.meta.url));

/** The herd file the map has always used, and the count its five screens were read against. */
const HERD_CSV = 'herd-large-427.csv';
const EXPECTED_ACTIVE = 300;
const EXPECTED_TOTAL = 427;

const target = process.argv[2] ?? join(here, 'seed-backup.json');

const csvBytes = new Uint8Array(readFileSync(join(here, HERD_CSV)));
const base = buildFullPredefinedSampleSnapshot();

// The importer only needs an empty workspace as its "what is already here" picture; the sample rows
// are the cheapest source of a complete, valid snapshot shape (settings and every collection).
const emptyBase: WorkspaceSnapshot = {
  ...base,
  animals: [],
  animalPhotos: [],
  cages: [],
  breedings: [],
  tasks: [],
  careLogs: [],
  shows: [],
  feedBatches: [],
  feedAllocations: [],
  ledgerEntries: [],
  processingLogs: [],
  youthProjectBooks: [],
  clientContacts: [],
  waitlistEntries: [],
  animalReservations: [],
  woolHarvests: [],
  mileageLogs: [],
  journalEntries: [],
  judgeClubs: [],
  judgeAssignments: [],
  judgeExpenses: [],
} as WorkspaceSnapshot;

const preview = UniversalPedigreeImporter.parse(
  [{ fileName: HERD_CSV, bytes: csvBytes }],
  emptyBase,
  { fallbackSpeciesName: 'Rabbit' } as never
);

const snapshot: WorkspaceSnapshot = {
  ...emptyBase,
  animals: preview.animals,
  speciesProfiles: preview.newSpeciesProfiles.length > 0 ? preview.newSpeciesProfiles : emptyBase.speciesProfiles,
  cages: preview.cages,
  breedings: preview.breedings,
  tasks: preview.tasks,
  careLogs: preview.careLogs,
  shows: preview.shows,
} as WorkspaceSnapshot;

const active = snapshot.animals.filter((animal) => isAnimalActive(animal)).length;
if (snapshot.animals.length === 0) {
  throw new Error(`${HERD_CSV} produced no animals — the importer found no rows it could read.`);
}
if (active !== EXPECTED_ACTIVE) {
  throw new Error(
    `${HERD_CSV} now yields ${active} active animals, not the ${EXPECTED_ACTIVE} the map records — ` +
      'the CSV or the importer changed; re-read the screens before trusting the numbers.'
  );
}
if (snapshot.animals.length !== EXPECTED_TOTAL) {
  throw new Error(
    `${HERD_CSV} now yields ${snapshot.animals.length} animals in total, not the ${EXPECTED_TOTAL} the map records — ` +
      'the CSV or the importer changed; re-read the screens before trusting the numbers.'
  );
}

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, exportWorkspaceBackupJson(snapshot), 'utf8');
console.log(`[memory-map] seed backup written to ${target} (Active (${active}), ${snapshot.animals.length} animals)`);
