/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rules an assistant reads live in `AGENTS.md`, the pages under
 * `docs/agent/` and the per-platform deltas beside them. A rule copied word for word into two of
 * those files drifts — one copy gets fixed, the other keeps teaching the old version, and no check
 * notices. This gate reads those files and fails when the same paragraph appears verbatim in more
 * than one of them, so a rule is stated once and every other place points at it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rule-duplication gate (one check in `npm run verify:docs`, `scripts/verify-rule-duplication.ts`).
 *
 * Scope: `AGENTS.md`, `docs/agent/*.md`, `docs/agent/rules/*.md`, `docs/agent/platforms/*.md` and `docs/user-terms/*.md` — the
 * hand-maintained rule sources, including the rules pages that moved into `docs/agent/rules/`. A generated primer is out of scope on purpose: `regen:agent-config` writes it from these
 * files, so text repeated there is the generator working, not a rule with two homes.
 *
 * A block is a blank-line-separated paragraph with its wrapped bullet continuations rejoined and
 * whitespace collapsed, the same shape a reader sees as one rule. Skipped: the SPDX/licence header,
 * HTML comments, table rows, fenced code (a shared command is not a duplicated rule) and any block
 * under `MIN_BLOCK_CHARS`, where a short line is a fact rather than a rule.
 *
 * Fails when one normalized block appears in two or more files, unless every copy sits in
 * `PINNED_CARRIERS` — the files `verify:agent-config` deliberately pins the same bullet into
 * (`AGREED_BULLETS`), where the word-for-word copy is the invariant rather than the bug. Anywhere
 * else the second copy is the failure, and the message names every file plus the block's bytes.
 *
 * `extractBlocks` and `findDuplicatedBlocks` are exported for the unit test beside the domain.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The canonical rule file, scanned at the repository root. */
export const AGENTS_PATH = 'AGENTS.md';
/** Hand-maintained pages that hold rules, scanned one level deep. */
export const DOCS_DIR = 'docs/agent';
/** The rule pages that live one level down, where a plain `docs/agent/*.md` scan never reached them. */
export const RULES_DIR = 'docs/agent/rules';
/** Per-platform deltas, the sources the generated primers are built from. */
export const PLATFORM_DIR = 'docs/agent/platforms';
/** Owner-terms pages that hold rules, scanned one level deep. */
export const USER_TERMS_DIR = 'docs/user-terms';
/** Below this many normalized characters a block is a fact or a pointer, not a rule. */
export const MIN_BLOCK_CHARS = 120;
/**
 * The only files allowed to hold the same rule twice, because `verify:agent-config` pins those two
 * bullets word for word across them (`AGREED_BULLETS`) and the digest is the compact copy a platform
 * that never loads `AGENTS.md` reads. A third copy anywhere else is exactly what this gate forbids.
 */
export const PINNED_CARRIERS: readonly string[] = [AGENTS_PATH, 'docs/agent/rules/ENGINE_DIGEST.md'];

export interface RuleBlock {
  /** Repository-relative path the block was read from. */
  path: string;
  /** Whitespace-collapsed text, the comparison key. */
  text: string;
  /** Raw UTF-8 size of the block as written, for the failure message. */
  bytes: number;
}

export interface DuplicateFinding {
  text: string;
  bytes: number;
  files: string[];
}

