/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the one-file-per-entry registry honest: rewrites `entries/index.ts` and
 * its README, and refuses a reused id, a missing claim, or a claim that exists only in the working
 * tree — the local-only claim a concurrent merge cannot see.
 * PART 2 — FOR AI / DEVELOPERS: `npm run regen:entries` / `npm run verify:entries` / `--fix-ids`.
 *
 * Generated entry index for the registry (`npm run regen:entries` / `npm run verify:entries`).
 *
 * `src/domain/improvements/entries/` is one module per entry, but `entries/index.ts` used to be
 * hand-maintained: every chat had to add its import and its symbol to that one shared file, which is
 * the same append collision the per-entry split removed, just three lines lower. This command owns
 * the index and the folder README, so a new entry is one new file plus `npm run regen:entries`.
 *
 * It also owns id uniqueness: a duplicate, an id already taken by a frozen `registry-part-0N.ts`, or
 * an import list that does not match the modules is a failure, and `--fix-ids` renumbers and renames
 * the colliding module — the manual rebase step a concurrent merge used to require.
 *
 * It also owns `improvements/prose/`: one prose module per per-file entry (`summary`, `userIntent`,
 * `restorePlaybook`), plus the generated `prose/index.ts` that `loadImprovementsProse()` dynamic-imports
 * so those strings stay out of the data chunk. A prose field left inline in an entry, or a prose
 * module with no entry behind it, is a failure — the same collision-free shape as the entry modules.
 *
 * Usage:
 *   npx tsx scripts/registry-entries.ts --write     # rewrite entries/index.ts, entries/README.md, prose/index.ts
 *   npx tsx scripts/registry-entries.ts --check     # fail on drift, duplicate ids, bad names or inline prose
 *   npx tsx scripts/registry-entries.ts --fix-ids   # renumber duplicate/out-of-order ids, then write
 *   npx tsx scripts/registry-entries.ts --auto-claim # allocate claims/ids on collision or missing claim
 */

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const IMPROVEMENTS_DIR = path.join(ROOT, 'src', 'domain', 'improvements');
const ENTRIES_DIR = path.join(IMPROVEMENTS_DIR, 'entries');
const INDEX_FILE = path.join(ENTRIES_DIR, 'index.ts');
const README_FILE = path.join(ENTRIES_DIR, 'README.md');
const PROSE_DIR = path.join(IMPROVEMENTS_DIR, 'prose');
const PROSE_INDEX_FILE = path.join(PROSE_DIR, 'index.ts');
const PROSE_README_FILE = path.join(PROSE_DIR, 'README.md');
const RATIONALES_FILE = path.join(IMPROVEMENTS_DIR, 'rationales.ts');

/**
 * The refs that can carry a published claim: this clone's remote-tracking branch, then the ref
 * `cloud_git fetch` and `git fetch` write when no `origin/main` ref exists. A clone with no
 * `remote.origin.fetch` refspec writes only `FETCH_HEAD` and leaves `origin/main` frozen at the
 * commit it was cloned at, so the published tip is the newer of the two that resolve — reading the
 * tracking ref first reported a claim unpublished that main had already carried.
 */
const REMOTE_REFS = ['origin/main', 'FETCH_HEAD'] as const;

interface RemoteTip {
  ref: string;
  sha: string;
  /** Both refs, named, when they disagree — so the report says which one it read. */
  disagreement: string | null;
}

/**
 * The published tip: the newer of the refs that resolve, compared by ancestry. `origin/main` is not
 * preferred, because in this clone it is the ref that never advances; a normal clone has both refs
 * on the same commit and the comparison changes nothing. Returns `null` when neither resolves — a
 * shallow CI checkout or a clone with no remote — so the caller reports it could not check instead
 * of guessing.
 */
function resolveRemoteTip(): RemoteTip | null {
  const resolved: { ref: string; sha: string }[] = [];
  for (const ref of REMOTE_REFS) {
    try {
      const sha = execFileSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
        cwd: ROOT,
        encoding: 'utf8',
      }).trim();
      if (sha.length > 0) resolved.push({ ref, sha });
    } catch {
      // This ref does not exist in this clone; the other one is still worth reading.
    }
  }
  if (resolved.length === 0) return null;
  let chosen = resolved[0];
  for (const candidate of resolved.slice(1)) {
    if (candidate.sha === chosen.sha) continue;
    let candidateIsNewer = false;
    try {
      execFileSync('git', ['merge-base', '--is-ancestor', chosen.sha, candidate.sha], {
        cwd: ROOT,
        stdio: 'ignore',
      });
      candidateIsNewer = true;
    } catch {
      candidateIsNewer = false;
    }
    if (candidateIsNewer) chosen = candidate;
  }
  const shas = new Set(resolved.map((entry) => entry.sha));
  const disagreement =
    shas.size > 1
      ? resolved.map((entry) => `${entry.ref} ${entry.sha.slice(0, 7)}`).join(' vs ')
      : null;
  return { ref: chosen.ref, sha: chosen.sha, disagreement };
}

