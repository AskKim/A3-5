/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when a plan quotes numbers the tree no longer has, or names a file
 * that is not there. If this gate fires, re-measure with `npm run build && npm run verify:chunks`
 * and correct the plan; do not edit the gate's expectations.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Plan-freshness gate (`scripts/verify-plan-freshness.ts`).
 *
 * Two handoffs were picked up against numbers that had moved: one said 112 chunks / 641 static edges
 * / 25 allowed cycles and a 1,209 KiB boot budget while the tree measured 117 / 648 / 18 and
 * 1,236 KiB, and another kept a `[TODO]` for work an improvement had already shipped. A chat reads
 * a plan before it reads anything else, so a stale plan is not a
 * cosmetic defect — it is the first instruction being wrong. Nothing compared plans to the tree, so
 * this gate does, in three layers:
 *
 *   1. HARD — a budget token an OPEN row quotes (chunk count, static edges, cycle count, boot
 *      chunks/KiB, precache entries/KiB, largest code chunk) must equal what
 *      `scripts/chunk-budget.json` measured (a before/after pair is judged on its current value),
 *      with the cycle count taken from
 *      `scripts/chunk-cycle-allowlist.json` (the ratchet is the record of allowed cycles, so it is
 *      the source of truth for that one, not the budget file). Only `[TODO]`/`[WIP]` rows are held
 *      to this: those are the instructions the next chat acts on, and a number the tree contradicts
 *      sends it to "fix" a regression that does not exist. A `[DONE]` row is a record of what the
 *      tree measured when it ran, so its numbers are history and stay as written.
 *   2. HARD — a `[DONE]` row naming a path that is gone now and was not in the plan's own first
 *      commit fails: a row cannot have completed work on a file the plan never saw, which means it
 *      was copied from another plan or edited after the fact. The one exception is a row that
 *      records the deletion itself — "the claim file, deleted at 4fa53596" — because a finished plan
 *      should say what it removed. That row has to name both the deletion and a commit `git` can
 *      resolve, so a path that was simply mistyped still fails. This layer needs history, so it is
 *      ADVICE on a shallow clone (`actions/checkout` fetches depth 1): there the plan's first commit
 *      resolves to HEAD, and a path renamed after the plan was written reads as "never in the first
 *      commit", which is a false red on a protected branch rather than a stale claim.
 *   3. ADVICE — a `[TODO]` row naming a path that does not exist is reported, not failed, because
 *      naming the file you are about to create is exactly what such a row should do. The report
 *      ignores a row that states the creation (`add`, `create`, `new`, `introduce`, `write`) and
 *      names the missing path otherwise, which is how a truncated or renamed path gets noticed.
 *   4. ADVICE — a row quoting a test total older than the newest total the repo records is
 *      reported, not failed. Over a full sweep this repo has moved 2,324 -> 2,331 tests in a day,
 *      so a stale total is normal drift; a red gate on normal drift is a gate people disable.
 *   5. REPORT — for every plan with an open row, the report prints the commands those rows cite, so a
 *      reader can re-run a number without reading the plan, and names an open row that quotes a figure
 *      with no command beside it by file and line (ledger row B2). Both are report lines: a figure this
 *      gate cannot re-measure is never a hard failure, and a plan whose rows cite no command yet is a
 *      young plan, not a broken one.
 *
 * Test totals are the one number with no machine-written home yet: the coverage run prints them and
 * nothing stores them, so the newest total is read from the plans themselves, which is what a chat
 * actually compares against. The PASS line names that source so no reader assumes a measurement
 * this gate did not take.
 *
 * Read-only. `--verbose` lists every plan it read and every token it checked.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  bareFigure,
  citedCommands,
  planCommandLines,
  type PlanCommandSummary,
} from './plan-freshness-report.ts';
import { NO_PLANS_NOTE, findPlansRoot } from './lib/plans-root.ts';

const plansRoot = findPlansRoot(process.cwd());
if (!plansRoot) {
  console.log(`[verify:plan-freshness] SKIP — ${NO_PLANS_NOTE}.`);
  process.exit(0);
}
const PLANS_DIR = plansRoot.root;
const PLANS_LABEL = plansRoot.relative;
/**
 * The A3-5 repo that owns the app tree the DONE rows name. A plan that lives in AskKim/staging
 * keeps its own history here: the staging repo holds only the copied plans folder, so its tree at
 * the copy commit has no `src/` or `docs/` path and every DONE row would falsely fail. The first
 * commit of `docs/plans/<file>` in A3-5 is the plan's real first commit, for staging plans too.
 */