/** Collapse wrapping and indentation only: a synonym would still be a different rule. */
export function normalizeRuleBlock(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** A list item, heading or table row starts a block; anything else continues the one before it. */
const STARTS_BLOCK = /^\s*(?:[-*+]|\d+\.)\s/;
const IS_HEADING = /^#{1,6}\s/;
const IS_TABLE_ROW = /^\s*\|/;
const IS_COMMENT = /^\s*<!--/;
const IS_FENCE = /^\s*(?:```|~~~)/;

/** The blocks a reader would see as rules, with fenced code and comments removed. */
export function extractBlocks(raw: string, filePath: string): RuleBlock[] {
  const blocks: RuleBlock[] = [];
  let current = '';
  let inFence = false;

  const flush = (): void => {
    const text = normalizeRuleBlock(current);
    current = '';
    if (text.length < MIN_BLOCK_CHARS) return;
    if (text.startsWith('SPDX-')) return;
    blocks.push({ path: filePath, text, bytes: Buffer.byteLength(text, 'utf8') });
  };

  for (const line of raw.split('\n')) {
    if (IS_FENCE.test(line)) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (line.trim() === '' || IS_COMMENT.test(line) || IS_TABLE_ROW.test(line)) {
      flush();
      continue;
    }
    if (STARTS_BLOCK.test(line) || IS_HEADING.test(line)) {
      flush();
      current = line;
      continue;
    }
    current = current === '' ? line : `${current} ${line}`;
  }
  flush();
  return blocks;
}

/** The rule sources this gate reads, repository-relative and stable in order. */
export function discoverSources(root: string): string[] {
  const sources = [AGENTS_PATH];
  const readDir = (dir: string): string[] =>
    fs
      .readdirSync(path.join(root, dir), { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => entry.name)
      .sort();
  for (const name of readDir(DOCS_DIR)) sources.push(`${DOCS_DIR}/${name}`);
  for (const name of readDir(RULES_DIR)) sources.push(`${RULES_DIR}/${name}`);
  for (const name of readDir(PLATFORM_DIR)) sources.push(`${PLATFORM_DIR}/${name}`);
  for (const name of readDir(USER_TERMS_DIR)) sources.push(`${USER_TERMS_DIR}/${name}`);
  return sources;
}

/** Every block shared by two or more files, minus the copies the platform pins may hold. */
export function findDuplicatedBlocks(blocks: readonly RuleBlock[]): DuplicateFinding[] {
  const groups = new Map<string, RuleBlock[]>();
  for (const block of blocks) {
    const group = groups.get(block.text) ?? [];
    group.push(block);
    groups.set(block.text, group);
  }

  const findings: DuplicateFinding[] = [];
  for (const [text, group] of groups) {
    const files = [...new Set(group.map((block) => block.path))].sort();
    if (files.length < 2) continue;
    if (files.every((file) => PINNED_CARRIERS.includes(file))) continue;
    findings.push({ text, bytes: Math.max(...group.map((block) => block.bytes)), files });
  }
  return findings.sort((a, b) => a.files[0].localeCompare(b.files[0]));
}

/** Read every rule source and rewrite each one's blocks, for the gate and its test. */
export function collectBlocks(root: string): { sources: string[]; blocks: RuleBlock[] } {
  const sources = discoverSources(root);
  const blocks: RuleBlock[] = [];
  for (const source of sources) {
    const raw = fs.readFileSync(path.join(root, source), 'utf8');
    blocks.push(...extractBlocks(raw, source));
  }
  return { sources, blocks };
}

function main(): void {
  const root = process.cwd();
  const { sources, blocks } = collectBlocks(root);
  const findings = findDuplicatedBlocks(blocks);

  if (findings.length > 0) {
    console.error(`[verify:rule-duplication] FAIL — ${findings.length} rule block(s) repeated word for word:`);
    for (const finding of findings) {
      console.error(`  - ${finding.files.join(' + ')} share ${finding.bytes} B of identical text:`);
      console.error(`    "${finding.text.slice(0, 160)}${finding.text.length > 160 ? '…' : ''}"`);
    }
    console.error(
      '  Fix: state the rule once where it is canonical and point at it from the other file — a second copy drifts and no other gate compares the wording.'
    );
    process.exit(1);
  }

  const pinned = blocks.filter((block) => PINNED_CARRIERS.includes(block.path)).length;
  console.log(
    `[verify:rule-duplication] PASS — ${sources.length} rule source(s), ${blocks.length} block(s) (${pinned} in the pinned carriers), no block repeated across files.`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