const FIX_IDS = process.argv.includes('--fix-ids');
const AUTO_CLAIM = process.argv.includes('--auto-claim') || process.env.MERGE_TRAIN === '1';
const WRITE = FIX_IDS || AUTO_CLAIM || process.argv.includes('--write');

const FILE_NAME = /^imp-(\d{3,})\.ts$/;
const PART_ENTRY_ID = /^ {2,6}id: 'IMP-(\d{3,})',?\s*$/gm;
const ENTRY_ID_LINE = /^\s*id:\s*'IMP-\d{3,}',?\s*$/m;
const ENTRY_EXPORT = /^export const (IMP_\d{3,}): ImprovementEntry = \{/m;
const ENTRY_CLAIM_TOKEN = /^\s*claimToken:\s*'([^']+)',?\s*$/m;
/** An `INVARIANT_RATIONALES` key, quote included, so a move keeps the file's style. */
const RATIONALE_KEY = /(['"])IMP-(\d{3,})#/g;
/** One whole key line, for the duplicate scan that must run when `tsc` cannot parse the file. */
const RATIONALE_LINE = /^ {2}'(IMP-\d{3,}#[^']+)':/gm;

/**
 * The first id allocated under the claim rule. Entries below it predate `improvements:id -- claim`;
 * every entry at or above it has to carry the token of the claim that reserved its number, so
 * writing an entry against an unclaimed (or someone else's) id fails this gate instead of landing.
 */
const CLAIMED_ID_FLOOR = 322;

interface EntryModule {
  fileName: string;
  number: number;
  id: string;
  exportName: string;
  claimToken?: string;
}

const pad = (value: number) => String(value).padStart(3, '0');
const exportNameFor = (number: number) => `IMP_${pad(number)}`;

const problems: string[] = [];

/**
 * A duplicated `INVARIANT_RATIONALES` key is a TypeScript error (TS1117) with no context: the reader
 * gets "an object literal cannot have multiple properties with the same name" and no idea which entry
 * to open. It happens when two chats' explanation blocks are both kept through a merge, and the tree
 * cannot compile while it lasts — so this scan runs here, in the one tool that reads the file as
 * text and still runs on a red tree, and names the keys.
 *
 * It is a problem rather than a fix: which of two different sentences should survive is a decision
 * about the entry, not something a generator may guess.
 */
function duplicateRationaleKeys(): string[] {
  if (!fs.existsSync(RATIONALES_FILE)) return [];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const match of fs.readFileSync(RATIONALES_FILE, 'utf8').matchAll(RATIONALE_LINE)) {
    if (seen.has(match[1])) duplicates.add(match[1]);
    else seen.add(match[1]);
  }
  return [...duplicates].sort();
}

for (const key of duplicateRationaleKeys()) {
  problems.push(
    `rationales.ts holds ${key} twice — keep the sentence that matches the entry and delete the other line (a duplicate key fails \`tsc\`, so no gate can run until it is gone)`
  );
}

/** Ids owned by the frozen `registry-part-0N.ts` arrays; a new entry must sort after all of them. */
function partEntryNumbers(): number[] {
  const numbers: number[] = [];
  for (const file of fs.readdirSync(IMPROVEMENTS_DIR).sort()) {
    if (!/^registry-part-\d+\.ts$/.test(file)) continue;
    const text = fs.readFileSync(path.join(IMPROVEMENTS_DIR, file), 'utf8');
    for (const match of text.matchAll(PART_ENTRY_ID)) numbers.push(Number(match[1]));
  }
  return numbers;
}

/**
 * Ids another chat has already claimed (`claims/IMP-NNN.json`) but not yet written an entry for.
 * They are treated as used so allocation and `--fix-ids` never hand a reserved number to a second
 * module; a claim outlives a merge, which is the point of reserving before writing.
 */
function claimedNumbers(): number[] {
  const dir = path.join(IMPROVEMENTS_DIR, 'claims');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((file) => /^IMP-(\d{3,})\.json$/.exec(file)?.[1])
    .filter((value): value is string => Boolean(value))
    .map(Number);
}

let notedRefDisagreement = false;