const APP_ROOT = process.cwd();
const BUDGET_FILE = 'scripts/chunk-budget.json';
const ALLOWLIST_FILE = 'scripts/chunk-cycle-allowlist.json';
const PLAN_FILE = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;
const STATUS_ROW = /^\s*-\s*\[(DONE|WIP|TODO)\]\s*(.+)$/;
const PATH_TOKEN = /\b(?:src|scripts|public|prompts|docs|android-wrapper|\.github)\/[\w./@+-]+/g;
/** A row that says it will create the file it names is not naming a missing file. */
const CREATION_VERB = /\b(?:add|adds|create|creates|created|creating|new|introduce|introduces|write|writes|build|builds|ship|ships|deliverable)\b/i;
/**
 * A finished row may record what it removed, which is the honest way to name a path that is gone.
 * Both halves are required: the verb says the path was deleted, and a resolvable commit says when —
 * a row that only drops the path still reads like the copy-paste this gate exists to catch.
 */
const DELETION_VERB =
  /\b(?:deleted?|deletes|deleting|removed?|removes|removing|dropped?|drops|retired|superseded)\b|\bno longer (?:exists|present|there)\b|\b(?:does|no longer) not exist\b/i;
const COMMIT_TOKEN = /\b[0-9a-f]{7,40}\b/g;
const knownCommit = (() => {
  const cache = new Map<string, boolean>();
  return (sha: string): boolean => {
    const cached = cache.get(sha);
    if (cached !== undefined) return cached;
    let ok = false;
    for (const cwd of new Set([plansRoot.gitRoot, APP_ROOT])) {
      try {
        execFileSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd, stdio: 'ignore' });
        ok = true;
        break;
      } catch {
        // Try the other repo: a plan may cite a commit from either A3-5 or staging.
      }
    }
    cache.set(sha, ok);
    return ok;
  };
})();
const recordsDeletion = (body: string): boolean =>
  DELETION_VERB.test(body) && [...body.matchAll(COMMIT_TOKEN)].some((match) => knownCommit(match[0]));

const args = process.argv.slice(2);
const VERBOSE = args.includes('--verbose');

const problems: string[] = [];
const advice: string[] = [];
const checked: string[] = [];
/** One entry per plan that still has an open row: what its rows cite (B2's report lines). */
const planSummaries: PlanCommandSummary[] = [];
let rowsRead = 0;

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const num = (value: string) => Number(value.replace(/,/g, ''));

/* --------------------------------------------------------------- 1. measurements */

interface Budget {
  chunkCount?: number;
  staticEdges?: number;
  boot?: { maxChunks?: number; maxKiB?: number };
  precacheEntries?: number;
  precacheKiB?: number;
  largestChunkKiB?: number;
}

if (!fs.existsSync(BUDGET_FILE)) {
  console.error(`[verify:plan-freshness] FAIL — ${BUDGET_FILE} is missing; the measured budgets are the source every plan is held to.`);
  process.exit(1);
}
if (!fs.existsSync(ALLOWLIST_FILE)) {
  console.error(`[verify:plan-freshness] FAIL — ${ALLOWLIST_FILE} is missing; the cycle count has no source.`);
  process.exit(1);
}

const budget = JSON.parse(read(BUDGET_FILE)) as Budget;
const allowlist = JSON.parse(read(ALLOWLIST_FILE)) as unknown;
const measuredCycles = Array.isArray(allowlist)
  ? allowlist.length
  : Object.keys(allowlist as Record<string, unknown>).length;

/** `name.toLowerCase()` -> measured value, so a token is compared to the number it names. */
const measurements: Record<string, number | undefined> = {
  chunks: budget.chunkCount,
  chunkcount: budget.chunkCount,
  edges: budget.staticEdges,
  staticedges: budget.staticEdges,
  cycles: measuredCycles,
  bootchunks: budget.boot?.maxChunks,
  bootkib: budget.boot?.maxKiB,
  bootmaxkib: budget.boot?.maxKiB,
  precacheentries: budget.precacheEntries,
  precachekib: budget.precacheKiB,
  largestchunkkib: budget.largestChunkKiB,
};

