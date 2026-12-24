/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rules that catch a document promising something the tree does not have.
 * A page can name a file, a command, a link address or a whole screen that nothing in the code
 * provides; a reader has no way to know until they look. This half only reads text and the list of
 * what exists, so a test can prove it catches a lie and leaves a true sentence alone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure half of `npm run check:doc-claims` (`scripts/check-doc-claims.ts` walks the tree).
 *
 * Four claim shapes, each checked only when the text states the thing is there:
 *   - a file path (`docs/agent/X.md`, `scripts/x.ts`) — it must resolve from the file's folder, the
 *     repository root, or exist under that name anywhere;
 *   - `npm run <script>` — the script must be in `package.json`, by name or unique prefix (`npm run
 *     verify:off` runs `verify:offline-deep-links`, so that is a real command);
 *   - `?route=<name>` — the name must be one the app opens;
 *   - "the <Name> page/screen/tab/tool/panel" — the name must occur somewhere under `src/`.
 *
 * A sentence that says the thing is absent — "not in this tree", "does not exist", "planned",
 * "removed", "missing", "lives in an unmerged pull request" — is skipped: it is the correction, and
 * failing it would teach a writer to stop saying what is missing. A claim this layer cannot resolve
 * (a glob, a placeholder, a URL) is skipped too; a miss is cheaper than a false alarm.
 */

/** What a line claimed, so a reader knows how to check it themselves. */
export type ClaimKind = 'path' | 'script' | 'route' | 'page';

/** One promise the tree could not back. */
export interface Claim {
  file: string;
  line: number;
  kind: ClaimKind;
  /** The words as written, so a reader can find them in the line. */
  named: string;
  /** What is wrong, in one sentence. */
  why: string;
}

/** Everything a claim may be checked against; built once from the tree. */
export interface World {
  /** Every repository path, forward-slashed, relative to the root. */
  files: Set<string>;
  /** Every file name without its folders, for a path written with the wrong prefix. */
  baseNames: Set<string>;
  /** The `npm run` names `package.json` defines. */
  scripts: Set<string>;
  /** Every route name the app opens (`?route=` values and their slugs). */
  routeNames: Set<string>;
  /** All text under `src/`, normalized, so a page name can be found in the code that draws it. */
  srcText: string;
}

/**
 * The folders a documentation scan does not read as sources. `archive/` is here because archived
 * prose describes what used to be true, so it is history and never a promise about today.
 */
export const DOC_SOURCE_SKIP_DIRS: ReadonlySet<string> = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  'old',
  'import',
  'export',
  'upload',
  'archive',
  'sites',
  '.wrangler',
]);

/**
 * The folders a path claim may not see. An archived page is still a file a reader can open, so
 * `archive/` is dropped from the source list here: sharing that one list made a true claim to
 * `docs/archive/**` read as a file the tree does not have (2026-12-14).
 */
export const CLAIM_FILE_SKIP_DIRS: ReadonlySet<string> = new Set(
  [...DOC_SOURCE_SKIP_DIRS].filter((directory) => directory !== 'archive')
);

/** Lowercase, and every run of punctuation or space becomes one space. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * A line that says the thing is not there. "not in this tree", "does not exist", "missing",
 * "planned", "lives only in an unmerged pull request" — each is a correction, not a claim.
 */
const ABSENCE = new RegExp(
  [
    String.raw`\b(?:does not|doesn't|do not|don't|did not|didn't|is not|isn't|are not|aren't|was not|never)\b`,
    String.raw`\bno longer\b`,
    String.raw`\bnot (?:in|on|part of|shipped|landed|built|written|present|there|here|yet|a)\b`,
    String.raw`\b(?:missing|absent|removed|deleted|retired|superseded|unbuilt|unwritten|unmerged)\b`,
    String.raw`\b(?:planned|proposed|proposal|future|would|will|should|may|might|could)\b`,
    String.raw`\b(?:stale|outdated|fictional|imaginary|hypothetical)\b`,
    String.raw`\bpull requests?\b|\bPR #`,
    String.raw`\b(?:used to|once|formerly|no such|moved|moves|renamed|replaced|split|came from)\b`,
    String.raw`\b(?:gone|retired|dropped)\b`,
    // A sentence about what used to be true is history, not a promise about today.
    String.raw`\b(?:was|were|had been|has been)\b`,
    // A sentence that says there is no such thing is also a correction.
    String.raw`\bthere (?:is|are) no\b`,
    // A refused link lands on the first screen; that is a true remark about a screen that stays shut.
    String.raw`\blands? on\b`,
    // The same shape offered to another repository, or work a person has not written yet.
    String.raw`\b(?:target|other|another|template) repositor(?:y|ies)\b`,
    String.raw`\bwork order\b|\bcreation target\b|\bto be (?:written|built)\b|\bnot built\b`,
    String.raw`\bmust\b`,
    String.raw`\bto (?:build|be built|come)\b`,
  ].join('|'),
  'i'
);

