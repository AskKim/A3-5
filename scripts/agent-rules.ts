/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rule load has two steps. The startup receipt covers only the files
 * every chat must read: `prompts/master_system_prompt.md`, `docs/user-terms/USER_TERMS.md`,
 * `docs/user-terms/HOUSEKEEPING.md`, `docs/agent/rules/GUARDRAILS.md` and
 * `docs/agent/rules/AGENT_READING_MAP.md`. `docs/user-terms/LANDING.md` has its own landing receipt,
 * loaded by `rules:load -- --landing`, so a chat that never lands does not need it. `scripts/land.ts`
 * requires both receipts fresh before it queues a commit. The runner loads `AGENTS.md` on its own,
 * and a Gemini session opens `GEMINI.md` from the platform-file line in `AGENTS.md` §1. This command
 * leaves the digests in receipts outside the tree so a skipped or stale load is caught.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run rules:load` — load the startup rules and record that they were loaded.
 * `npm run rules:load -- --landing` — load the landing rule and record its separate receipt.
 *
 * Modes:
 *   `--load`  read the scoped rule files, print each one's size and digest, print the read list
 *             and a pointer to AGENTS.md and GUARDRAILS.md, and write that receipt outside the tree.
 *   `--check` (default) compare an existing receipt against the files on disk and fail when a
 *             digest is stale or the receipt is missing. A missing receipt is a failure: run
 *             `npm run rules:load` (and `npm run rules:load -- --landing` before landing) first.
 *             On a CI runner (`CI` set) no session exists, so a plain startup `--check` reads every
 *             scoped rule file and passes with a plain note instead of failing every commit.
 *             `--require` disables that CI bypass: landing always needs fresh receipts, even in a
 *             CI-like environment.
 *   `--landing` selects the landing receipt (`docs/user-terms/LANDING.md`) instead of the startup
 *             receipt; combine it with `--load` or `--check`.
 *
 * The receipt is deliberately outside the tree: it describes one checkout's session, it must never be
 * committed, and it must not survive into another chat's run.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * The receipt path, keyed by the checkout it describes. A single named file in the temp directory is
 * shared by every chat and worktree on the machine, so `--load` in one sandbox would make `--check`
 * in another compare digests of files it never read; the cwd digest keeps each checkout to its own
 * receipt while staying stable across invocations (which is what makes `--load` then `--check` work).
 * `PF_RULES_RECEIPT_DIR` moves it for a harness that wants the file somewhere specific.
 */
const receiptPath = (landing: boolean): string =>
  path.join(
    process.env.PF_RULES_RECEIPT_DIR ?? os.tmpdir(),
    `${landing ? 'pf-landing-receipt' : 'pf-rules-receipt'}.${createHash('sha256').update(process.cwd()).digest('hex').slice(0, 12)}.json`
  );

/** The startup documents every chat reads, and the one landing document. */
const STARTUP_RULES: readonly { path: string; role: string }[] = [
  { path: 'prompts/master_system_prompt.md', role: 'canonical rules — binds every platform' },
  { path: 'docs/user-terms/USER_TERMS.md', role: 'owner terms — read before the first work order or landing' },
  { path: 'docs/user-terms/HOUSEKEEPING.md', role: 'cleanup rules — during the work and after it' },
  { path: 'docs/agent/rules/GUARDRAILS.md', role: 'guardrails — hard stops, binds every platform' },
  { path: 'docs/agent/rules/AGENT_READING_MAP.md', role: 'reading map — what to open, skip and follow' },
];

const LANDING_RULES: readonly { path: string; role: string }[] = [
  { path: 'docs/user-terms/LANDING.md', role: 'Merge Train rules — MUST read before queuing or landing' },
];

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

function readRule(rule: { path: string; role: string }): { path: string; text: string } | undefined {
  try {
    const text = fs.readFileSync(rule.path, 'utf8');
    if (text.trim().length === 0) {
      console.error(`[rules:load] ${rule.path} is empty — restore it before working in this tree`);
      return undefined;
    }
    return { path: rule.path, text };
  } catch {
    console.error(`[rules:load] ${rule.path} is missing (${rule.role})`);
    return undefined;
  }
}

function load(printFull: boolean, landing: boolean): number {
  const rules = landing ? LANDING_RULES : STARTUP_RULES;
  const target = receiptPath(landing);
  const loaded: { path: string; role: string; text: string }[] = [];
  console.log(
    `[rules:load] Rule files hashed for the ${landing ? 'landing' : 'startup'} receipt (${rules.length} ${landing ? 'file' : 'files'}):`
  );
  for (const rule of rules) {
    const file = readRule(rule);
    if (file === undefined) return 1;
    loaded.push({ ...file, role: rule.role });
    const bytes = Buffer.byteLength(file.text, 'utf8');
    console.log(
      `[rules:load]   ${rule.path} — ${bytes} B, sha256 ${sha256(file.text).slice(0, 12)} (${rule.role})`
    );
  }

  console.log(
    landing
      ? '[rules:load] Landing read list: read `docs/user-terms/LANDING.md` in full before queuing or landing.'
      : '[rules:load] Startup read list: read `prompts/master_system_prompt.md`, `docs/user-terms/USER_TERMS.md`, `docs/user-terms/HOUSEKEEPING.md`, `docs/agent/rules/GUARDRAILS.md` and `docs/agent/rules/AGENT_READING_MAP.md`; reporting rules are in `docs/agent/platforms/freebuff.md` (rendered into `FREEBUFF.md`); before queuing, read `docs/user-terms/LANDING.md` and run `npm run rules:load -- --landing`.'
  );

  const receipt = {
    version: 1,
    loadedAtIsoUtc: new Date().toISOString(),
    files: Object.fromEntries(loaded.map((file) => [file.path, sha256(file.text)])),
  };
  fs.writeFileSync(target, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');

  if (printFull) {
    for (const file of loaded) {
      console.log(`\n===== BEGIN ${file.path} =====\n${file.text.trimEnd()}\n===== END ${file.path} =====`);
    }
  }

  console.log(
    '[rules:load] Reply shape and hard stops: see `AGENTS.md` §7–§8 and `docs/agent/rules/GUARDRAILS.md` (print GUARDED after it loads); on-demand map: `docs/agent/rules/AGENT_READING_MAP.md`.'
  );
  console.log(
    `[rules:load] Receipt written to ${target}; \`npm run land\` and \`npm run verify:docs\` enforce the startup receipt, and \`npm run land\` also enforces the landing receipt.`
  );
  console.log(
    `[rules:load] Loaded — this ${landing ? 'landing' : 'startup'} receipt covers the ${rules.length} file(s) above and NEVER replaces reading them (pass \`--print\` to dump full text); follow every rule in them for this session.`
  );
  return 0;
}

