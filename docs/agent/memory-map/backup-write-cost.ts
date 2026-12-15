/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS
 *
 * This times the app's own backup writer on the map's 427-animal herd, phase by phase, with no
 * browser and no click. It exists so a change to the writer can be proved with numbers instead of a
 * guess:
 *
 *     npx tsx docs/agent/memory-map/backup-write-cost.ts
 *
 * PART 2 — FOR AI / DEVELOPERS
 *
 * The herd is built exactly as `seed-backup.ts` builds it: `UniversalPedigreeImporter.parse` over
 * `herd-large-427.csv`. Then each phase the writer runs is timed on its own, several runs, median
 * reported. Every phase is called through the app's own exported function, so nothing here can
 * measure code the app does not run.
 *
 * The binder phase is split per species and per animal, because the dossier builder asks
 * `computeAnimalKinshipSummary` once for every animal on the page and that call walks the whole
 * species herd: the split says whether that walk is where the archive's time goes.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { UniversalPedigreeImporter } from '../../../src/domain/importers/csvPedigreeImporter';
import {
  exportWorkspaceBackupJson,
  generateWorkspaceBackupJsonChunks,
} from '../../../src/domain/syncAndExports';
import { exportAnimalsCsv } from '../../../src/domain/csvExport';
import { computeAnimalKinshipSummary, generateSpeciesBinderHtml } from '../../../src/domain/binder';
import {
  buildCompleteBackupZipArchive,
  buildCompleteBackupZipFiles,
  streamCompleteBackupZipArchive,
} from '../../../src/domain/backupArchive';
import { buildFullPredefinedSampleSnapshot } from '../../../src/domain/sampleData';
import { isAnimalInHerd, isSameSpecies } from '../../../src/domain/models/helpers';
import type { WorkspaceSnapshot } from '../../../src/domain/models';
import type { Animal } from '../../../src/domain/models';

const here = dirname(fileURLToPath(import.meta.url));
const HERD_CSV = 'herd-large-427.csv';
const RUNS = Number(process.argv[2] ?? 3);

const csvBytes = new Uint8Array(readFileSync(join(here, HERD_CSV)));
const base = buildFullPredefinedSampleSnapshot();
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
  speciesProfiles:
    preview.newSpeciesProfiles.length > 0 ? preview.newSpeciesProfiles : emptyBase.speciesProfiles,
  cages: preview.cages,
  breedings: preview.breedings,
  tasks: preview.tasks,
  careLogs: preview.careLogs,
  shows: preview.shows,
} as WorkspaceSnapshot;

const active = snapshot.animals.filter((animal) => isAnimalInHerd(animal)).length;
if (active !== 300 || snapshot.animals.length !== 427) {
  throw new Error(
    `${HERD_CSV} now yields ${active} active of ${snapshot.animals.length}; the map's herd is 300 of 427.`
  );
}

const speciesNames = Array.from(
  new Set(
    [...snapshot.speciesProfiles.map((sp) => sp.name.trim()), ...snapshot.animals.map((a) => (a.species || '').trim())]
  )
).filter(Boolean);

const binderOptions = {
  colorMode: 'color',
  includeArchived: true,
  includePhotos: true,
  includeCoverAndSignature: true,
  includeSpeciesOverview: true,
  includeHealthAndLitters: true,
  includeShowsAndKinship: true,
} as const;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function timeRuns(run: () => void, runs = RUNS): { runs: number[]; median: number } {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    run();
    times.push(performance.now() - t0);
  }
  return { runs: times, median: median(times) };
}

// Which species carries the herd, and what each binder costs.
const speciesAnimals = new Map<string, Animal[]>();
for (const name of speciesNames) {
  speciesAnimals.set(
    name,
    snapshot.animals.filter((a) => isSameSpecies(a.species, name))
  );
}