/**
 * Whether `id`'s claim file is on the published tip, so a concurrent chat already sees the
 * reservation. A claim only protects a number once it is on `main`: while it is untracked, a chat
 * that claims and pushes the same id first wins, and the later entry has to be renumbered
 * (IMP-373 and IMP-376 both went that way in one session). The tip is the newer ref, not
 * `origin/main` specifically — the stale tracking ref is what reported this claim unpublished when
 * main already carried it.
 *
 * `null` means no remote ref could be read at all — a shallow CI checkout, or a clone with no
 * remote — so the claim cannot be checked and the gate says so instead of guessing either way.
 */
function claimIsPublished(id: string): boolean | null {
  const relative = `src/domain/improvements/claims/${id}.json`;
  const tip = resolveRemoteTip();
  if (!tip) return null;
  if (tip.disagreement && !notedRefDisagreement) {
    notedRefDisagreement = true;
    console.warn(
      `[registry-entries] NOTE — ${tip.disagreement}; reading ${tip.ref} ${tip.sha.slice(0, 7)}. ` +
        'A stale tracking ref means `git fetch` did not update it.\n'
    );
  }
  try {
    execFileSync('git', ['cat-file', '-e', `${tip.sha}:${relative}`], { cwd: ROOT, stdio: 'ignore' });
    return true;
  } catch {
    // The published tip does not carry this claim.
    return false;
  }
}

function entryFileNames(): string[] {
  if (!fs.existsSync(ENTRIES_DIR)) return [];
  return fs
    .readdirSync(ENTRIES_DIR)
    .filter((file) => file.endsWith('.ts') && file !== 'index.ts')
    .sort();
}

function readEntryModule(fileName: string): EntryModule | null {
  const named = FILE_NAME.exec(fileName);
  if (!named) {
    problems.push(
      `${fileName} is not named imp-<NNN>.ts — the file name carries the id, and every entry module in this folder follows it`
    );
    return null;
  }

  const number = Number(named[1]);
  const text = fs.readFileSync(path.join(ENTRIES_DIR, fileName), 'utf8');
  const idLine = ENTRY_ID_LINE.exec(text);
  const exportLine = ENTRY_EXPORT.exec(text);
  const expectedExport = exportNameFor(number);

  if (!idLine) {
    problems.push(`${fileName} has no top-level \`id: 'IMP-NNN'\` line`);
    return null;
  }
  if (!exportLine) {
    problems.push(`${fileName} must export its entry as \`export const ${expectedExport}: ImprovementEntry = {...}\``);
    return null;
  }

  const id = /IMP-\d{3,}/.exec(idLine[0])?.[0] ?? '';
  if (exportLine[1] !== expectedExport) {
    problems.push(
      `${fileName} exports ${exportLine[1]}, but the file name implies ${expectedExport} — rename one to match the other`
    );
  }
  if (id !== `IMP-${pad(number)}`) {
    problems.push(`${fileName} holds ${id}, but its file name says IMP-${pad(number)} — keep the two in step`);
  }

  const claimToken = ENTRY_CLAIM_TOKEN.exec(text)?.[1];

  return { fileName, number, id: `IMP-${pad(number)}`, exportName: expectedExport, claimToken };
}

/** The claim that reserved `number`, if one is on disk. */
function readClaimToken(number: number): string | null {
  const file = path.join(IMPROVEMENTS_DIR, 'claims', `IMP-${pad(number)}.json`);
  if (!fs.existsSync(file)) return null;
  try {
    const claim = JSON.parse(fs.readFileSync(file, 'utf8')) as { token?: unknown };
    return typeof claim.token === 'string' ? claim.token : null;
  } catch {
    return null;
  }
}

function renderIndex(entries: EntryModule[]): string {
  const imports = entries
    .map((entry) => `import { ${entry.exportName} } from './${entry.fileName.replace(/\.ts$/, '')}';`)
    .join('\n');
  const symbols = entries.map((entry) => `  ${entry.exportName},`).join('\n');

  return [
    '/**',
    ' * @license',
    ' * SPDX-License-Identifier: AGPL-3.0-or-later',
    ' *',
    ' * PART 1 — FOR HUMANS: New fixes, one small file each, gathered here so two chats never edit one file.',
    ' * PART 2 — FOR AI / DEVELOPERS:',
    ' *',
    ' * GENERATED by `npm run regen:entries` (`scripts/registry-entries.ts`) from the modules beside it.',
    ' * Never edit this file and never add an entry to it: create `imp-<NNN>.ts` exporting `IMP_<NNN>`,',
    ' * then re-run the command. Import order is render order, so ids ascend; `npm run verify:entries`',
    ' * fails on a stale index, a duplicate id or an id that a frozen part already holds.',
    ' */',
    "import type { ImprovementEntry } from '../types';",
    imports,
    '',
    'export const NEW_ENTRIES: ImprovementEntry[] = [',
    symbols,
    '];',
    '',
  ]
    .join('\n')
    .replace(/\n\n\nexport const/, '\n\nexport const');
}

