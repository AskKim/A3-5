/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ten rule files used to repeat the same rules by hand, and the repeats drifted,
 * and the two big ones outgrew what Antigravity (24,000 B) and Freebuff (32 KiB) read before they cut
 * a file off in silence. This command writes every platform's rule file from two small sources — the
 * engine digest and one short per-platform page — so a rule is edited once and the copies cannot drift.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run regen:agent-config` — render the generated platform primers.
 *
 * Modes: `--write` (default) rewrites drifted files; `--check` writes nothing and exits 1 naming each
 * drifted file. Two primer shapes, each opening with the GENERATED marker:
 *   - delta-only (`GEMINI.md`, `FREEBUFF.md`, `.cursor/rules/project.mdc`): the platform already
 *     auto-loads `AGENTS.md`, so the file is a canonical pointer plus the platform delta only;
 *   - digest + delta (`CLAUDE.md`, Copilot, Windsurf, Cline, both Roo files): the platform does not
 *     load `AGENTS.md`, so the file is a pointer, `docs/agent/rules/ENGINE_DIGEST.md` and the delta, and must
 *     stay below `DIGEST_PRIMER_CAP_BYTES` (Windsurf's tightest cap) by its reserve.
 * A delta or digest page writes its `.md` links the way GitHub resolves them from its own folder; a
 * primer sits at a different depth (`GEMINI.md` at the root, `.roo/rules/project.md` two down), so
 * `relink` resolves every embedded link against the source folder and re-expresses it against the
 * primer's. Source pages link correctly on GitHub, primers link correctly where they are read.
 * It also rewrites the byte table between `<!-- BEGIN:AGENT_SIZES -->` and `<!-- END:AGENT_SIZES -->`
 * in `docs/agent/rules/AGENT_READING_MAP.md`, re-measures every skip-table figure that page carries, writes
 * the row a listed ledger lacks and drops the stale row a renamed one leaves,
 * re-measures every file size in `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` (its two tables, the totals
 * and the route sentences, writing the row for a scoped rule file the page lacks and dropping the
 * stale row a renamed one leaves), and fails when
 * `AGENTS.md` exceeds 24,000 B, the engine digest enters the
 * reserve under its own budget, or a digest primer enters the reserve under its cap.
 *
 * `verify:agent-config` imports `renderAll` to prove each primer is exactly what this renders.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSkipTableRow, rewriteSkipTableRow } from './lib/skip-table';

/** Antigravity truncates an auto-loaded rule file at this many raw UTF-8 bytes. */
export const AGENTS_CAP_BYTES = 24_000;
/** The digest every non-`AGENTS.md` primer embeds. */
export const DIGEST_CAP_BYTES = 2_500;

/**
 * Reserve kept below that budget, for the same reason the primers hold one below 6,000 B: the cap
 * alone fails too late. This file has already lived at the edge — it was created at 2,474 B and pushed
 * to 2,494 B, 6 B under the cap, then had to be cut 266 B over three commits. It grows one bullet at a
 * time, and its ten bullets run 90-511 B with a median near 200 B, so one median bullet is held back:
 * at 2,228 B the file keeps 72 B of usable room, and the gate speaks on the next bullet while a
 * bullet can still be trimmed.
 */
export const DIGEST_HEADROOM_BYTES = 200;
/** Windsurf's tightest per-file cap; every digest + delta primer must fit under it. */
export const DIGEST_PRIMER_CAP_BYTES = 6_000;

/**
 * Reserve kept below that cap, for the same reason `AGENTS_HEADROOM_BYTES` holds `AGENTS.md` below
 * 24,000 B: the cap alone fails too late. Measured over the last 40 commits, one rule edit moved
 * `.windsurfrules` by up to 574 B, so a primer accepted at 5,900 B is one ordinary paragraph from a
 * silent truncation; and these files have lived at the edge before — `CLAUDE.md` sat at 6,446 B and
 * was cut by 3,305 B in a single commit when the cap finally bit. One edit plus slack is held back,
 * so the gate speaks while the delta can still be trimmed.
 */
export const DIGEST_PRIMER_HEADROOM_BYTES = 1_024;

export const DIGEST_PATH = 'docs/agent/rules/ENGINE_DIGEST.md';
export const READING_MAP_PATH = 'docs/agent/rules/AGENT_READING_MAP.md';
export const SIZES_BEGIN = '<!-- BEGIN:AGENT_SIZES -->';
export const SIZES_END = '<!-- END:AGENT_SIZES -->';

/**
 * The reading map's skip table budgets these three renders by their byte size. `post-git-merge.sh`
 * rebuilds all three, so their figures are the first thing a merge moves; `verify:agent-config`
 * checks exactly these rows. The render is not limited to them — `rewriteSkipRows` measures every row
 * the page resolves and writes the row, with the advice beside it, for one of these the page does not
 * list, so adding or renaming a ledger here is the one edit its row needs.
 */
export const SKIP_TABLE_LEDGERS: readonly { path: string; advice: string }[] = [
  { path: 'MODULES.md', advice: '`npm run list:modules`' },
  { path: 'EXTRACTION_INVENTORY.md', advice: 'grep the file path you care about' },
  {
    path: 'KNOWLEDGE_BASE.md',
    advice: '`rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward',
  },
];