if (Object.values(measurements).some((value) => value === undefined)) {
  console.error(
    `[verify:plan-freshness] FAIL — ${BUDGET_FILE} no longer carries every measured token this gate compares (${Object.entries(measurements)
      .filter(([, value]) => value === undefined)
      .map(([name]) => name)
      .join(', ')}); update the gate in the same change that reshapes the budget.`
  );
  process.exit(1);
}

/* --------------------------------------------------------------- 2. token readers */

/**
 * A token is `number` + `unit words` in either order, which is how plans actually write them:
 * "117 chunks", "chunkCount 117", "boot 31 chunks / 1,236 KiB", "precache 134 entries".
 */
interface Token {
  name: string;
  value: number;
  quoted: string;
}

const TOKEN_PATTERNS: { name: string; pattern: RegExp }[] = [
  { name: 'chunks', pattern: /(\d[\d,]*)\s+chunks\b/gi },
  { name: 'chunks', pattern: /\bchunkCount\s+(\d[\d,]*)/gi },
  { name: 'edges', pattern: /(\d[\d,]*)\s+static\s+edges\b/gi },
  { name: 'edges', pattern: /\bstaticEdges\s+(\d[\d,]*)/gi },
  { name: 'cycles', pattern: /(\d[\d,]*)\s+(?:distinct\s+)?cycles?\b/gi },
  { name: 'cycles', pattern: /(\d[\d,]*)\s+allowlisted\b/gi },
  { name: 'bootChunks', pattern: /\bboot\s+(\d[\d,]*)\s+chunks?\b/gi },
  { name: 'bootChunks', pattern: /\bboot\.maxChunks\s+(\d[\d,]*)/gi },
  { name: 'bootKiB', pattern: /\bboot\s+\d[\d,]*\s+chunks?\s*\/\s*([\d,]+)\s*KiB/gi },
  { name: 'bootKiB', pattern: /\bboot\.maxKiB\s+([\d,]+)/gi },
  { name: 'precacheEntries', pattern: /\bprecache\s+([\d,]+)\s+entries\b/gi },
  { name: 'precacheKiB', pattern: /\bprecacheKiB\s+([\d,]+)/gi },
  { name: 'precacheKiB', pattern: /\bprecache\D{0,20}?([\d,]+)\s+KiB\b/gi },
  { name: 'largestChunkKiB', pattern: /\blargest(?: code)? chunk\D{0,12}([\d,]+)\s*KiB/gi },
  { name: 'largestChunkKiB', pattern: /\blargestChunkKiB\s+([\d,]+)/gi },
];

function tokensIn(row: string): Token[] {
  // A row that records a before/after pair — "pushed the largest chunk from 366 KiB to 367 KiB" —
  // names the old measurement as history. Only the value the row says the tree has *now* can be
  // compared, so the "from … to" half is dropped before the numbers are read; without this, a row
  // that is exactly right fails the moment the change it describes lands.
  const current = row.replace(/\bfrom\s+[\d,]+\s*(?:KiB|chunks?|entries|edges?)\s+to\s+/gi, 'to ');
  const found: Token[] = [];
  for (const { name, pattern } of TOKEN_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(current)) !== null) {
      found.push({ name, value: num(match[1]), quoted: match[0] });
    }
  }
  return found;
}

/* --------------------------------------------------------------- 3. plan history */

/** The commit that first added this plan, so `[DONE]` rows can be checked against that tree. */
const firstCommit = (file: string): string | null => {
  try {
    const log = execFileSync('git', ['log', '--diff-filter=A', '--format=%H', '--', file], {
      cwd: APP_ROOT,
      encoding: 'utf8',
    }).trim();
    return log ? log.split('\n').pop() ?? null : null;
  } catch {
    // Absence is the answer: unavailable git log returns null.
    return null;
  }
};

/**
 * A shallow clone has one commit of history, so `firstCommit` resolves to HEAD and layer 2 cannot tell
 * a renamed path from a copied one. Detected once, up front, and reported instead of failed.
 */