function renderReadme(entries: EntryModule[]): string {
  const rows = entries.map((entry) => `| \`${entry.fileName}\` | \`${entry.id}\` |`);
  const body = entries.length > 0 ? rows.join('\n') : '| — | _no per-file entries yet_ |';

  return [
    '# `src/domain/improvements/entries/` — One File Per Improvement',
    '',
    'A new registry entry is a new file in this folder, so two chats logging work at the same time',
    'never edit the same lines. `index.ts` and this README are generated:',
    '',
    '```bash',
    'npm run regen:entries   # rewrite index.ts and this README from the modules here',
    'npm run verify:entries  # fail on drift, a duplicate id or an id a frozen part holds',
    '```',
    '',
    'A new entry is two files: this folder\u2019s `imp-<NNN>.ts` (id, title, files, invariants, token) and',
    '`../prose/imp-<NNN>.ts` exporting `PROSE_IMP_<NNN>: ImprovementProse` with its `summary`,',
    '`userIntent` and `restorePlaybook`. Prose never lives in the entry module: `loadImprovementsProse()`',
    'dynamic-imports the generated `../prose/index.ts`, which is what keeps it out of the data chunk,',
    'and `verify:entries` fails on a prose field left inline here or a prose module with no entry.',
    '',
    'Reserve the number first with `npm run improvements:id -- claim`, which writes a claim (with a',
    'token) under `../claims/`; push that claim to `main`, then add `imp-<NNN>.ts` exporting',
    '`IMP_<NNN>: ImprovementEntry` **with that token as `claimToken`**, and run',
    '`npm run regen:entries`. From id 322 on, `verify:entries` refuses an entry with no claim or with',
    'a token that is not the claim\u2019s — so an id someone else reserved cannot be taken by writing',
    'the file anyway. A duplicate id is still refused and fixed by',
    '`npx tsx scripts/registry-entries.ts --fix-ids`, which renumbers and renames the module; that',
    'renumbered entry needs a fresh claim, and `--fix-ids` never takes a number a live claim holds.',
    '',
    '| File | Entry |',
    '| --- | --- |',
    '| `index.ts` | The generated import list (`NEW_ENTRIES`). |',
    body,
    '',
  ].join('\n');
}

interface ProseModule {
  fileName: string;
  number: number;
  exportName: string;
}

function proseFileNames(): string[] {
  if (!fs.existsSync(PROSE_DIR)) return [];
  return fs
    .readdirSync(PROSE_DIR)
    .filter((file) => file.endsWith('.ts') && file !== 'index.ts')
    .sort();
}

function readProseModule(fileName: string): ProseModule | null {
  const named = FILE_NAME.exec(fileName);
  if (!named) {
    problems.push(`${fileName} in prose/ is not named imp-<NNN>.ts — the file name carries the id`);
    return null;
  }
  const number = Number(named[1]);
  const exportName = `PROSE_IMP_${pad(number)}`;
  const text = fs.readFileSync(path.join(PROSE_DIR, fileName), 'utf8');
  if (!new RegExp(`^export const ${exportName}: ImprovementProse = \\{`, 'm').test(text)) {
    problems.push(
      `prose/${fileName} must export its prose as \`export const ${exportName}: ImprovementProse = {...}\``
    );
    return null;
  }
  return { fileName, number, exportName };
}

function renderProseIndex(modules: ProseModule[]): string {
  const imports = modules
    .map((module) => `import { ${module.exportName} } from './${module.fileName.replace(/\.ts$/, '')}';`)
    .join('\n');
  const records = modules.map((module) => `  'IMP-${pad(module.number)}': ${module.exportName},`).join('\n');

  return [
    '/**',
    ' * @license',
    ' * SPDX-License-Identifier: AGPL-3.0-or-later',
    ' *',
    ' * PART 1 — FOR HUMANS: The written explanations for the per-file entries, in one lazy import.',
    ' * PART 2 — FOR AI / DEVELOPERS:',
    ' *',
    ' * GENERATED by `npm run regen:entries` (`scripts/registry-entries.ts`) from the modules beside',
    ' * it. Never edit this file: add `prose/imp-<NNN>.ts` exporting `PROSE_IMP_<NNN>`, then re-run the',
    ' * command. `loadImprovementsProse()` dynamic-imports this module, so the strings stay out of the',
    ' * data chunk; `npm run verify:entries` fails on a stale index, an inline prose field in an entry,',
    ' * or a prose module with no entry behind it.',
    ' */',
    "import type { ImprovementProseMap } from '../types';",
    imports,
    '',
    'export const IMPROVEMENTS_PROSE: ImprovementProseMap = {',
    records,
    '};',
    '',
  ]
    .join('\n')
    .replace(/\n\n\nexport const/, '\n\nexport const');
}

