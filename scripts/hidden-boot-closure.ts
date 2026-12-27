/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rules that decide whether a switched-off module still costs the first
 * paint. They are kept apart from the build so a test can run them against a tiny made-up build and
 * prove a hidden module with an eager import is reported.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of `verify-hidden-boot.ts`. The gate does the I/O — read `dist/assets`, read the
 * chunk → source map, read the allowlist — and this module does the deciding:
 *
 * 1. `readBootClosure` walks the entry chunk's **static** edges. A dynamic `import()` is lazy, so it
 *    adds no edge and its chunk is not boot; that is the difference the rule turns on.
 * 2. `belongsToModule` attributes one source module to a hidden id: its own folder, or the files the
 *    registry already declares it owns (stubbed panels, mounted panels, its lazy screen).
 * 3. `bootOffenders` collects every hidden module found in the closure, with the chunk's size.
 * 4. `bootExemptionReport` matches `scripts/hidden-boot-allowlist.json` entries to those offenders:
 *    a stale entry, a reasonless entry or an id that is not hidden is a problem, and every offender
 *    without an entry is unexplained, which is the failure.
 *
 * `src/domain/__tests__/verifyHiddenBoot.test.ts` drives all four on the fixture in
 * `scripts/fixtures/hidden-boot-eager/`: a hidden `judge` module whose screen is imported statically
 * from the entry chunk must come back as an offender with the boot-closure line naming it. That is
 * the defect the `all-content` hidden build found once; the fixture is what re-tests it.
 */

/** The plainest facts of one built asset: its file name, its text and its byte count. */
export interface BootAsset {
  /** File name inside `dist/assets`, e.g. `index-abc12345.js`. */
  readonly name: string;
  /** The built JavaScript, read as text so its static imports can be walked. */
  readonly source: string;
  /** Size on disk, in bytes. */
  readonly bytes: number;
}

/** One chunk the browser fetches before it can paint. */
export interface BootChunk {
  /** File name inside `dist/assets`. */
  readonly fileName: string;
  /** The chunk name without Vite's hash, e.g. `index`. */
  readonly name: string;
  /** Size on disk, in bytes. */
  readonly bytes: number;
  /** Source files the build put in this chunk, from the chunk → source map. */
  readonly modules: readonly string[];
}

/** The boot closure of one build: its entry chunk and every chunk reachable from it. */
export interface BootClosure {
  /** The entry chunk's file name, or `null` when no `index-*.js` is present. */
  readonly entry: string | null;
  /** Chunks in the closure, largest first. */
  readonly chunks: readonly BootChunk[];
  /** Sum of the closure's bytes. */
  readonly bytes: number;
}

/** One hidden module found in the boot closure: who owns it, and what it costs. */
export interface BootOffender {
  /** The hidden module id. */
  readonly module: string;
  /** The module that owns it, when it has one. */
  readonly owner: string | null;
  /** The boot chunk's name, without its hash. */
  readonly chunk: string;
  /** The whole chunk's size in KiB, rounded up. */
  readonly kiB: number;
  /** The source files in that chunk that belong to this module. */
  readonly modules: readonly string[];
}

/** An exemption as written in `scripts/hidden-boot-allowlist.json`. */
export interface BootExemption {
  readonly module: string;
  readonly chunk: string;
  readonly reason: string;
}

/** Static `import ... from './x.js'` and side-effect `import './x.js'`; a dynamic import is lazy. */
const STATIC_IMPORT_RE = /\bimport\s*(?:[\w*{}$\s,]+?\s*from\s*)?["'](\.\/[^"']+\.js)["']/g;

/** Vite's hash suffix: eight or more word characters after a dash. */
const HASH_SUFFIX_RE = /-[A-Za-z0-9_-]{8}\.js$/;

/** A short sentence, not a label, is the bar for an exemption's reason. */
const MIN_EXEMPTION_REASON = 40;

/** The chunk name without its hash: `index-abc12345.js` reads `index`. */
export function baseChunkName(file: string): string {
  return file.replace(HASH_SUFFIX_RE, '');
}

/** Bytes to whole KiB, rounded up, so a small chunk never reads as zero. */
export function toKiB(bytes: number): number {
  return Math.ceil(bytes / 1024);
}

/**
 * The asset file names one built chunk imports statically, in the order they appear.
 *
 * The `./` of the specifier is dropped, because a chunk is looked up by the file name the build
 * wrote beside it (`JudgeNotebookScreen-bbbb2222.js`), never by the path it was imported through.
 */
function staticImportNames(source: string): string[] {
  return [...source.matchAll(STATIC_IMPORT_RE)].map((match) => match[1].replace(/^\.\//, ''));
}

/**
 * Walks the static imports from the entry chunk.
 *
 * @param assets Every `dist/assets/*.js` file of one build
 * @param moduleMap Chunk → source files, from the build's chunk → source map
 * @returns The closure, largest chunk first, and its total bytes
 */
export function readBootClosure(
  assets: readonly BootAsset[],
  moduleMap: Readonly<Record<string, readonly string[]>>
): BootClosure {
  const byName = new Map(assets.map((asset) => [asset.name, asset]));
  const edges = new Map<string, readonly string[]>();
  for (const asset of assets) {
    edges.set(
      asset.name,
      staticImportNames(asset.source).filter((target) => byName.has(target))
    );
  }

  const entry = assets.find((asset) => baseChunkName(asset.name) === 'index')?.name ?? null;
  if (entry === null) return { entry: null, chunks: [], bytes: 0 };

  const boot = new Set<string>([entry]);
  const queue: string[] = [entry];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const next of edges.get(current) ?? []) {
      if (boot.has(next)) continue;
      boot.add(next);
      queue.push(next);
    }
  }

  const chunks = [...boot]
    .map((fileName) => ({
      fileName,
      name: baseChunkName(fileName),
      bytes: byName.get(fileName)?.bytes ?? 0,
      modules: moduleMap[`assets/${fileName}`] ?? [],
    }))
    .sort((a, b) => b.bytes - a.bytes);
  return { entry, chunks, bytes: chunks.reduce((sum, chunk) => sum + chunk.bytes, 0) };
}