const SHALLOW = (() => {
  try {
    return (
      execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: APP_ROOT, encoding: 'utf8' }).trim() ===
      'true'
    );
  } catch {
    // A git that cannot answer is treated as full: the check below reports the tree it cannot read.
    return false;
  }
})();

const treeFiles = (sha: string): Set<string> | null => {
  try {
    const listing = execFileSync('git', ['ls-tree', '-r', '--name-only', sha], {
      cwd: APP_ROOT,
      encoding: 'utf8',
    });
    return new Set(listing.split('\n').filter(Boolean));
  } catch {
    // Absence is the answer: unavailable git tree returns null.
    return null;
  }
};

/* --------------------------------------------------------------- 4. scan */

if (!fs.existsSync(PLANS_DIR)) {
  console.log(`[verify:plan-freshness] SKIP — ${NO_PLANS_NOTE}.`);
  process.exit(0);
}

const plans = fs.readdirSync(PLANS_DIR).filter((file) => PLAN_FILE.test(file)).sort();

/** Newest test total any plan records — the only machine-written count the repo has today. */
const recordedTotals: { file: string; total: number }[] = [];
for (const file of plans) {
  const text = fs.readFileSync(path.join(PLANS_DIR, file), 'utf8');
  const pattern = /([\d,]+)\s+tests?\b/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) recordedTotals.push({ file, total: num(match[1]) });
}
const newestTotal =
  recordedTotals.length > 0
    ? recordedTotals.reduce((best, entry) => (entry.total > best.total ? entry : best))
    : null;

for (const file of plans) {
  const relative = path.posix.join(PLANS_LABEL, file);
  // Plans in staging were copied from A3-5's docs/plans, so their first commit is found under
  // that A3-5 path; a staging-only plan with no such commit gets the advice line below instead.
  const planGitPath = path.posix.join('docs', 'plans', file);
  const text = fs.readFileSync(path.join(PLANS_DIR, file), 'utf8');
  const lines = text.split(/\r?\n/);
  const createdAt = SHALLOW ? null : lines.filter((line) => STATUS_ROW.test(line)).length > 0 ? firstCommit(planGitPath) : null;
  const createdTree = createdAt ? treeFiles(createdAt) : null;
  if (SHALLOW) {
    advice.push(
      'the history is shallow (`git rev-parse --is-shallow-repository` reports true), so a plan\'s first commit resolves to HEAD and the DONE-path first-commit comparison did not run — run this on a full clone to check it'
    );
  } else if (createdTree === null) {
    advice.push(`${relative}: cannot read the tree at the plan's first commit — the DONE-path check was skipped`);
  }
  checked.push(
    `${file}: ${lines.filter((line) => STATUS_ROW.test(line)).length} row(s) at ${SHALLOW ? 'shallow clone, no first commit' : createdAt?.slice(0, 7) ?? 'unknown'}`
  );

  let openRows = 0;
  const planCommands: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const row = STATUS_ROW.exec(lines[index]);
    if (!row) continue;
    rowsRead += 1;
    const state = row[1];
    const body = row[2];
    const where = `${relative}:${index + 1}`;

    if (state !== 'DONE') {
      openRows += 1;
      for (const command of citedCommands(body)) {
        if (!planCommands.includes(command)) planCommands.push(command);
      }
      const bare = bareFigure(body);
      if (bare !== null) {
        advice.push(
          `${where} quotes "${bare}" with no command beside it — name the command that prints it, so the next chat can re-run the number instead of trusting it`
        );
      }
    }

    for (const token of tokensIn(state === 'DONE' ? '' : body)) {
      const measured = measurements[token.name.toLowerCase()];
      if (measured === undefined) continue;
      if (token.value !== measured) {
        problems.push(
          `${where} quotes "${token.quoted.trim()}" but the tree measures ${measured} — re-measure (npm run build && npm run verify:chunks) and correct the row, never the gate`
        );
      }
    }

    // Paths are read from the row's label — everything before the first ` | `, which by convention
    // is the file list the step touches. The body explains the work and may name a file it found
    // missing, which must not read as a claim to have edited it.
    const label = body.split(' | ')[0];
    PATH_TOKEN.lastIndex = 0;
    let pathMatch: RegExpExecArray | null;
    const named = new Set<string>();
    while ((pathMatch = PATH_TOKEN.exec(label)) !== null) {
      named.add(pathMatch[0].replace(/[.,;:)]+$/, '').replace(/[-*]+$/, ''));
    }
    for (const candidate of named) {
      if (candidate.includes('*')) continue;
      const existsNow = fs.existsSync(path.join(process.cwd(), candidate));
      if (state !== 'DONE') {
        if (!existsNow && !CREATION_VERB.test(body)) {
          advice.push(
            `${where} is ${state} and names ${candidate}, which does not exist and the row does not say it will be created — a renamed or truncated path reads exactly like this; confirm the row still names the right file`
          );
        }
        continue;
      }
      if (existsNow) continue;
      // Layer 2 is the one check that needs history; the ADVICE line above already said so.
      if (SHALLOW) continue;
      // A staging-only plan has no A3-5 first commit to compare against; advice reports the skip.
      if (createdTree === null) continue;
      if (createdTree.has(candidate)) continue;
      if (recordsDeletion(body)) {
        advice.push(
          `${where} is DONE and names ${candidate}, which is gone — the row records the deletion, so this is history; drop the path from the label if a later reader should not look for it`
        );
        continue;
      }
      problems.push(
        `${where} is DONE but names ${candidate}, which is gone now and was never in this plan's first commit — a DONE row cannot have completed work on a path the plan never saw; check the row against the commit that did the work`
      );
    }

    // Only an open row that makes ONE claim is advised: a DONE row is history, and a row quoting a
    // series of totals (the coverage plan's milestone table) is a progression, not a stale number.
    const totals = [...body.matchAll(/([\d,]+)\s+tests?\b/gi)].map((match) => num(match[1]));
    if (state !== 'DONE' && totals.length === 1 && newestTotal) {
      const [quoted] = totals;
      if (quoted < newestTotal.total) {
        advice.push(
          `${where} quotes ${quoted.toLocaleString('en-US')} tests; the newest total the repo records is ${newestTotal.total.toLocaleString('en-US')} (${newestTotal.file}) — harmless drift, worth a one-line correction`
        );
      }
    }
  }

  if (openRows > 0) {
    planSummaries.push({ file: relative, openRows, commands: planCommands });
  }
}