function renderProseReadme(modules: ProseModule[]): string {
  const rows = modules.map((module) => `| \`${module.fileName}\` | \`IMP-${pad(module.number)}\` |`);
  const body = rows.length > 0 ? rows.join('\n') : '| — | _no prose modules yet_ |';

  return [
    '# `src/domain/improvements/prose/` — One Prose Module Per Entry',
    '',
    '`summary`, `userIntent` and `restorePlaybook` live here, not in the entry modules: the registry',
    'is loaded at boot, so prose kept in it would ride in the data chunk. `index.ts` and this README',
    'are generated:',
    '',
    '```bash',
    'npm run regen:entries   # rewrite index.ts and this README from the modules here',
    'npm run verify:entries  # fail on drift, inline prose or a prose module with no entry',
    '```',
    '',
    'A new entry is two files — `../entries/imp-<NNN>.ts` for the code side, and `imp-<NNN>.ts` here',
    'exporting `PROSE_IMP_<NNN>: ImprovementProse` — then `npm run regen:entries`. Every frozen part',
    'module one level up is prose-free: never add `summary`, `userIntent` or `restorePlaybook` there, and',
    'move any that come back into a module here, or the data chunk grows again.',
    '',
    '| File | Entry |',
    '| --- | --- |',
    '| `index.ts` | The generated import list (`IMPROVEMENTS_PROSE`). |',
    body,
    '',
  ].join('\n');
}

function writeIfChanged(file: string, next: string): void {
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (current === next) return;
  fs.writeFileSync(file, next, 'utf8');
  console.log(`[registry-entries] wrote ${path.relative(ROOT, file)}`);
}

function fixIds(entries: EntryModule[]): EntryModule[] {
  const partNumbers = partEntryNumbers();
  const highestPartId = partNumbers.length > 0 ? Math.max(...partNumbers) : 0;
  const used = new Set<number>([
    ...partNumbers,
    ...claimedNumbers(),
    ...entries.map((entry) => entry.number),
  ]);
  let next = Math.max(...used) + 1;
  const keep = new Set<number>();
  const renamed: EntryModule[] = [];
  /** Old number → new number, so the entry's prose and explanation keys move with it. */
  const moves = new Map<number, number>();

  for (const entry of entries.slice().sort((a, b) => a.number - b.number || a.fileName.localeCompare(b.fileName))) {
    if (entry.number > highestPartId && !keep.has(entry.number)) {
      keep.add(entry.number);
      renamed.push(entry);
      continue;
    }
    while (used.has(next)) next += 1;
    const id = `IMP-${pad(next)}`;
    const fileName = `imp-${pad(next)}.ts`;
    const exportName = exportNameFor(next);
    const from = path.join(ENTRIES_DIR, entry.fileName);
    const to = path.join(ENTRIES_DIR, fileName);
    const text = fs
      .readFileSync(from, 'utf8')
      .replace(ENTRY_ID_LINE, `  id: '${id}',`)
      .replace(new RegExp(`export const ${entry.exportName}:`, 'm'), `export const ${exportName}:`);
    fs.writeFileSync(to, text, 'utf8');
    if (to !== from) fs.unlinkSync(from);
    used.add(next);
    // Never move the prose or the explanation keys of a number a frozen registry part already
    // owns: `prose/imp-<NNN>.ts` and every `IMP-NNN#…` key then belong to that legacy entry, and
    // moving them would strip the surviving entry of its own text. The renamed module is left with
    // no prose, which the prose check below reports as the next thing to write.
    if (!partNumbers.includes(entry.number)) moves.set(entry.number, next);
    renamed.push({ fileName, number: next, id, exportName });
    console.log(`[registry-entries] renumbered ${entry.id} → ${id} (${entry.fileName} → ${fileName})`);
  }

  moveRenamedProse(moves);
  moveRationaleKeys(moves);

  return renamed.sort((a, b) => a.number - b.number);
}