/** A line that is clearly about something other than this tree (a glob, a template, a URL). */
const UNCHECKABLE = /[*<>{}$]|:\/\//;

/**
 * The folders a claim can be resolved against. A path outside them is an output or a scratch place
 * (`dist/sw.js`, `diagnostics/support-report.txt`, a `.cursor` rule) that the repo writes rather than
 * owns, so a missing one is not a lie about the tree. Anything else is skipped rather than guessed.
 */
const CHECKED_ROOTS = new Set([
  'docs',
  'src',
  'scripts',
  'public',
  'prompts',
  'android-wrapper',
  '.github',
]);

/** True when the path names a tree the repo keeps, so a missing one is a claim to check. */
export function checkablePath(token: string): boolean {
  const clean = token.replace(/^\.\//, '').replace(/^\/+/, '');
  if (!clean.includes('/')) return true;
  return CHECKED_ROOTS.has(clean.split('/')[0]);
}

export function saysAbsent(line: string): boolean {
  return ABSENCE.test(line);
}

/**
 * Names the text might use without meaning a claim: every route title, every module word, and the
 * handful of words that describe a screen in general. A single word from this list never fails.
 */
const GENERIC_PAGE_WORDS = new Set([
  'home',
  'app',
  'admin',
  'settings',
  'dashboard',
  'herd',
  'bench',
  'breeding',
  'growth',
  'pedigree',
  'reports',
  'economics',
  'journal',
  'memo',
  'species',
  'rabbits',
  'new',
  'edit',
  'view',
  'start',
  'getting',
  'quick',
  'storage',
  'build',
  'release',
  'the',
  'this',
  'that',
  'your',
  'our',
  'their',
  'his',
  'her',
  'it',
  'its',
]);

const PATH_TOKEN = /`([A-Za-z0-9_.][\w./-]*\.[a-z]{1,5})`/g;
const SCRIPT_TOKEN = /\bnpm run ([a-z][\w:-]*)/g;
const ROUTE_TOKEN = /\?route=([A-Za-z][\w-]*)/g;
const PAGE_TOKEN =
  /\b(?:[Tt]he|[Aa]n?|[Tt]his|[Tt]hat)\s+((?:[A-Z][\w&-]*)(?:\s+[A-Z][\w&-]*){0,3})\s+(page|screen|tab|panel|tool|view)\b/g;

/** A path written as a file with at least one folder, or one of the code names the repo owns. */
function looksLikePath(token: string): boolean {
  if (UNCHECKABLE.test(token)) return false;
  const clean = token.replace(/^\.\//, '').replace(/^\/+/, '');
  if (clean.includes('/')) return true;
  return /\.(?:ts|tsx|md)$/.test(clean) && /^(?:AGENTS|package|vite|README|GEMINI|tsconfig)$/.test(clean);
}

/** Resolves a path as written, from the citing file's folder, or by its file name alone. */
export function pathExists(world: World, file: string, token: string): boolean {
  const clean = token.replace(/^\.\//, '').replace(/^\/+/, '');
  if (world.files.has(clean)) return true;
  const directory = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '';
  const fromFile = directory ? `${directory}/${clean}` : clean;
  if (world.files.has(fromFile)) return true;
  if (directory) {
    // `X.md` beside this file may be written `./X.md`, and a page in `docs/agent` may name
    // `docs/agent/X.md` relative to the root; both are already covered above.
    return false;
  }
  return false;
}

/** `npm run` resolves a prefix, but only when exactly one script matches it. */
export function scriptExists(world: World, name: string): boolean {
  if (world.scripts.has(name)) return true;
  const prefixed = [...world.scripts].filter((script) => script.startsWith(name));
  return prefixed.length === 1;
}

export function routeExists(world: World, name: string): boolean {
  return world.routeNames.has(name);
}

/** A page name is backed when the code under `src/` mentions it at all. */
export function pageExists(world: World, name: string): boolean {
  const wanted = normalise(name);
  if (!wanted) return false;
  if (GENERIC_PAGE_WORDS.has(wanted) && !wanted.includes(' ')) return true;
  if (world.srcText.includes(wanted)) return true;
  // `Import / Export Hub` is written `Import & Export` in places; compare the words without the
  // joining symbol, which `normalise` already drops, and without a trailing qualifier word.
  const words = wanted.split(' ');
  const head = words.slice(0, 2).join(' ');
  return words.length > 1 && world.srcText.includes(head);
}

/**
 * A `?route=` mention only claims reachability when the line says the link opens, loads or goes
 * somewhere. "`?route=crm` lands on the dashboard" describes a refused link, which is a true
 * sentence about a screen the build will not open.
 */
const REACHABILITY = /\b(?:open|opens|opened|loads|load|goes|takes|arrives|starts|deep[- ]links?)\b/i;

/**
 * Every claim one line makes, in the order the line makes them. `context` is the paragraph or table
 * row the line sits in: a promise and its correction are often on different lines, so the absence
 * cues are read from both, while the finding still reports the line the name appears on.
 */
export function claimsOnLine(
  world: World,
  file: string,
  lineNumber: number,
  line: string,
  context = ''
): Claim[] {
  const text = line.replace(/\s+/g, ' ');
  const claims: Claim[] = [];
  const absent = saysAbsent(text) || (context !== '' && saysAbsent(context));
  if (absent) return claims;

  for (const match of text.matchAll(PATH_TOKEN)) {
    const named = match[1];
    if (!looksLikePath(named) || !checkablePath(named)) continue;
    // A plan is deleted in the run that finishes it, so citing one is a record, not a promise.
    if (named.replace(/^\.\//, '').startsWith('docs/plans/')) continue;
    const base = named.slice(named.lastIndexOf('/') + 1);
    if (world.baseNames.has(base)) continue;
    if (pathExists(world, file, named)) continue;
    claims.push({
      file,
      line: lineNumber,
      kind: 'path',
      named,
      why: `no file named \`${named}\` is in the tree`,
    });
  }

  for (const match of text.matchAll(SCRIPT_TOKEN)) {
    const named = match[1].replace(/[.:]+$/, '');
    if (!named || scriptExists(world, named)) continue;
    claims.push({
      file,
      line: lineNumber,
      kind: 'script',
      named,
      why: `\`package.json\` defines no script that \`npm run ${named}\` can resolve`,
    });
  }

  for (const match of text.matchAll(ROUTE_TOKEN)) {
    const named = match[1];
    if (!REACHABILITY.test(text) || routeExists(world, named)) continue;
    claims.push({
      file,
      line: lineNumber,
      kind: 'route',
      named,
      why: `\`?route=${named}\` is not a route name the app opens`,
    });
  }

  for (const match of text.matchAll(PAGE_TOKEN)) {
    const named = match[1].trim();
    const kind = match[2].toLowerCase();
    if (pageExists(world, named)) continue;
    claims.push({
      file,
      line: lineNumber,
      kind: 'page',
      named: `${named} ${kind}`,
      why: `nothing under \`src/\` mentions "${named}", so no ${kind} by that name exists`,
    });
  }

  return claims;
}

/** One line per claim, in the shape a reader can act on. */
export function renderClaim(claim: Claim): string {
  return `${claim.file}:${claim.line} — ${claim.kind} claim "${claim.named}": ${claim.why}`;
}

/** The pass and fail lines, so the wording lives beside the rules. */
export function summary(
  claims: Claim[],
  scanned: number
): { ok: boolean; line: string } {
  if (claims.length === 0) {
    return {
      ok: true,
      line: `PASS — ${scanned} source(s) read, and every path, \`npm run\` name, \`?route=\` value and page a sentence claims is backed by the tree`,
    };
  }
  return {
    ok: false,
    line: `FAIL — ${claims.length} claim(s) in ${scanned} source(s) name something the tree does not have`,
  };
}
