/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints one animal's four-generation pedigree in the terminal, read from a
 * backup file on disk. No browser, no page and no app run: only the engine reads the file and walks
 * the family tree.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The proof that the engine is reusable outside a page. It reads a workspace backup from disk with
 * `node:fs`, decodes it with `parseWorkspaceBackupJsonWithStamp` (the same door the app's restore
 * uses) and draws the tree with `buildPedigreeSlots` (the same walk the pedigree screen uses), then
 * prints plain text. Nothing here reaches for `window`, `document`, `navigator` or `localStorage`,
 * and the file is never imported by the app, so it costs the bundle nothing.
 *
 * Run: `node --import tsx scripts/pedigree-from-backup.mjs [file] [animal]`
 * `tsx` is the repo's own TS loader (a dev dependency), used by every other script here; the script
 * itself is plain `.mjs`, so `node` runs it and no build step sits between the two.
 *
 * Two optional arguments: the backup file (default: the sample herd below) and an animal, named by
 * id or by name. With no animal named it picks the one with the most ancestors recorded in the four
 * generations, so the printed tree is the fullest the file holds, and says which it picked.
 */
import { readFileSync } from 'node:fs';
import { parseWorkspaceBackupJsonWithStamp } from '../src/domain/syncAndExports.ts';
import { buildPedigreeSlots } from '../src/domain/pedigreeCalculator.ts';

/** Generation 0 is the subject; four generations above it is the pedigree this script proves. */
const GENERATIONS = 4;

const DEFAULT_FILE = 'scripts/fixtures/sample-herd.pedigree.json';

/**
 * The fallback every field falls back to. The parser needs a settings object to fill gaps from, and
 * a backup that carries its own settings (every export does) replaces these values field by field.
 */
const FALLBACK_SETTINGS = {
  id: 'workspace_settings',
  workspaceName: 'My Workspace',
  breederName: '',
  preferredUnit: 'lbs_oz',
  currencyCode: 'USD',
  defaultSpecies: 'Rabbit',
  pinnedLandingSpecies: '',
  defaultGenerations: GENERATIONS,
  themeMode: 'light',
  imageOptimizationPreset: 'balanced',
  showHomeSummaryGrid: true,
  workspaceNameOnboarded: true,
  setupCompletedAt: '',
  initialWorkspaceMode: 'empty',
  ignoredTaskIds: [],
  dismissedTaskGroupKeys: {},
  dismissedMemoAlertSignatures: {},
  speciesHubBlockOrder: {},
  speciesHerdView: {},
  includePhotoOnPedigree: false,
  autoOffloadRetiredToOpfs: false,
  feedTagPurgeWindowDays: 60,
  enableJudgeNotebook: false,
  updatedAt: '',
};

const [fileArg, animalArg] = process.argv.slice(2);
const filePath = fileArg || DEFAULT_FILE;

let jsonText;
try {
  jsonText = readFileSync(filePath, 'utf8');
} catch {
  console.error(`Cannot read ${filePath}.`);
  console.error('Give the path to a workspace backup file, for example:');
  console.error(`  node --import tsx scripts/pedigree-from-backup.mjs ${DEFAULT_FILE}`);
  process.exit(1);
}

let parsed;
try {
  parsed = parseWorkspaceBackupJsonWithStamp(jsonText, FALLBACK_SETTINGS);
} catch (error) {
  console.error(`${filePath} is not a readable workspace backup: ${error.message}`);
  process.exit(1);
}

const { snapshot, declaredSchemaVersion, readWarnings } = parsed;
const herdById = new Map(snapshot.animals.map((animal) => [animal.id, animal]));

/** Ancestors of one animal that the file records, within the four generations. */
function recordedAncestors(animal) {
  return buildPedigreeSlots(animal, herdById, GENERATIONS)
    .filter((slot) => slot.generation > 0 && slot.animal)
    .length;
}

/** The animal named on the command line, else the one with the deepest tree in the file. */
function chooseSubject() {
  if (animalArg) {
    const wanted = animalArg.trim().toLowerCase();
    return (
      snapshot.animals.find((animal) => animal.id === animalArg) ||
      snapshot.animals.find((animal) => animal.name.toLowerCase() === wanted) ||
      snapshot.animals.find((animal) => animal.name.toLowerCase().includes(wanted)) ||
      null
    );
  }
  let best = snapshot.animals[0] || null;
  let bestCount = best ? recordedAncestors(best) : 0;
  for (const animal of snapshot.animals) {
    const count = recordedAncestors(animal);
    if (count > bestCount) {
      best = animal;
      bestCount = count;
    }
  }
  return best;
}

const subject = chooseSubject();
if (!subject) {
  console.error(
    animalArg
      ? `No animal in ${filePath} is named "${animalArg}".`
      : `${filePath} holds no animals.`
  );
  process.exit(1);
}

const speciesProfile = snapshot.speciesProfiles.find(
  (profile) => profile.name.toLowerCase() === subject.species.toLowerCase()
);
const sexWord = (animal) =>
  animal.sex === 'Male'
    ? speciesProfile?.maleLabel || 'Male'
    : animal.sex === 'Female'
      ? speciesProfile?.femaleLabel || 'Female'
      : 'Sex not recorded';

const slots = buildPedigreeSlots(subject, herdById, GENERATIONS, speciesProfile);

const lines = [];
lines.push(`File:    ${filePath}`);
lines.push(
  `Read:    ${snapshot.animals.length} animal(s), ${snapshot.speciesProfiles.length} species, ` +
    `backup schema ${declaredSchemaVersion ?? 'not stated'}`
);
const subjectDetail = [sexWord(subject), subject.breed, subject.tattoo ? `tag ${subject.tattoo}` : '']
  .filter(Boolean)
  .join(', ');
lines.push(`Subject: ${subject.name || '(unnamed)'} (${subjectDetail})`);
lines.push('');
lines.push(`${GENERATIONS} generations above the subject. "(not in this file)" means the backup`);
lines.push('records no parent there.');
lines.push('');

for (let generation = 1; generation <= GENERATIONS; generation += 1) {
  const row = slots.filter((slot) => slot.generation === generation);
  const known = row.filter((slot) => slot.animal).length;
  const plural = row.length === 1 ? 'slot' : 'slots';
  lines.push(`Generation ${generation} — ${row.length} ${plural}, ${known} recorded`);
  // A generation the file says nothing about is one line, not a column of blanks.
  if (known === 0) {
    lines.push('');
    continue;
  }
  for (const slot of row) {
    const animal = slot.animal;
    const role = slot.roleLabel.padEnd(36);
    if (!animal) {
      lines.push(`  ${role}(not in this file)`);
      continue;
    }
    const detail = [sexWord(animal), animal.breed, animal.tattoo ? `tag ${animal.tattoo}` : '']
      .filter(Boolean)
      .join(', ');
    const repeats = slot.occurrenceCount > 1 ? ` — appears ${slot.occurrenceCount} times` : '';
    lines.push(`  ${role}${animal.name || '(unnamed)'} (${detail})${repeats}`);
  }
  lines.push('');
}

const ancestorSlots = slots.filter((slot) => slot.generation > 0);
const recorded = ancestorSlots.filter((slot) => slot.animal).length;
lines.push(`Recorded: ${recorded} of ${ancestorSlots.length} ancestor slots hold an animal.`);

for (const warning of readWarnings) {
  lines.push(`Read with a warning: ${warning}`);
}

console.log(lines.join('\n'));