/* --------------------------------------------------------------- 5. report */

if (VERBOSE) {
  for (const line of checked) console.log(`[verify:plan-freshness] read ${line}`);
}

// The commands each open plan cites, so a reader can re-run a number without reading the plan (B2).
for (const line of planCommandLines(planSummaries)) console.log(line);

// Advice is capped: a plan naming the files it will create is normal, and a wall of notes is how a
// useful gate gets ignored. The count stays in the last advice line so nothing is hidden.
const ADVICE_CAP = 12;
const uniqueAdvice = [...new Set(advice)];
const shownAdvice = VERBOSE ? uniqueAdvice : uniqueAdvice.slice(0, ADVICE_CAP);
for (const note of shownAdvice) console.log(`[verify:plan-freshness] ADVICE ${note}`);
if (uniqueAdvice.length > shownAdvice.length) {
  console.log(
    `[verify:plan-freshness] ADVICE … ${uniqueAdvice.length - shownAdvice.length} more note(s) withheld; --verbose shows them all`
  );
}

if (problems.length > 0) {
  console.error(`[verify:plan-freshness] FAIL — ${problems.length} stale plan claim(s):`);
  for (const problem of problems.slice(0, 40)) console.error(`  - ${problem}`);
  if (problems.length > 40) console.error(`  … ${problems.length - 40} more`);
  process.exit(1);
}

const source = newestTotal
  ? `test totals compared to ${newestTotal.total.toLocaleString('en-US')} recorded in ${newestTotal.file}`
  : 'no plan records a test total yet';
console.log(
  `[verify:plan-freshness] PASS — ${rowsRead} row(s) in ${plans.length} plan(s) match the measured tree (${budget.chunkCount} chunks, ${budget.staticEdges} static edges, ${measuredCycles} allowed cycles, boot ${budget.boot?.maxChunks} / ${budget.boot?.maxKiB} KiB); ${source}.`
);