/** The survey page whose two size tables, totals and route sentences are measured, not remembered. */
export const FINDINGS_PATH = 'docs/agent/rules/PLATFORM_RULES_FINDINGS.md';

/** The ten full-rule primers the findings table budgets; `AGENTS.md` first, then every generated one. */
export const FINDINGS_PRIMERS = [
  'AGENTS.md',
  'GEMINI.md',
  'FREEBUFF.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md',
  '.roorules',
  '.roo/rules/project.md',
  '.clinerules',
  '.cursor/rules/project.mdc',
  '.windsurfrules',
] as const;

/**
 * Path-scoped rule files carry one directory's subset of the rules. The findings page measures them
 * and `verify:agent-config` checks each names the `AGENTS.md` section that binds it, so the list — and
 * the needle that makes that check mean something — lives here, once, and both read it. A fifth scoped
 * file added here is measured on the survey page by `FINDINGS_SCOPED` and checked by the gate without
 * a second edit: the render writes its row, and drops the stale row a renamed file leaves while keeping
 * a row whose file still exists.
 */
export const SCOPED_RULES: readonly { path: string; platform: string; needles: readonly string[] }[] = [
  {
    path: '.cursor/rules/engine-and-features.mdc',
    platform: 'Cursor (engine / features / utils)',
    needles: ['**Canonical source:** `AGENTS.md` §3'],
  },
  {
    path: '.cursor/rules/android-wrapper.mdc',
    platform: 'Cursor (android wrapper)',
    needles: ['**Canonical source:** `AGENTS.md` §2'],
  },
  {
    path: '.github/instructions/engine-and-features.instructions.md',
    platform: 'Copilot (engine / features / utils)',
    needles: ['**Canonical source:** `AGENTS.md` §3'],
  },
  {
    path: '.github/instructions/android-wrapper.instructions.md',
    platform: 'Copilot (android wrapper)',
    needles: ['**Canonical source:** `AGENTS.md` §2'],
  },
];

/** The path-scoped rule files the findings page counts apart from the primers, from that same list. */
export const FINDINGS_SCOPED = SCOPED_RULES.map((rule) => rule.path);

/** Words the survey page uses for small counts; past these the render reports instead of guessing. */
const COUNT_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];

export interface PrimerSpec {
  /** Repo-relative path of the generated file. */
  path: string;
  /** Platform name shown in the file. */
  platform: string;
  /** `docs/agent/platforms/<source>.md` holds the delta. */
  source: string;
  shape: 'delta' | 'digest';
  /** H1 under the marker; omitted when the file format starts with frontmatter. */
  title?: string;
  /** Frontmatter written before the marker, for formats that require it first. */
  frontmatter?: string;
  /** Platforms that load this file on their own. */
  loadedBy: string;
  /** Opening paragraph a delta primer uses instead of the shared load-and-follow line. */
  opener?: string;
}

