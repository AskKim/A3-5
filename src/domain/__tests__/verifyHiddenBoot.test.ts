import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  bootExemptionReport,
  bootOffenders,
  offenderLine,
  readBootClosure,
  type BootAsset,
  type BootChunk,
  type BootExemption,
} from '../../../scripts/hidden-boot-closure';

/**
 * `npm run verify:hidden-boot` fails a hidden module that still costs the first paint. CI and the
 * gates build the all-active bundle, where nothing is hidden, so the rule is only ever exercised on a
 * hidden build — the `all-content` scenario found this defect once and nothing re-tested it.
 *
 * These cases drive the gate's own rules (`hidden-boot-closure.ts`) on the made-up build in
 * `scripts/fixtures/hidden-boot-eager/`: the entry chunk imports the judge screen **statically**, so
 * the closure holds a hidden module and the gate's boot-closure line must name it. The same fixture
 * with a lazy import must read clean, because that is the answer the gate asks a chat to give.
 */

const FIXTURE = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  '..',
  'scripts',
  'fixtures',
  'hidden-boot-eager'
);
/**
 * The fixture's two chunks are written here, not committed. `dist/` is ignored by `.gitignore`, so a
 * clean checkout had no `dist/assets` and this suite failed the deploy workflow's `bun run test`
 * (Deploy to GitHub Pages run 49439715549, tip `35b5afa0a`). They are the smallest build the gate can
 * read, and they are written into a temp directory, so a test run never touches the tree and no
 * build output is shipped in git.
 */
const ENTRY_FILE = 'index-aaaa1111.js';
const JUDGE_FILE = 'JudgeNotebookScreen-bbbb2222.js';
/** A side-effect import is the eager edge the gate must follow; `import()` would be lazy. */
const ENTRY_SOURCE = `import"./${JUDGE_FILE}";const boot=!0;export{boot};`;
const JUDGE_SOURCE = 'const judge=!0;export{judge};';

let ASSETS = '';

beforeAll(() => {
  ASSETS = fs.mkdtempSync(path.join(os.tmpdir(), 'hidden-boot-eager-'));
  fs.writeFileSync(path.join(ASSETS, ENTRY_FILE), ENTRY_SOURCE);
  fs.writeFileSync(path.join(ASSETS, JUDGE_FILE), JUDGE_SOURCE);
});

afterAll(() => {
  if (ASSETS) fs.rmSync(ASSETS, { recursive: true, force: true });
});

/** The hidden module the fixture's entry chunk pulls in, and the file the registry says it owns. */
const HIDDEN = ['judge'] as const;
const OWNED = new Map<string, readonly string[]>([
  ['judge', ['src/components/JudgeNotebookScreen']],
]);
const NO_OWNER = (): string | null => null;

function fixtureAssets(): BootAsset[] {
  return fs
    .readdirSync(ASSETS)
    .filter((name) => name.endsWith('.js'))
    .sort()
    .map((name) => ({
      name,
      source: fs.readFileSync(path.join(ASSETS, name), 'utf8'),
      bytes: fs.statSync(path.join(ASSETS, name)).size,
    }));
}

function fixtureModuleMap(): Record<string, readonly string[]> {
  return (JSON.parse(fs.readFileSync(path.join(FIXTURE, 'boot-map.json'), 'utf8')) as {
    chunks: Record<string, readonly string[]>;
  }).chunks;
}

/** One chunk of the fixture, so the lazy case can rewrite the entry without touching the disk. */
function withEntryImport(importLine: string): BootAsset[] {
  return fixtureAssets().map((asset) =>
    asset.name.startsWith('index-') ? { ...asset, source: `${importLine};const boot=!0;export{boot};` } : asset
  );
}

function offendersOf(assets: readonly BootAsset[]): BootChunk[] {
  return [...readBootClosure(assets, fixtureModuleMap()).chunks];
}

describe('verify:hidden-boot', () => {
  it('names a hidden module the entry chunk imports eagerly, with its chunk and size', () => {
    const closure = readBootClosure(fixtureAssets(), fixtureModuleMap());
    expect(closure.entry).toBe('index-aaaa1111.js');
    expect(closure.chunks).toHaveLength(2);

    const offenders = bootOffenders(
      offendersOf(fixtureAssets()),
      HIDDEN,
      OWNED,
      NO_OWNER
    );
    expect(offenders).toHaveLength(1);
    // The screen's own chunk is the one in boot, so that is the chunk the line names.
    expect(offenders[0]).toMatchObject({
      module: 'judge',
      chunk: 'JudgeNotebookScreen',
      modules: ['src/components/JudgeNotebookScreen.tsx'],
    });

    const line = offenderLine(offenders[0]);
    expect(line).toContain('judge (no owner) puts JudgeNotebookScreen (');
    expect(line).toContain('into boot: src/components/JudgeNotebookScreen.tsx');
  });

  it('fails the gate when no allowlist entry explains that module', () => {
    const offenders = bootOffenders(offendersOf(fixtureAssets()), HIDDEN, OWNED, NO_OWNER);
    const report = bootExemptionReport(offenders, [], HIDDEN);
    expect(report.problems).toEqual([]);
    expect(report.unexplained).toHaveLength(1);
    expect(report.unexplained[0].module).toBe('judge');
  });

  it('reads a lazy import as no cost: the same screen at the click is not boot', () => {
    const lazy = withEntryImport('const load=()=>import("./JudgeNotebookScreen-bbbb2222.js")');
    const closure = readBootClosure(lazy, fixtureModuleMap());
    expect(closure.chunks).toHaveLength(1);
    expect(bootOffenders(closure.chunks, HIDDEN, OWNED, NO_OWNER)).toEqual([]);
  });

  it('accepts a sentence as an exemption and fails a label, a stale entry or a non-hidden id', () => {
    const offenders = bootOffenders(offendersOf(fixtureAssets()), HIDDEN, OWNED, NO_OWNER);
    const reason =
      'The judge notebook is a shared primitive the herd screen reads; moving it is out of scope here.';
    const explained = bootExemptionReport(
      offenders,
      [{ module: 'judge', chunk: 'JudgeNotebookScreen', reason }],
      HIDDEN
    );
    expect(explained.problems).toEqual([]);
    expect(explained.unexplained).toEqual([]);

    const labelled = bootExemptionReport(
      offenders,
      [{ module: 'judge', chunk: 'JudgeNotebookScreen', reason: 'shared' } satisfies BootExemption],
      HIDDEN
    );
    expect(labelled.problems).toEqual([
      'judge in JudgeNotebookScreen: the reason must be a sentence, not a label.',
    ]);

    const stale = bootExemptionReport(
      offenders,
      [{ module: 'journal', chunk: 'JudgeNotebookScreen', reason }],
      HIDDEN
    );
    expect(stale.problems).toEqual([
      'journal in JudgeNotebookScreen: "journal" is not a hidden module.',
      'journal in JudgeNotebookScreen: no such offender in this build. Remove the entry.',
    ]);
    expect(stale.unexplained).toHaveLength(1);
  });
});