// Warm up the code paths so a first phase does not pay the JIT cost alone.
exportWorkspaceBackupJson(snapshot);
for (const chunk of generateWorkspaceBackupJsonChunks(snapshot)) void chunk.length;
for (const name of speciesNames) generateSpeciesBinderHtml(snapshot, name, binderOptions);
buildCompleteBackupZipFiles(snapshot, undefined, { includeBinders: true });

console.log(
  `[backup-write-cost] herd ${snapshot.animals.length} animals (${active} active), ` +
    `${snapshot.speciesProfiles.length} species; ${RUNS} runs per phase, median reported`
);
console.log(`[backup-write-cost] backup JSON ${exportWorkspaceBackupJson(snapshot).length} chars`);

const wholeZip = timeRuns(() => {
  buildCompleteBackupZipFiles(snapshot, undefined, { includeBinders: true });
});
const zipNoBinders = timeRuns(() => {
  buildCompleteBackupZipFiles(snapshot, undefined, { includeBinders: false });
});

console.log('');
console.log(`   ${wholeZip.median.toFixed(1).padStart(7)} ms  zip files, binders on    runs: ${wholeZip.runs.map((r) => r.toFixed(1)).join(' / ')}`);
console.log(`   ${zipNoBinders.median.toFixed(1).padStart(7)} ms  zip files, binders off   runs: ${zipNoBinders.runs.map((r) => r.toFixed(1)).join(' / ')}`);
console.log(`   ${(wholeZip.median - zipNoBinders.median).toFixed(1).padStart(7)} ms  difference = the binders`);

console.log('');
let binderTotal = 0;
for (const name of speciesNames) {
  const animals = speciesAnimals.get(name)!;
  if (animals.length === 0) continue;
  const t = timeRuns(() => {
    generateSpeciesBinderHtml(snapshot, name, binderOptions);
  });
  binderTotal += t.median;
  console.log(
    `   ${t.median.toFixed(1).padStart(7)} ms  binder "${name}"  ${animals.length} animals, ` +
      `${(t.median / animals.length).toFixed(3)} ms/animal   runs: ${t.runs.map((r) => r.toFixed(1)).join(' / ')}`
  );
}
console.log(`   ${binderTotal.toFixed(1).padStart(7)} ms  all binders, summed medians`);

// The kinship walk alone, for the species that carries most of the herd.
const biggest = [...speciesAnimals.entries()].sort((a, b) => b[1].length - a[1].length)[0];
if (biggest) {
  const [name, animals] = biggest;
  const profile = snapshot.speciesProfiles.find((sp) => isSameSpecies(sp.name, name));
  const ids = new Set(animals.map((a) => a.id));
  const logs = snapshot.careLogs.filter(
    (l) => isSameSpecies(l.species, name) || ids.has(l.animalId)
  );
  const included = animals.filter((a) => isAnimalInHerd(a));
  const t = timeRuns(() => {
    for (const animal of included) {
      if (!profile) continue;
      computeAnimalKinshipSummary(animal, animals, logs, profile);
    }
  });
    const per = t.median / Math.max(1, included.length);
  // The same two lookups the binder hands the walk, built here the same way so this phase stands on
  // both trees: an older tree ignores the fifth argument, a newer one reads it.
  const showLegsByAnimalId = new Map<string, number>();
  for (const log of logs) {
    if (log.type === 'Show / Leg' || log.showLegEarned) {
      showLegsByAnimalId.set(log.animalId, (showLegsByAnimalId.get(log.animalId) || 0) + 1);
    }
  }
  const lookups = { herdById: new Map(animals.map((a) => [a.id, a])), showLegsByAnimalId };
  const cached = timeRuns(() => {
    for (const animal of included) {
      if (!profile) continue;
      computeAnimalKinshipSummary(animal, animals, logs, profile, lookups);
    }
  });
  console.log('');
  console.log(
    `   ${t.median.toFixed(1).padStart(7)} ms  kinship walk, lookups built per call: ` +
      `${included.length} animals x 1 call = ${per.toFixed(3)} ms/call, ` +
      `${(included.length * included.length).toLocaleString('en-US')} animal pairs   ` +
      `runs: ${t.runs.map((r) => r.toFixed(1)).join(' / ')}`
  );
  console.log(
    `   ${cached.median.toFixed(1).padStart(7)} ms  kinship walk, one lookups object:   ` +
      `${(cached.median / Math.max(1, included.length)).toFixed(3)} ms/call   ` +
      `runs: ${cached.runs.map((r) => r.toFixed(1)).join(' / ')}`
  );
}