export const AGENT_PRIMERS: readonly PrimerSpec[] = [
  { path: 'GEMINI.md', platform: 'Gemini / AI Studio / Antigravity', source: 'gemini', shape: 'delta', title: 'Project & Work Order Rules', loadedBy: 'Gemini / AI Studio / Antigravity' },
  {
    path: 'FREEBUFF.md',
    platform: 'Freebuff',
    source: 'freebuff',
    shape: 'delta',
    title: 'Freebuff runner rules',
    loadedBy: 'Freebuff (reached from the pointer in `AGENTS.md` §1, not auto-loaded)',
    opener:
      '**Canonical source:** `AGENTS.md`, which this platform loads on its own; this file adds only the Freebuff delta, and when it and `AGENTS.md` disagree, `AGENTS.md` wins and this file is wrong.',
  },
  {
    path: '.cursor/rules/project.mdc',
    platform: 'Cursor',
    source: 'cursor',
    shape: 'delta',
    frontmatter: '---\ndescription: Canonical project rules, architecture boundaries, and work-order workflow\nalwaysApply: true\n---\n',
    loadedBy: 'Cursor',
  },
  { path: 'CLAUDE.md', platform: 'Claude Code', source: 'claude', shape: 'digest', title: 'Claude Code rules', loadedBy: 'Claude Code' },
  { path: '.github/copilot-instructions.md', platform: 'GitHub Copilot', source: 'copilot', shape: 'digest', title: 'GitHub Copilot rules', loadedBy: 'GitHub Copilot' },
  { path: '.windsurfrules', platform: 'Windsurf', source: 'windsurf', shape: 'digest', title: 'Windsurf rules', loadedBy: 'Windsurf' },
  { path: '.clinerules', platform: 'Cline', source: 'cline', shape: 'digest', title: 'Cline rules', loadedBy: 'Cline' },
  { path: '.roorules', platform: 'Roo Code', source: 'roo', shape: 'digest', title: 'Roo Code rules', loadedBy: 'Roo Code (older releases)' },
  { path: '.roo/rules/project.md', platform: 'Roo Code', source: 'roo', shape: 'digest', title: 'Roo Code rules', loadedBy: 'Roo Code (current releases; byte-identical twin)' },
];

export interface Rendered {
  files: Map<string, string>;
  problems: string[];
}

const marker = (source: string): string =>
  `<!-- GENERATED by npm run regen:agent-config — edit AGENTS.md or docs/agent/platforms/${source}.md, never this file -->`;

const byteLength = (text: string): number => Buffer.byteLength(text, 'utf8');
const fmt = (n: number): string => n.toLocaleString('en-US');

/** The text after the `## PART 2 — FOR AI / DEVELOPERS` heading: the only part a primer embeds. */
export function partTwo(markdown: string): string {
  const match = /^#{2,3} PART 2 — FOR AI \/ DEVELOPERS[^\n]*\n/m.exec(markdown);
  if (match === null) return markdown.trim();
  return markdown.slice(match.index + match[0].length).trim();
}

/**
 * Re-point the repo-relative `.md` links in `markdown` from `fromDir` to `toDir`, so text written
 * for one folder stays clickable in a primer at another depth. Absolute URLs and anchors are left
 * alone; a link that does not end in `.md` is not a repo page and is not touched.
 */
