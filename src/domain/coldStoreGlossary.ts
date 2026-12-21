/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the word "archive" from coming back for the storage place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cold-store word policy (`src/domain/coldStoreGlossary.ts`).
 *
 * `archived` is a state of an animal record: `animals.archived`, the Archived status and
 * `isAnimalArchived` keep it, and an archived animal still sits whole in the workspace. The place
 * where offloaded data sits is the **cold store**: the OPFS `/cold` namespace, reached through
 * `offloaded_cold_key`. The two are independent facts — an animal can be archived without being
 * offloaded, and offloaded without being archived — so one word must not name both.
 *
 * The cold-store check inside `npm run verify:naming` applies this rule to our source, scripts and docs; a hit means the
 * storage side is being called an archive again. A backup ZIP is a different thing and may keep the
 * word "archive": `backupArchive.ts` packages an export, it does not hold offloaded animals.
 *
 * The patterns are written so this module and its test do not match themselves; both are exempt.
 */

/** A path the cold-store scan reads: our source, our scripts, our docs. */
const COLD_STORE_SCAN_PREFIXES = ['src/', 'scripts/', 'docs/'] as const;

/** Root-level documents that describe storage, so the rule covers them too. */
const COLD_STORE_SCAN_ROOT_FILES = [
  'ARCHITECTURE.md',
  'EXTRACTION_INVENTORY.md',
  'KNOWLEDGE_BASE.md',
  'MODULES.md',
  'README.md',
  'ROADMAP.md',
] as const;

/**
 * Paths the rule does not read: historical snapshots, the third-party OCR file, and this rule's own
 * source, which has to spell the shapes it forbids.
 */
const COLD_STORE_EXEMPT_PREFIXES = [
  'docs/archive/',
  'public/ocr/',
  'src/domain/coldStoreGlossary.ts',
  'src/domain/__tests__/coldStoreGlossary.test.ts',
  // The one-time migrator names the old folder in exactly one constant, so a keeper's offloaded
  // data is moved into the cold store instead of being stranded. Nothing else may spell it.
  'src/storage/coldStoreMigration.ts',
] as const;

const MAX_LINE_TEXT = 160;

export interface LineHit {
  line: number;
  text: string;
}

/** Every matching line in a file, trimmed to the shared hit-preview limit. */
export const findLineHits = (
  contents: string,
  matches: (line: string) => boolean
): LineHit[] => {
  const hits: LineHit[] = [];
  const lines = contents.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (!matches(line)) continue;
    hits.push({ line: index + 1, text: line.trim().slice(0, MAX_LINE_TEXT) });
  }
  return hits;
};

interface ColdStoreWordHit {
  line: number;
  text: string;
}

/**
 * Archive language aimed at the storage place. Each entry names one shape a rename must not bring
 * back; a record-state mention of "archived" alone never matches.
 */
const STORAGE_ARCHIVE_PATTERNS: readonly RegExp[] = [
  // The retired OPFS namespace, as a path or as a directory-handle literal.
  /\/archives\b/,
  /['"]archives['"]/,
  // The retired database column and its camelCase form.
  /offloadedArchive/,
  /offloaded_archive/,
  // The bundle key and its index files.
  /\barchive(?:Key|Keys)\b/,
  /\barchives?-?index\b/i,
  // Types and helpers that named the store after a record state.
  /ArchivedHerd|archivedHerd|ArchivedBundle|archivedBundle/,
  /OpfsArchive|useOpfsArchive|HerdArchives?/,
  // "archived bundle", "archived stub", "archived cohort", "archived copy": the offloaded data.
  /\barchived?[- ](?:bundle|stub|cohort|copy)\b/i,
  // The retired screen name for the store.
  /\bArchived Herds\b/,
  // The retired bundle file suffix and format tags.
  /\.archive\.zip\b/i,
  /\bpedigree-archived\b/i,
  // Storage and archive in one clause, either order. Only the noun forms count: "archived" is a
  // record state, so a fixture path such as `opfs/cold/archived.json` must not trip this.
  /\bOPFS\b[^.\n]{0,30}\barchiv(?:e|es|al|ing)\b/,
  /\barchiv(?:e|es|al|ing)\b[^.\n]{0,30}\bOPFS\b/,
  /\barchive\b[^.\n]{0,20}\b(?:key|namespace|directory|bundle)\b/i,
];

/** True when the scan reads this path at all. */
export const isColdStoreScanned = (relativePath: string): boolean => {
  if (COLD_STORE_EXEMPT_PREFIXES.some((prefix) => relativePath.startsWith(prefix))) return false;
  if ((COLD_STORE_SCAN_ROOT_FILES as readonly string[]).includes(relativePath)) return true;
  return COLD_STORE_SCAN_PREFIXES.some((prefix) => relativePath.startsWith(prefix));
};

/** Every line of one scanned file that calls the storage side an archive. */
export const findColdStoreWordHits = (
  relativePath: string,
  contents: string
): ColdStoreWordHit[] => {
  if (!isColdStoreScanned(relativePath)) return [];
  return findLineHits(contents, (line) =>
    STORAGE_ARCHIVE_PATTERNS.some((pattern) => pattern.test(line))
  );
};

/** The glossary line this rule enforces, quoted by the gate's failure message. */
export const COLD_STORE_GLOSSARY_RULE =
  'Archived is a state of a record. Cold store is where offloaded data sits. ' +
  'An animal can be archived without being offloaded, and offloaded without being archived.';