// The whole door a keeper presses: files, then the zip, in memory and streamed.
const archive = timeRuns(() => {
  buildCompleteBackupZipArchive(snapshot, undefined, { includeBinders: true });
});
const streamTimes: number[] = [];
for (let i = 0; i < RUNS; i++) {
  const t0 = performance.now();
  await streamCompleteBackupZipArchive(snapshot, () => {}, undefined, { includeBinders: true });
  streamTimes.push(performance.now() - t0);
}
const files = buildCompleteBackupZipFiles(snapshot, undefined, { includeBinders: true });
/** The bytes an archive entry holds, whichever of fflate's entry shapes it was written as. */
const entryBytes = (key: string): Uint8Array | undefined => {
  const entry = files.zipFiles[key];
  if (!entry) return undefined;
  const data = Array.isArray(entry) ? entry[0] : entry;
  return data instanceof Uint8Array ? data : undefined;
};
const sizeOf = (key: string) => entryBytes(key)?.byteLength ?? 0;
const textOf = (key: string) => {
  const bytes = entryBytes(key);
  return bytes ? Buffer.from(bytes).toString('utf8') : '';
};
const archiveBytes = buildCompleteBackupZipArchive(snapshot, undefined, {
  includeBinders: true,
}).bytes;
const streamedChunks: Uint8Array[] = [];
await streamCompleteBackupZipArchive(
  snapshot,
  (chunk) => {
    streamedChunks.push(chunk);
  },
  undefined,
  { includeBinders: true }
);
const streamedBytes = Buffer.concat(streamedChunks);
const sha = (data: string | Buffer | Uint8Array) =>
  createHash('sha256').update(data).digest('hex').slice(0, 16);
// The writer stamps the clock into its text, so the same records give two different files a second
// apart. Normalising the clock is what makes the hash a proof that the records did not change.
const withoutClock = (text: string) =>
  text
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g, '<iso>')
    .replace(/[A-Z][a-z]{2} \d{1,2}, \d{4},? \d{1,2}:\d{2} (:?\d{2} ?[AP]M)?/g, '<local>');
console.log('');
console.log(`   ${archive.median.toFixed(1).padStart(7)} ms  whole archive, files + zipSync   runs: ${archive.runs.map((r) => r.toFixed(1)).join(' / ')}`);
console.log(`   ${median(streamTimes).toFixed(1).padStart(7)} ms  whole archive, streamed        runs: ${streamTimes.map((r) => r.toFixed(1)).join(' / ')}`);
console.log(
  `   bytes: zip ${archiveBytes.byteLength}, json ${sizeOf('pedigree-backup.json')}, ` +
    `csv ${sizeOf('records/animals.csv')}, binder ${sizeOf('binder/rabbit-binder.htm')}`
);
console.log(
  `   sha256 (first 16, clock normalised): json ${sha(withoutClock(exportWorkspaceBackupJson(snapshot)))}, ` +
    `binder ${sha(withoutClock(textOf('binder/rabbit-binder.htm')))}, ` +
    `csv ${sha(Buffer.from(entryBytes('records/animals.csv') ?? new Uint8Array()))}`
);
console.log(`   zip bytes ${archiveBytes.byteLength}, streamed bytes ${streamedBytes.byteLength}`);