/** Lower case, letters and digits only, so `e-legs` and `E_legs` answer as one word. */
function normalise(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Source and compiled module extensions, plus `.d.ts`, dropped before comparing module keys. */
const MODULE_EXTENSION_RE = /(?:\.d\.ts|\.tsx?|\.jsx?|\.mjs|\.cjs)$/;

/**
 * True when one source module belongs to a hidden id.
 *
 * A folder named for the module (`src/domain/genetics/`, `node_modules/@askkim/wool/`) is owned code
 * by construction. Otherwise the id owns only the files the registry declares it owns, so nothing
 * outside them can be claimed by the id without an exemption. Compiled package files carry `.js`
 * beside a `.d.ts`, so both strip to the same key as the declared module.
 *
 * @param modulePath Source path as the build map writes it, e.g. `src/components/JudgeNotebookScreen.tsx`
 * or `node_modules/@askkim/wool/dist/WoolHarvestPanel.js`
 * @param id The module id being asked about
 * @param ownedFiles Declared files per id, without their module extension
 */
function belongsToModule(
  modulePath: string,
  id: string,
  ownedFiles: ReadonlyMap<string, readonly string[]>
): boolean {
  const withoutExtension = modulePath.replace(MODULE_EXTENSION_RE, '');
  const folder = withoutExtension.split('/').slice(0, -1).map(normalise);
  if (folder.includes(normalise(id))) return true;
  return ownedFiles.get(id)?.includes(withoutExtension) ?? false;
}

/**
 * Every hidden module the boot closure holds.
 *
 * @param chunks The boot closure
 * @param hiddenIds The ids whose status is `hidden`, each child's own id folded in by the registry
 * @param ownedFiles Declared files per id
 * @param ownerOf The registry's owner for one id, `null` when it has none
 * @returns One offender per hidden module per chunk it appears in
 */
export function bootOffenders<Id extends string>(
  chunks: readonly BootChunk[],
  hiddenIds: readonly Id[],
  ownedFiles: ReadonlyMap<string, readonly string[]>,
  ownerOf: (id: Id) => string | null
): BootOffender[] {
  const offenders: BootOffender[] = [];
  for (const chunk of chunks) {
    const attributed = new Map<Id, string[]>();
    for (const modulePath of chunk.modules) {
      for (const id of hiddenIds) {
        if (!belongsToModule(modulePath, id, ownedFiles)) continue;
        const list = attributed.get(id) ?? [];
        list.push(modulePath);
        attributed.set(id, list);
      }
    }
    for (const [id, modules] of attributed) {
      offenders.push({
        module: id,
        owner: ownerOf(id),
        chunk: chunk.name,
        kiB: toKiB(chunk.bytes),
        modules: [...modules].sort(),
      });
    }
  }
  return offenders;
}

/** The exact line the gate prints for one offender; the test pins this wording. */
export function offenderLine(offender: BootOffender): string {
  const owner = offender.owner === null ? 'no owner' : `owner ${offender.owner}`;
  return `  - ${offender.module} (${owner}) puts ${offender.chunk} (${offender.kiB} KiB) into boot: ${offender.modules.join(', ')}`;
}

/** What the allowlist says about a build: the entries that are wrong, and the offenders they leave. */
export interface BootExemptionReport {
  /** Envelope problems: a stale entry, a reasonless entry, or an id that is not hidden. */
  readonly problems: readonly string[];
  /** Offenders no entry explains. Any entry here fails the gate. */
  readonly unexplained: readonly BootOffender[];
}

/**
 * Matches the allowlist to the build.
 *
 * @param offenders Hidden modules found in the boot closure
 * @param exemptions Entries from `scripts/hidden-boot-allowlist.json`, `[]` when the file is absent
 * @param hiddenIds The ids whose status is `hidden`
 * @returns Envelope problems and the offenders left unexplained
 */
export function bootExemptionReport(
  offenders: readonly BootOffender[],
  exemptions: readonly BootExemption[],
  hiddenIds: readonly string[]
): BootExemptionReport {
  const problems: string[] = [];
  const hidden: readonly string[] = hiddenIds;
  const used = new Set<number>();
  for (const exemption of exemptions) {
    const intent =
      `${exemption.module ?? ''}/${exemption.chunk ?? ''}`.trim() === '/'
        ? '(empty)'
        : `${exemption.module} in ${exemption.chunk}`;
    if (typeof exemption.reason !== 'string' || exemption.reason.trim().length < MIN_EXEMPTION_REASON) {
      problems.push(`${intent}: the reason must be a sentence, not a label.`);
    }
    if (typeof exemption.module !== 'string' || !hidden.includes(exemption.module)) {
      problems.push(`${intent}: "${String(exemption.module)}" is not a hidden module.`);
    }
    const match = offenders.findIndex(
      (offender) => offender.module === exemption.module && offender.chunk === exemption.chunk
    );
    if (match === -1) {
      problems.push(`${intent}: no such offender in this build. Remove the entry.`);
      continue;
    }
    used.add(match);
  }
  return {
    problems,
    unexplained: offenders.filter((_, index) => !used.has(index)),
  };
}
