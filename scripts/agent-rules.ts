/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Six rule files are loaded by this command —
 * `prompts/master_system_prompt.md`, `docs/user-terms/USER_TERMS.md`,
 * `docs/user-terms/HOUSEKEEPING.md`, `docs/user-terms/LANDING.md`,
 * `docs/agent/rules/REPORTING_RULES.md` and `docs/agent/rules/GUARDRAILS.md` — while the runner loads `AGENTS.md` on its own and a Gemini
 * session opens `GEMINI.md` directly from the platform-file line in `AGENTS.md` §1, and every one
 * of them says to read the others before touching code. That instruction was prose, so a session could honour one file for hundreds of tool
 * calls while never opening the master prompt, and no gate could tell the difference: the repository
 * verifies what an agent produced, never whether it loaded the rules. This command is the missing
 * step zero. It loads all six, prints the output protocol they require, and leaves a receipt of
 * their digests for `npm run verify:agent-config` to compare — so a session that skipped the load,
 * or one still quoting a version the files no longer hold, is caught instead of trusted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run rules:load` — load the binding rules and record that they were loaded.
 *
 * Modes:
 *   `--load`  read the six rule files, print each one's size and digest, print the startup
 *             read list and a pointer to AGENTS.md and GUARDRAILS.md, and write the session
 *             receipt outside the tree.
 *   `--check` (default) compare an existing receipt against the files on disk and fail when a
 *             digest is stale. No receipt is not a failure: a fresh checkout (CI) never ran a
 *             session, so there is nothing to compare.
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
const rulesReceiptPath = (): string =>
  path.join(
    process.env.PF_RULES_RECEIPT_DIR ?? os.tmpdir(),
    `pf-rules-receipt.${createHash('sha256').update(process.cwd()).digest('hex').slice(0, 12)}.json`
  );

const RECEIPT_PATH = rulesReceiptPath();

/** The binding documents, in the order the master prompt names them. */
const RULES: readonly { path: string; role: string }[] = [
  { path: 'prompts/master_system_prompt.md', role: 'canonical rules — binds every platform' },
  { path: 'docs/user-terms/USER_TERMS.md', role: 'owner terms — read before the first work order or landing' },
  { path: 'docs/user-terms/HOUSEKEEPING.md', role: 'cleanup rules — during the work and after it' },
  { path: 'docs/user-terms/LANDING.md', role: 'Merge Train rules — MUST read before queuing or landing' },
  { path: 'docs/agent/rules/REPORTING_RULES.md', role: 'reporting rules — what a chat saves and reports' },
  { path: 'docs/agent/rules/GUARDRAILS.md', role: 'guardrails — hard stops, binds every platform' },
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

function load(printFull: boolean): number {
  const loaded: { path: string; role: string; text: string }[] = [];
  console.log('[rules:load] Rule files hashed for the session receipt (six files):');
  for (const rule of RULES) {
    const file = readRule(rule);
    if (file === undefined) return 1;
    loaded.push({ ...file, role: rule.role });
    const bytes = Buffer.byteLength(file.text, 'utf8');
    console.log(
      `[rules:load]   ${rule.path} — ${bytes} B, sha256 ${sha256(file.text).slice(0, 12)} (${rule.role})`
    );
  }

  console.log(
    '[rules:load] Startup read list: read `prompts/master_system_prompt.md`, `docs/user-terms/USER_TERMS.md` and `docs/user-terms/HOUSEKEEPING.md` in full; open `docs/agent/rules/GUARDRAILS.md` now; read `docs/user-terms/LANDING.md` before queuing; read `docs/agent/rules/REPORTING_RULES.md` before saving.'
  );

  const receipt = {
    version: 1,
    loadedAtIsoUtc: new Date().toISOString(),
    files: Object.fromEntries(loaded.map((file) => [file.path, sha256(file.text)])),
  };
  fs.writeFileSync(RECEIPT_PATH, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');

  if (printFull) {
    for (const file of loaded) {
      console.log(`\n===== BEGIN ${file.path} =====\n${file.text.trimEnd()}\n===== END ${file.path} =====`);
    }
  }

  console.log(
    '[rules:load] Reply shape and hard stops: see `AGENTS.md` §7–§8 and `docs/agent/rules/GUARDRAILS.md` (print GUARDED after it loads); on-demand map: `docs/agent/rules/AGENT_READING_MAP.md`.'
  );
  console.log(
    `[rules:load] Receipt written to ${RECEIPT_PATH}; \`npm run land\` and \`npm run verify:docs\` enforce this receipt against all six files.`
  );
  console.log(
    '[rules:load] Loaded — this receipt covers the six files above and NEVER replaces reading them (pass `--print` to dump full text); follow every rule in them for this session.'
  );
  return 0;
}

function check(requireReceipt: boolean): number {
  let receiptText: string;
  try {
    receiptText = fs.readFileSync(RECEIPT_PATH, 'utf8');
  } catch {
    if (requireReceipt) {
      console.error(
        `[rules:load] FAIL — no session receipt at ${RECEIPT_PATH}. Run \`npm run rules:load\` and read all six required rule files before landing:`
      );
      for (const rule of RULES) console.error(`  - ${rule.path} (${rule.role})`);
      return 1;
    }
    console.log(
      `[rules:load] NO RECEIPT at ${RECEIPT_PATH} — this sandbox has not loaded the rules yet, so there is nothing to compare (a fresh CI checkout never has one).`
    );
    return 0;
  }

  let recorded: Record<string, string>;
  try {
    const parsed = JSON.parse(receiptText) as { files?: Record<string, string> };
    recorded = parsed.files ?? {};
  } catch {
    console.error(`[rules:load] FAIL — ${RECEIPT_PATH} is unreadable; re-run \`npm run rules:load\``);
    return 1;
  }

  const stale: string[] = [];
  for (const rule of RULES) {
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
    console.error('[rules:load] Re-run `npm run rules:load` and read any changed file before working or landing.');
    return 1;
  }

  console.log('[rules:load] PASS — all six binding rule files match the session receipt.');
  return 0;
}

const wantsLoad = process.argv.includes('--load');
const wantsPrint = process.argv.includes('--print');
const requireReceipt = process.argv.includes('--require');
process.exitCode = wantsLoad ? load(wantsPrint) : check(requireReceipt);