function check(requireReceipt: boolean, landing: boolean): number {
  const rules = landing ? LANDING_RULES : STARTUP_RULES;
  const target = receiptPath(landing);
  const label = landing ? 'landing rule' : 'startup rules';
  const loadCommand = landing ? 'npm run rules:load -- --landing' : 'npm run rules:load';
  let receiptText: string;
  try {
    receiptText = fs.readFileSync(target, 'utf8');
  } catch {
    // A CI runner starts a fresh checkout with no working session, so a receipt can never exist
    // there. A plain startup check (the verify:docs gate) reads every required rule file and passes
    // with a plain note. `--require` callers (npm run land) and the landing check never take this
    // bypass: a real session without a receipt still fails.
    if (process.env.CI && !requireReceipt && !landing) {
      for (const rule of rules) if (readRule(rule) === undefined) return 1;
      console.log(
        `[rules:load] PASS — CI runner, so no session receipt can exist; all ${rules.length} ${label} file(s) read. Run \`${loadCommand}\` in a working session to record one.`
      );
      return 0;
    }
    console.error(
      `[rules:load] FAIL — no ${landing ? 'landing' : 'session'} receipt at ${target}. Run \`${loadCommand}\` and read all required ${label} files before ${landing ? 'landing' : 'working'}:`
    );
    for (const rule of rules) console.error(`  - ${rule.path} (${rule.role})`);
    return 1;
  }

  let recorded: Record<string, string>;
  try {
    const parsed = JSON.parse(receiptText) as { files?: Record<string, string> };
    recorded = parsed.files ?? {};
  } catch {
    console.error(`[rules:load] FAIL — ${target} is unreadable; re-run \`${loadCommand}\``);
    return 1;
  }

  const stale: string[] = [];
  for (const rule of rules) {
    const file = readRule(rule);
    if (file === undefined) return 1;
    const digest = sha256(file.text);
    if (recorded[rule.path] === undefined) {
      stale.push(`${rule.path} — never loaded in this session`);
    } else if (recorded[rule.path] !== digest) {
      stale.push(`${rule.path} — changed after this session loaded the rules`);
    }
  }

  if (stale.length > 0) {
    console.error('[rules:load] FAIL — the loaded rules no longer match the tree:');
    for (const line of stale) console.error(`  - ${line}`);
    console.error(`[rules:load] Re-run \`${loadCommand}\` and read any changed file before working or landing.`);
    return 1;
  }

  console.log(`[rules:load] PASS — all ${rules.length} ${label} file(s) match the ${landing ? 'landing' : 'session'} receipt.`);
  return 0;
}

const wantsLoad = process.argv.includes('--load');
const wantsPrint = process.argv.includes('--print');
const requireReceipt = process.argv.includes('--require');
const wantsLanding = process.argv.includes('--landing');
process.exitCode = wantsLoad ? load(wantsPrint, wantsLanding) : check(requireReceipt, wantsLanding);