/**
 * The prose module is named after the entry's number and exports `PROSE_IMP_<NNN>`, so a renumber
 * that only moved `entries/imp-<NNN>.ts` left the prose behind: the new number had no prose module
 * (`verify:entries` fails "every per-file entry needs a prose module") and the old one became an
 * orphan. Moving both keeps the pair the folder README describes.
 */
function moveRenamedProse(moves: Map<number, number>): void {
  for (const [from, to] of moves) {
    const source = path.join(PROSE_DIR, `imp-${pad(from)}.ts`);
    const target = path.join(PROSE_DIR, `imp-${pad(to)}.ts`);
    if (!fs.existsSync(source)) continue;
    if (fs.existsSync(target)) {
      console.error(
        `[registry-entries] FAIL — prose/imp-${pad(to)}.ts already exists, so renaming IMP-${pad(from)} onto IMP-${pad(to)} would overwrite it. Renumber by hand.`
      );
      process.exit(1);
    }
    const text = fs
      .readFileSync(source, 'utf8')
      .replace(new RegExp(`\\bPROSE_IMP_${pad(from)}\\b`, 'g'), `PROSE_IMP_${pad(to)}`);
    fs.writeFileSync(target, text, 'utf8');
    fs.unlinkSync(source);
    console.log(`[registry-entries] moved prose/imp-${pad(from)}.ts → prose/imp-${pad(to)}.ts`);
  }
}

/**
 * `INVARIANT_RATIONALES` is keyed `${entryId}#${filePath}#${ordinal}`, so a renumber that leaves the
 * keys under the old id leaves every invariant unexplained (`improvementRegistry.test.ts` red) and
 * every old key dead (`deadRationaleKeys` over budget) — the repair that used to be a hand edit
 * after `--fix-ids`. Moving the prefix is the whole fix; the path and ordinal are unchanged.
 *
 * A target id that already has keys is refused rather than merged: two entries' explanations under
 * one id is the duplicate-key state that fails `tsc` for everyone, and guessing which sentences to
 * keep is not the generator's decision.
 */
function moveRationaleKeys(moves: Map<number, number>): void {
  if (moves.size === 0 || !fs.existsSync(RATIONALES_FILE)) return;
  const before = fs.readFileSync(RATIONALES_FILE, 'utf8');
  const taken = [...moves.values()].filter((to) =>
    new RegExp(`(['"])IMP-${pad(to)}#`).test(before)
  );
  if (taken.length > 0) {
    console.error(
      `[registry-entries] FAIL — rationales.ts already explains ${taken.map((n) => `IMP-${pad(n)}`).join(', ')}, so moving a renamed entry's keys there would duplicate them. Delete those keys by hand, then re-run.`
    );
    process.exit(1);
  }
  let moved = 0;
  const after = before.replace(RATIONALE_KEY, (whole, quote: string, digits: string) => {
    const to = moves.get(Number(digits));
    if (to === undefined) return whole;
    moved += 1;
    return `${quote}IMP-${pad(to)}#`;
  });
  if (after !== before) {
    fs.writeFileSync(RATIONALES_FILE, after, 'utf8');
    console.log(`[registry-entries] moved ${moved} rationale key(s) onto the renumbered ids`);
  }
}