export function relink(markdown: string, fromDir: string, toDir: string): string {
  return markdown.replace(
    /\]\(([^()\s#]+\.md)(#[^()\s]*)?\)/g,
    (whole: string, target: string, hash: string | undefined): string => {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return whole;
      const repoPath = path.posix.normalize(path.posix.join(fromDir, target));
      const relative = path.posix.relative(toDir === '' ? '.' : toDir, repoPath);
      return `](${relative}${hash ?? ''})`;
    }
  );
}

export function renderPrimer(spec: PrimerSpec, digest: string, delta: string): string {
  const parts: string[] = [];
  if (spec.frontmatter !== undefined) parts.push(spec.frontmatter.trimEnd());
  parts.push(marker(spec.source));
  if (spec.title !== undefined) parts.push(`# ${spec.title}`);
  if (spec.shape === 'delta') {
    parts.push(
      spec.opener ??
        `Before reading code, answering questions, or proposing edits, run \`npm run rules:load\` and follow all binding rules in \`AGENTS.md\`, \`GEMINI.md\` and \`prompts/master_system_prompt.md\`. **Canonical source:** \`AGENTS.md\`, which this platform loads on its own; this file adds only the ${spec.platform} delta, and when it and \`AGENTS.md\` disagree, \`AGENTS.md\` wins and this file is wrong.`,
      delta
    );
  } else {
    parts.push(
      'Before reading code, answering questions, or proposing edits, read and strictly follow all binding rules in `prompts/master_system_prompt.md`, `GEMINI.md`, and `AGENTS.md`.',
      `**Canonical source:** \`AGENTS.md\`. This file is generated from the engine digest (\`${DIGEST_PATH}\`) plus the ${spec.platform} delta (\`docs/agent/platforms/${spec.source}.md\`). When it and \`AGENTS.md\` disagree, \`AGENTS.md\` wins and this file is wrong.`,
      `## Engine digest\n\n${digest}`,
      `## ${spec.platform} delta\n\n${delta}`
    );
  }
  return `${parts.join('\n\n')}\n`;
}

const readText = (root: string, rel: string): string | undefined => {
  try {
    return fs.readFileSync(path.join(root, rel), 'utf8');
  } catch {
    // Missing or unreadable source/target file is handled as undefined by callers (renderAll / driftedFiles).
    return undefined;
  }
};

/** Measured bytes of `rel`: the render this pass wrote when there is one, else the file on disk. */
function measuredSize(root: string, files: Map<string, string>, rel: string): number | undefined {
  const rendered = files.get(rel);
  if (rendered !== undefined) return byteLength(rendered);
  const text = readText(root, rel);
  return text === undefined ? undefined : byteLength(text);
}

/**
 * Re-measure every skip-table figure the page can resolve, not only the ledger names it lists today.
 * Each row keeps its prose and gets the measured byte count from the render this pass is holding
 * (`files`) or, for a file this run does not write, from disk — so a ledger added to the table later,
 * or a page renamed and re-pointed, is measured by the same pass instead of going stale until a gate
 * refuses the next landing. A ledger in `SKIP_TABLE_LEDGERS` with no row gets one written, measured,
 * with that spec's advice as its last cell, so adding a ledger stays a one-edit change; a skip row
 * whose path is neither rendered nor on disk is dropped, so renaming one there takes its old row
 * with it instead of leaving a pointer at a file that no longer exists. Every row that still
 * resolves is kept exactly as it was. A sizes-table row such as
 * `| \`FREEBUFF.md\` | Freebuff delta only | 7,279 |` has prose in the figure's column, so it never
 * matches and its own render keeps ownership of that table.
 */
export function rewriteSkipRows(
  map: string,
  root: string,
  files: Map<string, string>,
  ledgers: readonly { path: string; advice: string }[] = SKIP_TABLE_LEDGERS
): { text: string; problems: string[] } {
  const problems: string[] = [];
  let text = map
    .split('\n')
    .map((line) => {
      const row = parseSkipTableRow(line);
      if (row === null) return line;
      const bytes = measuredSize(root, files, row.path);
      return bytes === undefined ? line : rewriteSkipTableRow(line, bytes);
    })
    .join('\n');

  // A skip row whose file is neither on disk nor in this pass's renders is a stale pointer — the old
  // row of a ledger renamed in `SKIP_TABLE_LEDGERS` is exactly that. Drop it, so the rename is one
  // edit; a row whose path still resolves is left exactly as it was.
  text = text
    .split('\n')
    .filter((line) => {
      const row = parseSkipTableRow(line);
      return row === null || measuredSize(root, files, row.path) !== undefined;
    })
    .join('\n');

  // A required ledger the page does not name gets its row written from the spec, not refused: the
  // spec is the one edit, and the row arrives measured beside the others.
  const hasRow = (rel: string): boolean =>
    text.split('\n').some((line) => parseSkipTableRow(line)?.path === rel);
  const added: string[] = [];
  for (const ledger of ledgers) {
    if (hasRow(ledger.path)) continue;
    const bytes = measuredSize(root, files, ledger.path);
    if (bytes === undefined) continue;
    added.push(`| \`${ledger.path}\` | ${fmt(bytes)} | ${ledger.advice} |`);
  }
  if (added.length > 0) {
    const lines = text.split('\n');
    const headerAt = lines.indexOf('| File | Bytes | Ask it this way instead |');
    if (headerAt === -1) {
      problems.push(`${READING_MAP_PATH} — the skip table header is gone, so a missing ledger row cannot be written`);
    } else {
      let lastRow = headerAt + 1;
      while (lines[lastRow + 1]?.startsWith('|')) lastRow += 1;
      lines.splice(lastRow + 1, 0, ...added);
      text = lines.join('\n');
    }
  }
  return { text, problems };
}

/**
 * Re-measure `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`. Its prose is hand-written and stays that way,
 * but every file size it states is a measurement of this tree: the two tables' cells, the totals,
 * the master-prompt and route figures, and the sentences that describe `AGENTS.md`'s current size.
 * Each sentence anchor is required — when an edit moves the wording so a figure can no longer be
 * found, this reports a problem instead of leaving a stale number behind. A scoped rule file the
 * page does not yet list gets its row written from `SCOPED_RULES` — measured, with the platform as
 * its "Read by" cell — so adding one stays a one-edit change; a path-scoped row whose file is gone is
 * dropped, so renaming one takes its old row with it, while a row that still resolves is kept even
 * when the spec no longer lists it. Dated records on the page (the restructure's before/after table,
 * the run tables) are deliberately not matched.
 */
export function rewriteFindingsSizes(
  page: string,
  root: string,
  files: Map<string, string>,
  scoped: readonly { path: string; platform: string; needles: readonly string[] }[] = SCOPED_RULES
): { text: string; problems: string[] } {
  const problems: string[] = [];
  let out = page;
  const need = (rel: string): number => {
    const bytes = measuredSize(root, files, rel);
    if (bytes === undefined) {
      problems.push(`${FINDINGS_PATH} names \`${rel}\`, which is not in the tree`);
      return 0;
    }
    return bytes;
  };
  const each = (pattern: RegExp, compute: () => string, label: string): void => {
    if (!pattern.test(out)) {
      problems.push(
        `${FINDINGS_PATH} — the ${label} no longer matches, so its figure cannot be re-measured; restore the wording or drop the measurement`
      );
      return;
    }
    out = out.replace(pattern, () => compute());
  };

  const scopedPaths = scoped.map((rule) => rule.path);
  const sizes = new Map<string, number>();
  for (const rel of [...FINDINGS_PRIMERS, ...scopedPaths]) sizes.set(rel, need(rel));
  const primerTotal = FINDINGS_PRIMERS.reduce((sum, rel) => sum + (sizes.get(rel) ?? 0), 0);
  const scopedTotal = scopedPaths.reduce((sum, rel) => sum + (sizes.get(rel) ?? 0), 0);
  const totalFiles = FINDINGS_PRIMERS.length + scoped.length;
  const scopedWord = COUNT_WORDS[scoped.length];
  const totalWord = COUNT_WORDS[totalFiles];
  if (scopedWord === undefined || totalWord === undefined) {
    problems.push(
      `${FINDINGS_PATH} — ${totalFiles} instruction files has no word in the renderer's count table; extend COUNT_WORDS or write the sentence by hand`
    );
  }
  const agents = sizes.get('AGENTS.md') ?? 0;
  const gemini = sizes.get('GEMINI.md') ?? 0;
  const freebuff = sizes.get('FREEBUFF.md') ?? 0;
  const master = need('prompts/master_system_prompt.md');
  const route = agents + gemini + master;
  const agentsChars = (readText(root, 'AGENTS.md') ?? '').length;

  const rowPattern = (rel: string): RegExp =>
    new RegExp(`^(\\| \`${rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\` \\| )\\d[\\d,]*( \\|)`, 'm');
  for (const rel of FINDINGS_PRIMERS) {
    const row = rowPattern(rel);
    if (!row.test(out)) {
      problems.push(`${FINDINGS_PATH} — the primer table has no row for \`${rel}\``);
      continue;
    }
    out = out.replace(row, (_match, head: string, tail: string) => `${head}${fmt(sizes.get(rel) ?? 0)}${tail}`);
  }
  // A path-scoped row whose file is gone is the old row of a renamed scoped rule file: drop it, so
  // the rename in `SCOPED_RULES` is one edit. A row whose file still resolves is kept even when the
  // spec no longer lists it, so a hand-added row is not swept away; the primer table above owns its
  // own rows and is never filtered here.
  {
    const lines = out.split('\n');
    const headerAt = lines.indexOf('| Path-scoped rule file | Bytes | Read by |');
    if (headerAt !== -1) {
      let lastRow = headerAt + 1;
      while (lines[lastRow + 1]?.startsWith('|')) lastRow += 1;
      for (let at = lastRow; at > headerAt; at -= 1) {
        const rel = /^\|\s*`([^`]+)`\s*\|/.exec(lines[at] ?? '')?.[1];
        if (
          rel !== undefined &&
          !scopedPaths.includes(rel) &&
          measuredSize(root, files, rel) === undefined
        ) {
          lines.splice(at, 1);
        }
      }
      out = lines.join('\n');
    }
  }

  // A scoped rule file the page does not list is written, not refused: `SCOPED_RULES` is the one
  // edit, and the row arrives measured beside the others. Its "Read by" cell states the platform
  // from that spec, so the prose can be refined by hand without moving the figure.
  const added: string[] = [];
  for (const rule of scoped) {
    const row = rowPattern(rule.path);
    if (row.test(out)) {
      out = out.replace(row, (_match, head: string, tail: string) => `${head}${fmt(sizes.get(rule.path) ?? 0)}${tail}`);
    } else {
      added.push(`| \`${rule.path}\` | ${fmt(sizes.get(rule.path) ?? 0)} | ${rule.platform} |`);
    }
  }
  if (added.length > 0) {
    const lines = out.split('\n');
    const headerAt = lines.indexOf('| Path-scoped rule file | Bytes | Read by |');
    if (headerAt === -1) {
      problems.push(`${FINDINGS_PATH} — the path-scoped table header is gone, so a scoped file cannot be measured`);
    } else {
      let lastRow = headerAt + 1;
      while (lines[lastRow + 1]?.startsWith('|')) lastRow += 1;
      lines.splice(lastRow + 1, 0, ...added);
      out = lines.join('\n');
    }
  }

  each(/Ten primers, \*\*[\d,]+ bytes\*\* in total\./, () => `Ten primers, **${fmt(primerTotal)} bytes** in total.`, 'ten-primer total');
  each(
    /counted apart\. \*\*[\d,]+ bytes\*\*, which makes \*\*[\d,]+ bytes across [a-z]+/,
    () => `counted apart. **${fmt(scopedTotal)} bytes**, which makes **${fmt(primerTotal + scopedTotal)} bytes across ${totalWord ?? 'fourteen'}`,
    'path-scoped total'
  );
  each(
    /[A-Z][a-z]+ more files are path-scoped/,
    () => `${(scopedWord ?? 'four').replace(/^./, (c) => c.toUpperCase())} more files are path-scoped`,
    'scoped-file count'
  );
  each(
    /instruction files\s+means [a-z]+\./,
    () => `instruction files\nmeans ${totalWord ?? 'fourteen'}.`,
    'instruction-file count'
  );
  each(
    /\`prompts\/master_system_prompt\.md\` \([\d,]+ bytes\) is binding/,
    () => `\`prompts/master_system_prompt.md\` (${fmt(master)} bytes) is binding`,
    'master-prompt size'
  );
  each(/that prompt = \*\*[\d,]+ bytes\*\*/, () => `that prompt = **${fmt(route)} bytes**`, 'three-file route');
  each(
    /\`FREEBUFF\.md\` spends \*\*[\d,]+ bytes\*\*/,
    () => `\`FREEBUFF.md\` spends **${fmt(route + freebuff)} bytes**`,
    'Freebuff route'
  );
  each(
    /restructure \`AGENTS\.md\` is \*\*[\d,]+ bytes\*\* — under both measured caps for the first time,\s+with [\d,]+ bytes of headroom on the tighter one\./,
    () =>
      `restructure \`AGENTS.md\` is **${fmt(agents)} bytes** — under both measured caps for the first time,\n   with ${fmt(AGENTS_CAP_BYTES - agents)} bytes of headroom on the tighter one.`,
    'AGENTS.md current size'
  );
  each(
    /file cap with [\d,]+ B to spare, and \`AGENTS\.md\` \+ \`GEMINI\.md\` = [\d,]+ B,/,
    () => `file cap with ${fmt(AGENTS_CAP_BYTES - agents)} B to spare, and \`AGENTS.md\` + \`GEMINI.md\` = ${fmt(agents + gemini)} B,`,
    'restructure consequence pair'
  );
  each(
    /\| No — the file is [\d,]+ B, and with \`GEMINI\.md\` the pair is [\d,]+ B,/,
    () => `| No — the file is ${fmt(agents)} B, and with \`GEMINI.md\` the pair is ${fmt(agents + gemini)} B,`,
    'cut-today row'
  );
  each(
    /\([\d,]+ B since the restructure, so this one is clear today\)/,
    () => `(${fmt(agents)} B since the restructure, so this one is clear today)`,
    'Freebuff 32 KiB check'
  );
  each(
    /returns all [\d,]+ bytes, so a session can quote any part of it — whether the injection carried it all cannot be seen, though at [\d,]+ B against a 32 KiB default/,
    () =>
      `returns all ${fmt(agents)} bytes, so a session can quote any part of it — whether the injection carried it all cannot be seen, though at ${fmt(agents)} B against a 32 KiB default`,
    'Freebuff truncation answer'
  );
  each(
    /\`AGENTS\.md\` is [\d,]+ B, so the gate stays green\./,
    () => `\`AGENTS.md\` is ${fmt(agents)} B, so the gate stays green.`,
    'constant-move note'
  );
  each(
    /\`AGENTS\.md\` is [\d,]+ bytes but [\d,]+ characters/,
    () => `\`AGENTS.md\` is ${fmt(agents)} bytes but ${fmt(agentsChars)} characters`,
    'byte-versus-character note'
  );
  return { text: out, problems };
}

