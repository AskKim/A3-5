/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Several different AI assistants work in this project, and each one reads its
 * own instruction file. This gate checks that the generated rule files still match their sources,
 * stay inside their size budgets, teach the plan claim protocol, cite only commands that exist, and
 * that the merge hook and survey tables stay true. Run it with `npm run verify:agent-config`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rule-file coherence gate (`scripts/verify-agent-config.ts`).
 *
 * Replaces the 1,010-line gate pruned in 78c9839bf with the invariants that still hold on this tree:
 *
 *   1. `primers-current`: every generated primer matches `regen:agent-config`'s render and that
 *      render reports no budget problem (AGENTS.md cap, digest budget and headroom, digest-primer
 *      cap and headroom).
 *   2. `digest-claim-protocol`: `ENGINE_DIGEST.md` PART 2 teaches the plan claim protocol — plans
 *      and claims live in `AskKim/staging` (`plans/` and `claims/`), the whole plan is claimed on
 *      the wire before starting, kept heartbeated, and released when it lands.
 *   3. `cited-npm-commands`: every `npm run <script>` cited by a binding rule file (the root primers,
 *      `prompts/master_system_prompt.md`, `docs/agent/rules/ENGINE_DIGEST.md` and every platform
 *      delta page) exists in `package.json#scripts`.
 *   4. `aider-read-budget`: `.aider.conf.yml` reads `AGENTS.md`, every path it reads exists, and the
 *      read set fits the 24,000 B per-request budget.
 *   5. `merge-hook-commands`: `scripts/post-git-merge.sh` still invokes `knowledge:write`,
 *      `regen:agent-config` and `rules:load` (see `missingMergeHookCommands`).
 *   6. `scoped-rule-rows`: the path-scoped table in `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`
 *      names only files in the tree, and each `SCOPED_RULES` file carries its required needles.
 *
 * No dependencies and no network: it runs in the same sandbox as `preflight:lint`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { missingMergeHookCommands } from './merge-hook-guard';
import { pathScopedRowProblems } from './lib/path-scoped-table';
import {
  AGENTS_CAP_BYTES,
  DIGEST_PATH,
  FINDINGS_PATH,
  SCOPED_RULES,
  driftedFiles,
  partTwo,
  renderAll,
} from './regen-agent-config';

/** The per-request byte budget for a rule file (Antigravity truncates an auto-loaded file here). */
export const AGENTS_BUDGET_BYTES = AGENTS_CAP_BYTES;

/** Every invariant this gate enforces, in check order. */
export const INVARIANTS = [
  'primers-current',
  'digest-claim-protocol',
  'cited-npm-commands',
  'aider-read-budget',
  'merge-hook-commands',
  'scoped-rule-rows',
] as const;

/** Files an assistant loads or is told to follow on a coding task. */
export const AGENT_FILES = [
  'AGENTS.md',
  'GEMINI.md',
  'FREEBUFF.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md',
  '.windsurfrules',
  '.clinerules',
  '.roorules',
  '.roo/rules/project.md',
  '.cursor/rules/project.mdc',
  'prompts/master_system_prompt.md',
  DIGEST_PATH,
] as const;

/** Needles that make the plan claim protocol real in the digest. */
const CLAIM_NEEDLES = ['AskKim/staging', 'claims/', 'claim', 'heartbeat'] as const;

type FileTextCache = Map<string, string | undefined>;

const readText = (root: string, rel: string, cache?: FileTextCache): string | undefined => {
  const key = path.resolve(root, rel);
  if (cache?.has(key)) return cache.get(key);
  let text: string | undefined;
  try {
    text = fs.readFileSync(key, 'utf8');
  } catch {
    // A missing or unreadable file is reported as a problem by the caller.
    text = undefined;
  }
  cache?.set(key, text);
  return text;
};

/** Problems in the digest's plan claim protocol line. */
export function digestClaimProblems(digestSource: string | undefined): string[] {
  if (digestSource === undefined) return [`${DIGEST_PATH} is missing`];
  const body = partTwo(digestSource);
  const missing = CLAIM_NEEDLES.filter((needle) => !body.includes(needle));
  if (missing.length === 0) return [];
  return [
    `${DIGEST_PATH} PART 2 has no plan claim protocol line — missing ${missing
      .map((needle) => `\`${needle}\``)
      .join(', ')}; add one bullet naming AskKim/staging plans/ and claims/ and the wire claim rule`,
  ];
}

/** Every cited `npm run <script>` in the binding rule files that `scripts` does not hold. */
export function citedNpmCommandProblems(
  root: string,
  scripts: Record<string, string> | undefined,
  cache?: FileTextCache
): string[] {
  const problems: string[] = [];
  if (scripts === undefined) return ['package.json has no scripts object'];
  const files: string[] = [...AGENT_FILES];
  const platformsDir = path.join(root, 'docs/agent/platforms');
  try {
    for (const name of fs.readdirSync(platformsDir).sort()) {
      if (name.endsWith('.md')) files.push(`docs/agent/platforms/${name}`);
    }
  } catch {
    // A tree without platform pages is checked through AGENT_FILES alone.
  }
  const seen = new Set<string>();
  for (const rel of files) {
    if (seen.has(rel)) continue;
    seen.add(rel);
    const text = readText(root, rel, cache);
    if (text === undefined) {
      problems.push(`${rel} is missing`);
      continue;
    }
    for (const match of text.matchAll(/npm run (?:-s )?([A-Za-z0-9:_-]+)/g)) {
      const script = match[1] ?? '';
      if (!(script in scripts)) {
        problems.push(`${rel} cites \`npm run ${script}\`, which is not in package.json#scripts`);
      }
    }
  }
  return problems;
}

