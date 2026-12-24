/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the word "core" from coming back into our file names. The reusable
 * part of this app is the engine and its features; "core" belongs to a different, lean build.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `core` file-name policy (`src/domain/engineNamePolicy.ts`).
 *
 * The layer rename took the old core folder to `src/domain/` and named the reusable layer the
 * engine, now at `packages/engine/src/engine/`; five of our own paths still carried `core` afterwards — a workflow, the digest, three preflight
 * pages, two test suites and an importer — and each one was cleaned up once and could come back with
 * the next file cut from an old habit. The word is not a technical name here: it names a different,
 * lean build, so a file of ours that carries it sends a reader to the wrong thing.
 *
 * This module is the rule the engine-name check inside `npm run verify:naming` applies to every tracked path: a path whose own
 * name has `core` as a word is a failure unless it is one of the deliberate exemptions below.
 *
 * - `public/ocr/tesseract-core-simd-lstm.wasm.js` is the OCR library's own file name; renaming it
 *   breaks that library's loader, so it is not ours to rename.
 * - `packages/engine/src/engine/` and `packages/engine/src/features/` are the correct layer names and
 *   stay as they are.
 * - `docs/archive/` holds historical snapshots and is never rewritten.
 *
 * `core` is matched as a word, not as a substring: `score`, `encore` and `hardcore` pass, and a
 * camelCase name such as `pedigreeImportCore` is split into words so its `Core` still fails.
 */

/** Prefixes that may carry `core` because they are not ours to rename or are the right names. */
const CORE_NAME_ALLOW_PREFIXES: readonly string[] = [
  'docs/archive/',
  'src/engine/',
  'src/features/',
];

/**
 * Files whose own name carries `core` and must keep it: the OCR library's file (renaming it breaks
 * that loader), and the reusable triage workflow, which lives in `.github/workflows/` and is a
 * protected path — its rename is infrastructure work with its own PR and its own approval, so this
 * branch leaves it exactly as `main` has it instead of carrying it along with a data rename.
 */
export const CORE_NAME_ALLOW_FILES: readonly string[] = [
  'public/ocr/tesseract-core-simd-lstm.wasm.js',
  '.github/workflows/reusable-triage-core.yml',
];

/** Split one path segment into words at separators and camelCase boundaries. */
export const pathSegmentWords = (segment: string): string[] =>
  segment
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);

/** True when one path segment carries `core` as a whole word, in any letter case. */
export const segmentCarriesCoreWord = (segment: string): boolean =>
  pathSegmentWords(segment).some((word) => word.toLowerCase() === 'core');

/** True when a tracked path is exempt from the `core` file-name rule. */
export const isCoreNameExempt = (relativePath: string): boolean =>
  CORE_NAME_ALLOW_FILES.includes(relativePath) ||
  CORE_NAME_ALLOW_PREFIXES.some((prefix) => relativePath.startsWith(prefix));

/** Every tracked path that carries `core` as a word and is not exempt. */
export const findCoreNameHits = (relativePaths: readonly string[]): string[] =>
  relativePaths.filter(
    (relativePath) =>
      !isCoreNameExempt(relativePath) &&
      relativePath.split('/').some((segment) => segmentCarriesCoreWord(segment))
  );