function writeClaimFile(number: number, token: string): void {
  const claimsDir = path.join(IMPROVEMENTS_DIR, 'claims');
  fs.mkdirSync(claimsDir, { recursive: true });
  const id = `IMP-${pad(number)}`;
  const tip = resolveRemoteTip();
  const payload = {
    id,
    token,
    branch: 'main',
    claimedAt: new Date().toISOString(),
    baseRef: tip?.ref ?? 'origin/main',
    baseSha: tip?.sha ?? '',
  };
  fs.writeFileSync(path.join(claimsDir, `${id}.json`), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

function originMainEntryNumbers(): Set<number> {
  const result = new Set<number>();
  try {
    const out = execFileSync(
      'git',
      ['ls-tree', '--name-only', 'origin/main', '--', 'src/domain/improvements/entries/'],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    for (const line of out.split('\n')) {
      const m = /imp-(\d{3,})\.ts$/.exec(line.trim());
      if (m) result.add(Number(m[1]));
    }
  } catch {
    // origin/main may not exist in a synthetic repo without an origin remote.
  }
  return result;
}

function patchEntryText(
  text: string,
  oldNumber: number,
  newNumber: number,
  newExportName: string,
  oldExportName: string,
  token: string
): string {
  const oldId = `IMP-${pad(oldNumber)}`;
  const newId = `IMP-${pad(newNumber)}`;
  let next = text
    .replace(ENTRY_ID_LINE, `  id: '${newId}',`)
    .replace(new RegExp(`export const ${oldExportName}:`, 'm'), `export const ${newExportName}:`);
  if (ENTRY_CLAIM_TOKEN.test(next)) {
    next = next.replace(ENTRY_CLAIM_TOKEN, `  claimToken: '${token}',`);
  } else {
    next = next.replace(ENTRY_ID_LINE, `  id: '${newId}',\n  claimToken: '${token}',`);
  }
  if (oldNumber !== newNumber) {
    next = next
      .replace(new RegExp(`claims/${oldId}\\.json`, 'g'), `claims/${newId}.json`)
      .replace(new RegExp(`entries/imp-${pad(oldNumber)}\\.ts`, 'g'), `entries/imp-${pad(newNumber)}.ts`)
      .replace(new RegExp(`prose/imp-${pad(oldNumber)}\\.ts`, 'g'), `prose/imp-${pad(newNumber)}.ts`);
  }
  return next;
}

function autoClaimAndFix(entries: EntryModule[]): EntryModule[] {
  const partNumbers = partEntryNumbers();
  const highestPartId = partNumbers.length > 0 ? Math.max(...partNumbers) : 0;
  const used = new Set<number>([
    ...partNumbers,
    ...claimedNumbers(),
    ...entries.map((entry) => entry.number),
    ...originMainEntryNumbers(),
  ]);
  let next =
    Math.max(
      CLAIMED_ID_FLOOR,
      ...[...used].filter((n) => n < 9000)
    ) + 1;
  const keep = new Set<number>();
  const updated: EntryModule[] = [];
  const moves = new Map<number, number>();

  for (const entry of entries.slice().sort((a, b) => a.number - b.number || a.fileName.localeCompare(b.fileName))) {
    const existingClaimToken = entry.number >= CLAIMED_ID_FLOOR ? readClaimToken(entry.number) : null;
    const collides =
      entry.number >= 9000 ||
      entry.number <= highestPartId ||
      keep.has(entry.number) ||
      (entry.number >= CLAIMED_ID_FLOOR && existingClaimToken !== null && entry.claimToken !== existingClaimToken);
    const needsClaim = entry.number >= CLAIMED_ID_FLOOR && existingClaimToken === null;

    if (!collides && !needsClaim) {
      keep.add(entry.number);
      updated.push(entry);
      continue;
    }

    if (!collides && needsClaim) {
      const token = randomUUID();
      const filePath = path.join(ENTRIES_DIR, entry.fileName);
      const text = patchEntryText(
        fs.readFileSync(filePath, 'utf8'),
        entry.number,
        entry.number,
        entry.exportName,
        entry.exportName,
        token
      );
      fs.writeFileSync(filePath, text, 'utf8');
      writeClaimFile(entry.number, token);
      used.add(entry.number);
      keep.add(entry.number);
      updated.push({ ...entry, claimToken: token });
      console.log(`[registry-entries] auto-claimed ${entry.id} (${entry.fileName})`);
      continue;
    }

    while (used.has(next)) next += 1;
    const id = `IMP-${pad(next)}`;
    const fileName = `imp-${pad(next)}.ts`;
    const exportName = exportNameFor(next);
    const token = randomUUID();
    const from = path.join(ENTRIES_DIR, entry.fileName);
    const to = path.join(ENTRIES_DIR, fileName);
    const text = patchEntryText(
      fs.readFileSync(from, 'utf8'),
      entry.number,
      next,
      exportName,
      entry.exportName,
      token
    );
    fs.writeFileSync(to, text, 'utf8');
    if (to !== from) fs.unlinkSync(from);
    writeClaimFile(next, token);
    used.add(next);
    keep.add(next);
    if (!partNumbers.includes(entry.number)) moves.set(entry.number, next);
    updated.push({ fileName, number: next, id, exportName, claimToken: token });
    console.log(`[registry-entries] auto-claimed & renumbered ${entry.id} → ${id} (${entry.fileName} → ${fileName})`);
  }

  moveRenamedProse(moves);
  moveRationaleKeys(moves);

  return updated.sort((a, b) => a.number - b.number);
}

let entries = entryFileNames()
  .map(readEntryModule)
  .filter((entry): entry is EntryModule => entry !== null);

if (AUTO_CLAIM && problems.length === 0) {
  entries = autoClaimAndFix(entries);
}

const partNumbers = partEntryNumbers();
const frozenNumbers = new Set(partNumbers);
const seen = new Map<string, string>();
for (const entry of entries) {
  const first = seen.get(entry.id);
  if (first) {
    problems.push(`${entry.fileName} reuses ${entry.id}, already held by ${first} — give it the next free id`);
  } else if (frozenNumbers.has(entry.number)) {
    problems.push(`${entry.fileName} reuses ${entry.id}, which a frozen registry part already holds — give it the next free id`);
  } else {
    seen.set(entry.id, entry.fileName);
  }
}

for (const entry of entries) {
  if (entry.number < CLAIMED_ID_FLOOR) continue;
  const token = readClaimToken(entry.number);
  if (token === null) {
    problems.push(
      `${entry.fileName} has no claim — run \`npm run improvements:id -- claim\` before writing the entry, or use \`--auto-claim\``
    );
  } else if (entry.claimToken !== token) {
    problems.push(
      `${entry.fileName} does not carry the token of claims/${entry.id}.json — the claim that reserved ${entry.id} belongs to another module; run \`npm run improvements:id -- reconcile\` to align the claim with the landed entry, or renumber the module`
    );
  }
}

if (FIX_IDS && problems.length > 0 && problems.every((problem) => /reuses|in step/.test(problem))) {
  // Refused while anything else is red: a renumber on a tree with duplicate keys or a bad module
  // would move files onto ids whose ownership has not been settled yet.
  entries = fixIds(entries);
  problems.length = 0;
}

const proseModules = proseFileNames()
  .map(readProseModule)
  .filter((module): module is ProseModule => module !== null);
const proseNumbers = new Set(proseModules.map((module) => module.number));
// Indentation-agnostic on purpose: an entry written with four-space keys slipped past the old
// two-space pattern while still carrying a full copy of the prose its module already held.
const INLINE_PROSE = /^\s+(summary|userIntent|restorePlaybook):/m;

for (const entry of entries) {
  const text = fs.readFileSync(path.join(ENTRIES_DIR, entry.fileName), 'utf8');
  if (INLINE_PROSE.test(text)) {
    problems.push(
      `${entry.fileName} still carries summary/userIntent/restorePlaybook inline — move them to prose/${entry.fileName}, which ` +
        '`loadImprovementsProse()` reads lazily'
    );
  }
  if (!proseNumbers.has(entry.number)) {
    problems.push(`prose/${entry.fileName} is missing — every per-file entry needs a prose module beside it`);
  }
}
for (const module of proseModules) {
  // A prose module backs either a per-file entry or one entry of a frozen `registry-part-0N.ts`,
  // which is where the S3/S4 codemod puts the legacy prose.
  const owned = entries.some((entry) => entry.number === module.number) || frozenNumbers.has(module.number);
  if (!owned) {
    problems.push(`prose/${module.fileName} has no entry behind it — delete it or add the entry`);
  }
}

const index = renderIndex(entries);
const readme = renderReadme(entries);
const proseIndex = renderProseIndex(proseModules);
const proseReadme = renderProseReadme(proseModules);

if (problems.length > 0) {
  console.error(`[registry-entries] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

if (WRITE) {
  writeIfChanged(INDEX_FILE, index);
  writeIfChanged(README_FILE, readme);
  writeIfChanged(PROSE_INDEX_FILE, proseIndex);
  writeIfChanged(PROSE_README_FILE, proseReadme);
  console.log(`[registry-entries] ${entries.length} per-file entr${entries.length === 1 ? 'y' : 'ies'}.`);
  process.exit(0);
}

const drifted: string[] = [];
if (!fs.existsSync(INDEX_FILE) || fs.readFileSync(INDEX_FILE, 'utf8') !== index) drifted.push('index.ts');
if (!fs.existsSync(README_FILE) || fs.readFileSync(README_FILE, 'utf8') !== readme) drifted.push('README.md');
if (!fs.existsSync(PROSE_INDEX_FILE) || fs.readFileSync(PROSE_INDEX_FILE, 'utf8') !== proseIndex)
  drifted.push('prose/index.ts');
if (!fs.existsSync(PROSE_README_FILE) || fs.readFileSync(PROSE_README_FILE, 'utf8') !== proseReadme)
  drifted.push('prose/README.md');

if (drifted.length > 0) {
  console.error(
    `[registry-entries] FAIL — ${drifted.join(' and ')} out of date with the modules here. Run \`npm run regen:entries\`.`
  );
  process.exit(1);
}

console.log(`[registry-entries] PASS — ${entries.length} per-file entr${entries.length === 1 ? 'y' : 'ies'}, index and README current.`);
