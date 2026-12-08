/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ten rule files used to repeat the same rules by hand, and the repeats drifted,
 * and the two big ones outgrew what Antigravity (24,000 B) and Freebuff (32 KiB) read before they cut
 * a file off in silence. This command writes every platform's rule file from two small sources — the
 * core digest and one short per-platform page — so a rule is edited once and the copies cannot drift.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run regen:agent-config` — render the generated platform primers.
 *
 * Modes: `--write` (default) rewrites drifted files; `--check` writes nothing and exits 1 naming each
 * drifted file. Two primer shapes, each opening with the GENERATED marker:
 *   - delta-only (`GEMINI.md`, `FREEBUFF.md`, `.cursor/rules/project.mdc`): the platform already
 *     auto-loads `AGENTS.md`, so the file is a canonical pointer plus the platform delta only;
 *   - digest + delta (`CLAUDE.md`, Copilot, Windsurf, Cline, both Roo files): the platform does not
 *     load `AGENTS.md`, so the file is a pointer, `docs/agent/CORE_DIGEST.md` and the delta, and must
 *     stay below `DIGEST_PRIMER_CAP_BYTES` (Windsurf's tightest cap) by its reserve.
 * A delta or digest page writes its `.md` links the way GitHub resolves them from its own folder; a
 * primer sits at a different depth (`GEMINI.md` at the root, `.roo/rules/project.md` two down), so
 * `relink` resolves every embedded link against the source folder and re-expresses it against the
 * primer's. Source pages link correctly on GitHub, primers link correctly where they are read.
 * It also rewrites the byte table between `<!-- BEGIN:AGENT_SIZES -->` and `<!-- END:AGENT_SIZES -->`
 * in `docs/agent/AGENT_READING_MAP.md`, re-measures every skip-table figure that page carries, and
 * fails when `AGENTS.md` exceeds 24,000 B, the core digest enters the reserve
 * under its own budget, or a digest primer enters the reserve under its cap.
 *
 * `verify:agent-config` imports `renderAll` to prove each primer is exactly what this renders.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

export const DIGEST_PATH = 'docs/agent/CORE_DIGEST.md';
export const READING_MAP_PATH = 'docs/agent/AGENT_READING_MAP.md';
export const SIZES_BEGIN = '<!-- BEGIN:AGENT_SIZES -->';
export const SIZES_END = '<!-- END:AGENT_SIZES -->';

/**
 * The reading map's skip table budgets these three renders by their byte size. `post-git-merge.sh`
 * rebuilds all three, so their figures are the first thing a merge moves; `verify:agent-config`
 * checks exactly these rows. The render is not limited to them — `rewriteSkipRows` measures every row
 * the page resolves, so a fourth ledger or a renamed page cannot go stale either.
 */
export const SKIP_TABLE_LEDGERS = ['MODULES.md', 'EXTRACTION_INVENTORY.md', 'KNOWLEDGE_BASE.md'] as const;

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
}

export const AGENT_PRIMERS: readonly PrimerSpec[] = [
  { path: 'GEMINI.md', platform: 'Gemini / AI Studio / Antigravity', source: 'gemini', shape: 'delta', title: 'Project & Handoff Rules', loadedBy: 'Gemini / AI Studio / Antigravity' },
  { path: 'FREEBUFF.md', platform: 'Freebuff', source: 'freebuff', shape: 'delta', title: 'Freebuff runner rules', loadedBy: 'Freebuff (reached from the pointer in `AGENTS.md` §1, not auto-loaded)' },
  {
    path: '.cursor/rules/project.mdc',
    platform: 'Cursor',
    source: 'cursor',
    shape: 'delta',
    frontmatter: '---\ndescription: Canonical project rules, architecture boundaries, and handoff workflow\nalwaysApply: true\n---\n',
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
      `Before reading code, answering questions, or proposing edits, run \`npm run rules:load\` and follow all binding rules in \`AGENTS.md\`, \`GEMINI.md\` and \`prompts/master_system_prompt.md\`. **Canonical source:** \`AGENTS.md\`, which this platform loads on its own; this file adds only the ${spec.platform} delta, and when it and \`AGENTS.md\` disagree, \`AGENTS.md\` wins and this file is wrong.`,
      delta
    );
  } else {
    parts.push(
      'Before reading code, answering questions, or proposing edits, read and strictly follow all binding rules in `prompts/master_system_prompt.md`, `GEMINI.md`, and `AGENTS.md`.',
      `**Canonical source:** \`AGENTS.md\`. This file is generated from the core digest (\`${DIGEST_PATH}\`) plus the ${spec.platform} delta (\`docs/agent/platforms/${spec.source}.md\`). When it and \`AGENTS.md\` disagree, \`AGENTS.md\` wins and this file is wrong.`,
      `## Core digest\n\n${digest}`,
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
 * One skip-table row: a backticked path, the byte figure it budgets, then the prose telling a reader
 * how to ask the file instead — `| \`KNOWLEDGE_BASE.md\` | 125,127 | \`rg\` it for one answer |`.
 */
const SKIP_TABLE_ROW = /^(\|\s*`([^`]+)`\s*\|\s*)(\d[\d,]*)(\s*\|)/;

/**
 * Re-measure every skip-table figure the page can resolve, not only the ledger names it lists today.
 * Each row keeps its prose and gets the measured byte count from the render this pass is holding
 * (`files`) or, for a file this run does not write, from disk — so a ledger added to the table later,
 * or a page renamed and re-pointed, is measured by the same pass instead of going stale until a gate
 * refuses the next landing. A row naming a path that is neither rendered nor on disk is left alone:
 * inventing a figure would hide the broken pointer instead of leaving it to `verify:agent-config`.
 * A sizes-table row such as `| \`FREEBUFF.md\` | Freebuff delta only | 7,279 |` has prose in the
 * figure's column, so it never matches and its own render keeps ownership of that table.
 */
export function rewriteSkipRows(map: string, root: string, files: Map<string, string>): string {
  return map
    .split('\n')
    .map((line) => {
      const row = SKIP_TABLE_ROW.exec(line);
      if (row === null) return line;
      const [, prefix = '', rel = '', , suffix = ''] = row;
      const bytes = measuredSize(root, files, rel);
      if (bytes === undefined) return line;
      return `${prefix}${fmt(bytes)}${suffix}${line.slice(row[0].length)}`;
    })
    .join('\n');
}

function sizesBlock(root: string, files: Map<string, string>): string {
  const size = (rel: string): number => measuredSize(root, files, rel) ?? 0;
  const agents = size('AGENTS.md');
  const gemini = size('GEMINI.md');
  const master = size('prompts/master_system_prompt.md');
  const rows: [string, string, number][] = [
    ['[`AGENTS.md`](../../AGENTS.md)', `Canonical rules; auto-loaded (cap ${fmt(AGENTS_CAP_BYTES)} B)`, agents],
    ['[`prompts/master_system_prompt.md`](../../prompts/master_system_prompt.md)', 'Binding on every platform', master],
    ['[`GEMINI.md`](../../GEMINI.md)', 'Generated delta: handoff-protocol pointer and Gemini notes', gemini],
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
      relink(digest, 'docs/agent', primerDir),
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
      files.set(
        READING_MAP_PATH,
        rewriteSkipRows(
          `${map.slice(0, begin + SIZES_BEGIN.length)}\n${sizesBlock(root, files)}\n${map.slice(end)}`,
          root,
          files
        )
      );
    }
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