function sizesBlock(root: string, files: Map<string, string>): string {
  const size = (rel: string): number => measuredSize(root, files, rel) ?? 0;
  const agents = size('AGENTS.md');
  const gemini = size('GEMINI.md');
  const master = size('prompts/master_system_prompt.md');
  const rows: [string, string, number][] = [
    ['[`AGENTS.md`](../../../AGENTS.md)', `Canonical rules; auto-loaded (cap ${fmt(AGENTS_CAP_BYTES)} B)`, agents],
    ['[`prompts/master_system_prompt.md`](../../../prompts/master_system_prompt.md)', 'Binding on every platform', master],
    ['[`GEMINI.md`](../../../GEMINI.md)', 'Generated delta: work-order-protocol pointer and Gemini notes', gemini],
    ...AGENT_PRIMERS.filter((c) => c.path !== 'GEMINI.md').map((c): [string, string, number] => [
      `\`${c.path}\``,
      `${c.loadedBy}; generated ${c.shape === 'delta' ? 'delta only' : 'digest + delta'}`,
      size(c.path),
    ]),
    ['Aider `read:` list', 'Both rule files together', agents + gemini],
  ];
  const lines = [
    '| File | Read by | Bytes |',
    '| --- | --- | --- |',
    ...rows.map(([file, who, bytes]) => `| ${file} | ${who} | ${fmt(bytes)} |`),
    '',
    `The per-request cost of the three-file route (\`AGENTS.md\` + \`GEMINI.md\` + \`prompts/master_system_prompt.md\`) is **${fmt(agents + gemini + master)} B**; \`AGENTS.md\` alone must stay under ${fmt(AGENTS_CAP_BYTES)} B.`,
  ];
  return lines.join('\n');
}