/** Problems in `.aider.conf.yml`'s read list. `readBytes` returns a file's measured bytes or undefined. */
export function aiderReadProblems(
  config: string | undefined,
  readBytes: (rel: string) => number | undefined
): string[] {
  if (config === undefined) return ['.aider.conf.yml is missing'];
  const lines = config.split(/\r?\n/);
  const start = lines.findIndex((line) => /^read:\s*$/.test(line));
  if (start === -1) return ['.aider.conf.yml has no `read:` list'];
  const reads: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (!/^\s+\S/.test(line)) break;
    const item = /^\s+-\s+(.+?)\s*$/.exec(line);
    if (item?.[1] !== undefined) reads.push(item[1].replace(/^['"]|['"]$/g, ''));
  }
  if (reads.length === 0) return ['.aider.conf.yml `read:` list is empty'];
  const problems: string[] = [];
  if (!reads.includes('AGENTS.md')) {
    problems.push('.aider.conf.yml must read AGENTS.md (the canonical rule file)');
  }
  let total = 0;
  for (const rel of reads) {
    const bytes = readBytes(rel);
    if (bytes === undefined) {
      problems.push(`.aider.conf.yml reads \`${rel}\`, which is not in the tree`);
      continue;
    }
    total += bytes;
  }
  if (total > AGENTS_BUDGET_BYTES) {
    problems.push(
      `.aider.conf.yml reads ${total.toLocaleString('en-US')} B, over the ${AGENTS_BUDGET_BYTES.toLocaleString('en-US')} B per-request budget — read AGENTS.md only`
    );
  }
  return problems;
}

/** Every problem the gate reports for `root`; an empty list is a pass. */
export function agentConfigProblems(root: string = process.cwd()): string[] {
  const problems: string[] = [];
  const fileTextCache: FileTextCache = new Map();
  const read = (rel: string): string | undefined => readText(root, rel, fileTextCache);

  const rendered = renderAll(root, fileTextCache);
  problems.push(...rendered.problems);
  for (const rel of driftedFiles(root, rendered, fileTextCache)) {
    problems.push(`${rel} differs from its render; run \`npm run regen:agent-config\``);
  }

  problems.push(...digestClaimProblems(read(DIGEST_PATH)));

  let scripts: Record<string, string> | undefined;
  try {
    const parsed = JSON.parse(read('package.json') ?? '') as { scripts?: Record<string, string> };
    scripts = parsed.scripts;
  } catch {
    // Reported below as an unreadable package.json.
    scripts = undefined;
  }
  if (scripts === undefined) problems.push('package.json is missing or has no scripts object');
  else problems.push(...citedNpmCommandProblems(root, scripts, fileTextCache));

  problems.push(
    ...aiderReadProblems(read('.aider.conf.yml'), (rel) => {
      const text = read(rel);
      return text === undefined ? undefined : Buffer.byteLength(text, 'utf8');
    })
  );

  const hook = read('scripts/post-git-merge.sh');
  if (hook === undefined) {
    problems.push('scripts/post-git-merge.sh is missing');
  } else {
    for (const command of missingMergeHookCommands(hook)) {
      problems.push(`scripts/post-git-merge.sh no longer invokes \`${command}\``);
    }
  }

  const findings = read(FINDINGS_PATH);
  if (findings === undefined) {
    problems.push(`${FINDINGS_PATH} is missing`);
  } else {
    problems.push(...pathScopedRowProblems(findings, (rel) => fs.existsSync(path.join(root, rel))));
    for (const rule of SCOPED_RULES) {
      const text = read(rule.path);
      if (text === undefined) continue;
      for (const needle of rule.needles) {
        if (!text.includes(needle)) {
          problems.push(`${rule.path} no longer carries its required needle \`${needle}\``);
        }
      }
    }
  }

  return problems;
}

export function run(root: string = process.cwd()): number {
  const problems = agentConfigProblems(root);
  for (const problem of problems) console.error(`[verify:agent-config] ${problem}`);
  if (problems.length > 0) {
    console.error(`[verify:agent-config] FAIL — ${problems.length} problem(s).`);
    return 1;
  }
  console.log(
    `[verify:agent-config] PASS — ${INVARIANTS.length} invariants hold (${AGENT_FILES.length} rule files, ${AGENTS_BUDGET_BYTES.toLocaleString('en-US')} B budget).`
  );
  return 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(run());
}