/** Render every generated file from the sources under `root`; `problems` are budget or source failures. */
export function renderAll(root: string): Rendered {
  const files = new Map<string, string>();
  const problems: string[] = [];

  const agents = readText(root, 'AGENTS.md');
  if (agents === undefined) problems.push('AGENTS.md is missing');
  else if (byteLength(agents) > AGENTS_CAP_BYTES) {
    problems.push(
      `AGENTS.md is ${fmt(byteLength(agents))} B, over Antigravity's ${fmt(AGENTS_CAP_BYTES)} B cap — move detail into docs/ behind a pointer`
    );
  }

  const digestSource = readText(root, DIGEST_PATH);
  if (digestSource === undefined) problems.push(`${DIGEST_PATH} is missing`);
  else if (byteLength(digestSource) > DIGEST_CAP_BYTES) {
    problems.push(`${DIGEST_PATH} is ${fmt(byteLength(digestSource))} B, over its ${fmt(DIGEST_CAP_BYTES)} B budget`);
  } else if (byteLength(digestSource) > DIGEST_CAP_BYTES - DIGEST_HEADROOM_BYTES) {
    const left = DIGEST_CAP_BYTES - byteLength(digestSource);
    problems.push(
      `${DIGEST_PATH} is ${fmt(byteLength(digestSource))} B, inside the last ${fmt(DIGEST_HEADROOM_BYTES)} B of its ${fmt(DIGEST_CAP_BYTES)} B budget (${fmt(left)} B left) — trim a bullet in ${DIGEST_PATH} before the next rule edit breaches the cap`
    );
  }
  const digest = partTwo(digestSource ?? '');

  for (const spec of AGENT_PRIMERS) {
    const source = readText(root, `docs/agent/platforms/${spec.source}.md`);
    if (source === undefined) {
      problems.push(`docs/agent/platforms/${spec.source}.md is missing (${spec.platform} has no delta)`);
      continue;
    }
    const primerDir = path.posix.dirname(spec.path);
    const out = renderPrimer(
      spec,
      relink(digest, path.posix.dirname(DIGEST_PATH), primerDir),
      relink(partTwo(source), 'docs/agent/platforms', primerDir)
    );
    files.set(spec.path, out);
    if (spec.shape === 'digest') {
      const bytes = byteLength(out);
      if (bytes > DIGEST_PRIMER_CAP_BYTES) {
        problems.push(
          `${spec.path} renders to ${fmt(bytes)} B, over the ${fmt(DIGEST_PRIMER_CAP_BYTES)} B digest-primer cap — move detail into docs/ behind a pointer`
        );
      } else if (bytes > DIGEST_PRIMER_CAP_BYTES - DIGEST_PRIMER_HEADROOM_BYTES) {
        const left = DIGEST_PRIMER_CAP_BYTES - bytes;
        problems.push(
          `${spec.path} renders to ${fmt(bytes)} B, inside the last ${fmt(DIGEST_PRIMER_HEADROOM_BYTES)} B of the ${fmt(DIGEST_PRIMER_CAP_BYTES)} B digest-primer cap (${fmt(left)} B left) — trim the delta in docs/agent/platforms/${spec.source}.md before the next rule edit breaches the cap`
        );
      }
    }
  }

  const map = readText(root, READING_MAP_PATH);
  if (map !== undefined) {
    const begin = map.indexOf(SIZES_BEGIN);
    const end = map.indexOf(SIZES_END);
    if (begin === -1 || end === -1 || end < begin) {
      problems.push(`${READING_MAP_PATH} lost its ${SIZES_BEGIN} / ${SIZES_END} markers`);
    } else {
      const rewrittenMap = rewriteSkipRows(
        `${map.slice(0, begin + SIZES_BEGIN.length)}\n${sizesBlock(root, files)}\n${map.slice(end)}`,
        root,
        files
      );
      problems.push(...rewrittenMap.problems);
      files.set(READING_MAP_PATH, rewrittenMap.text);
    }
  }

  const findings = readText(root, FINDINGS_PATH);
  if (findings !== undefined) {
    const rewritten = rewriteFindingsSizes(findings, root, files);
    problems.push(...rewritten.problems);
    files.set(FINDINGS_PATH, rewritten.text);
  }
  return { files, problems };
}

/** Repo-relative paths whose on-disk text differs from the render. */
export function driftedFiles(root: string, rendered: Rendered): string[] {
  return [...rendered.files].filter(([rel, text]) => readText(root, rel) !== text).map(([rel]) => rel);
}

export function run(root: string, mode: 'write' | 'check'): number {
  const rendered = renderAll(root);
  const drifted = driftedFiles(root, rendered);
  for (const problem of rendered.problems) console.error(`[regen:agent-config] ${problem}`);
  if (mode === 'check') {
    if (drifted.length > 0) {
      console.error(`[regen:agent-config] drifted — run \`npm run regen:agent-config\`: ${drifted.join(', ')}`);
    }
    if (drifted.length === 0 && rendered.problems.length === 0) {
      console.log(`[regen:agent-config] PASS — ${rendered.files.size} generated file(s) are current.`);
    }
    return drifted.length > 0 || rendered.problems.length > 0 ? 1 : 0;
  }
  for (const rel of drifted) {
    const target = path.join(root, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, rendered.files.get(rel) ?? '');
  }
  console.log(`[regen:agent-config] wrote ${drifted.length} of ${rendered.files.size} generated file(s).`);
  return rendered.problems.length > 0 ? 1 : 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, '..');
  process.exit(run(root, process.argv.includes('--check') ? 'check' : 'write'));
}
