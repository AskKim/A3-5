/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run plans:index` rewrites the counts and the per-plan table near the top
 * of `docs/agent/state/REMAINING_WORK.md` from the files in `docs/plans/`. Use `-- --check` to ask whether
 * the page is current without writing it; `verify:remaining-work` runs that check in `verify:gates`,
 * so a plan that is added, finished or claimed cannot leave the page behind.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The queue page used to be hand-built, and it drifted: it still listed a plan that had been finished
 * and deleted, and it named 6 plans when `docs/plans/` held 31. This script owns the two places on the
 * page that describe the folder — the provenance counts and sections 1–3 (holds, open plans, quiet
 * claims) — and leaves every other section hand-written, because a ledger correction is history, not
 * a measurement.
 *
 * Only text between the `<!-- generated:...:start -->` / `<!-- ...:end -->` markers is rewritten, so a
 * human edit outside them survives. Each plan's row counts come from its own status rows; its claim
 * state comes from `src/domain/planClaims.ts`, the same functions `verify:plans` and `plans:claim`
 * use, so the page cannot disagree with the gate about who holds what.
 *
 * Exit: 0 current (or written), 1 drift with `--check`, 2 the page lost its markers.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  PLAN_CLAIM_QUIET_HOURS,
  parsePlanClaim,
  planClaimState,
  type PlanClaim,
  type PlanClaimState,
} from '../src/domain/planClaims';
import { NO_PLANS_NOTE, findPlansRoot, plansClaimsDir } from './lib/plans-root';

const ROOT = process.cwd();
const plansRoot = findPlansRoot(ROOT);
const PLANS_DIR = plansRoot?.root ?? '';
const PLANS_LABEL = plansRoot?.relative ?? 'docs/plans';
const CLAIMS_DIR = plansClaimsDir(ROOT);
const PAGE = path.join(ROOT, 'docs/agent/state/REMAINING_WORK.md');
const PLAN_FILE = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;
const ROW = /^\s*-\s*\[(TODO|WIP|DONE|OWNER)\]/gm;
const BLOCKED = /\(blocked: ([^)]+)\)/g;

/** The generated regions, in page order. A marker pair that goes missing fails the check. */
const REGIONS = {
  counts: {
    start: '<!-- generated:remaining-work:counts:start -->',
    end: '<!-- generated:remaining-work:counts:end -->',
  },
  queue: {
    start: '<!-- generated:remaining-work:queue:start -->',
    end: '<!-- generated:remaining-work:queue:end -->',
  },
} as const;

interface PlanEntry {
  file: string;
  slug: string;
  goal: string | undefined;
  open: number;
  done: number;
  owner: number;
  claimedBy: string | undefined;
  state: PlanClaimState;
  ageHours: number;
  blocker: string | null;
}

function scalar(text: string, key: string): string | undefined {
  const match = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(text);
  if (!match) return undefined;
  let value = match[1].trim();
  // A plan may write its goal as a folded or literal block (`goal: >-` then indented lines); joining
  // those lines is what stops a row from printing the bare `>-` marker as its summary.
  if (/^[>|][+-]?$/.test(value)) {
    const collected: string[] = [];
    const rest = text.slice(match.index + match[0].length).split('\n').slice(1);
    for (const raw of rest) {
      if (raw.trim() === '') continue;
      if (!/^\s+/.test(raw)) break;
      collected.push(raw.trim());
    }
    value = collected.join(' ');
  } else if (value.startsWith('"')) {
    const end = value.lastIndexOf('"');
    if (end > 0) value = value.slice(1, end).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return value.replace(/\s+/g, ' ').trim() || undefined;
}

function slugOf(file: string): string {
  return file.replace(/\.yaml$/, '');
}

/** The plan's goal as one short line: first sentence, cut at a word boundary past 140 characters. */
function summaryOf(goal: string | undefined, slug: string): string {
  if (!goal) return slug;
  const [first] = goal.split(/(?<=[.!?])\s+/);
  const flat = first.replace(/\s+/g, ' ').trim();
  if (flat.length <= 140) return flat;
  const cut = flat.slice(0, 140);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : 140)}…`;
}

function readClaims(): Map<string, PlanClaim> {
  const claims = new Map<string, PlanClaim>();
  if (!fs.existsSync(CLAIMS_DIR)) return claims;
  for (const file of fs.readdirSync(CLAIMS_DIR).filter((name) => name.endsWith('.json')).sort()) {
    const plan = file.replace(/\.json$/, '');
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(CLAIMS_DIR, file), 'utf8'));
    } catch {
      // verify:plans owns the failure line for a malformed claim; this page just omits it.
      continue;
    }
    const parsed = parsePlanClaim(raw, plan);
    if (typeof parsed === 'string') continue;
    claims.set(plan, parsed);
  }
  return claims;
}

function readPlans(now: number): PlanEntry[] {
  const claims = readClaims();
  const files = fs.existsSync(PLANS_DIR)
    ? fs.readdirSync(PLANS_DIR).filter((file) => PLAN_FILE.test(file)).sort()
    : [];
  return files.map((file) => {
    const text = fs.readFileSync(path.join(PLANS_DIR, file), 'utf8');
    const slug = slugOf(file);
    const rows = [...text.matchAll(ROW)].map((match) => match[1]);
    const claimedBy = scalar(text, 'claimed_by');
    const claim = claims.get(slug) ?? null;
    const verdict = planClaimState(claimedBy, claim, now);
    const blocked = new Set([...text.matchAll(BLOCKED)].map((match) => match[1].trim()));
    return {
      file,
      slug,
      goal: scalar(text, 'goal'),
      open: rows.filter((row) => row === 'TODO' || row === 'WIP').length,
      done: rows.filter((row) => row === 'DONE').length,
      owner: rows.filter((row) => row === 'OWNER').length,
      claimedBy,
      state: verdict.state,
      ageHours: verdict.ageHours,
      blocker: scalar(text, 'blocker') ?? (blocked.size > 0 ? [...blocked].join(', ') : null),
    };
  });
}

const GROUP_ORDER = ['workorder', 'handoff', 'plan'] as const;

function groupOf(slug: string): number {
  const index = GROUP_ORDER.findIndex((prefix) => slug.startsWith(`${prefix}-`));
  return index === -1 ? GROUP_ORDER.length : index;
}

function stateText(entry: PlanEntry): string {
  // No heartbeat age here: the page must read the same at 08:00 and 09:00, or every landing in
  // between would fail the drift gate over a number that only `plans:claim -- list` needs.
  switch (entry.state) {
    case 'claimed':
      return `claimed by \`${entry.claimedBy ?? 'nobody'}\``;
    case 'quiet':
      return `quiet claim \`${entry.claimedBy ?? 'nobody'}\`, scored free`;
    case 'unclaimed':
      return 'marker with no claim file — `verify:plans` fails on it';
    case 'mismatch':
      return 'marker and claim disagree — `verify:plans` fails on it';
    case 'orphan-claim':
      return 'claim file with no marker — `verify:plans` fails on it';
    default:
      return entry.owner > 0 ? `free, ${entry.owner} \`[OWNER]\` row(s)` : 'free';
  }
}

function rowsCell(entry: PlanEntry): string {
  const extras = [
    entry.done > 0 ? `${entry.done} \`[DONE]\`` : '',
    entry.owner > 0 ? `${entry.owner} \`[OWNER]\`` : '',
  ].filter(Boolean);
  return extras.length > 0 ? `${entry.open} (${extras.join(', ')})` : `${entry.open}`;
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|');
}

function buildCountsBlock(entries: PlanEntry[]): string {
  const open = entries.filter((entry) => entry.open > 0);
  const closed = entries.filter((entry) => entry.open === 0);
  const totals = open.reduce(
    (sum, entry) => ({
      open: sum.open + entry.open,
      done: sum.done + entry.done,
      owner: sum.owner + entry.owner,
      claimed: sum.claimed + (entry.state === 'claimed' ? 1 : 0),
      quiet: sum.quiet + (entry.state === 'quiet' ? 1 : 0),
    }),
    { open: 0, done: 0, owner: 0, claimed: 0, quiet: 0 }
  );
  const summary =
    `**Provenance.** This block and sections 1-3 are generated from \`${PLANS_LABEL}/*.yaml\` and ` +
    '\`docs/plans/claims/*.json\` by `npm run plans:index -- --write`; `npm run verify:remaining-work` ' +
    'fails when the page and the folder disagree, so they are not hand-built. On this tip: ' +
    `**${open.length} open plan files, ${totals.open} open rows (${totals.done} \`[DONE]\`, ` +
    `${totals.owner} \`[OWNER]\`), ${totals.claimed} claimed, ${totals.quiet} quiet**` +
    ` of ${entries.length} plan files in the folder, with an ${PLAN_CLAIM_QUIET_HOURS}h claim window.` +
    ' How to pick one up, in plain English: **Admin → Agent expectations** ' +
    '(`src/app/adminDocs/AGENT_EXPECTATIONS.md`).';
  const stale =
    closed.length > 0
      ? ` ${closed.length} file(s) have no open row and must be deleted: ` +
        `${closed.map((entry) => `\`${entry.slug}\``).join(', ')}.`
      : '';
  return summary + stale;
}

function buildQueueBlock(entries: PlanEntry[]): string {
  const open = entries
    .filter((entry) => entry.open > 0)
    .sort((left, right) => groupOf(left.slug) - groupOf(right.slug) || left.slug.localeCompare(right.slug));
  const live = open.filter((entry) => entry.state === 'claimed');
  const quiet = open.filter((entry) => entry.state === 'quiet');
  const free = open.length - live.length - quiet.length;
  const workorders = open.filter((entry) => entry.slug.startsWith('workorder-')).length;
  const blocked = open.filter((entry) => entry.blocker !== null);

  const holds = live.length === 0
    ? 'No plan file carries a live `claimed_by:` on this tip.'
    : `${live.length} plan file${live.length === 1 ? ' is' : 's are'} held by a live claim: ${live
        .map((entry) => `\`${entry.slug}\` by \`${entry.claimedBy ?? 'nobody'}\``)
        .join(', ')}.`;
  const quietNote = quiet.length === 0
    ? live.length === 0
      ? ' No claim is quiet either, so every open plan is free to claim.'
      : ' No claim is quiet, so every other open plan is free to claim.'
    : ` ${quiet.length} quiet claim${quiet.length === 1 ? ' is' : 's are'} scored free: ${quiet
        .map((entry) => `\`${entry.slug}\` (\`${entry.claimedBy ?? 'nobody'}\`)`)
        .join(', ')}.`;

  const lines = [
    '## 1. Holds',
    '',
    `${holds}${quietNote}`,
    '',
    '## 2. Open plans',
    '',
    `**${open.length} plan files are open: ${workorders} are run-sized \`workorder-*\` slices, the rest are \`handoff-*\` campaigns. ${free} are free to claim${live.length > 0 ? ` and ${live.length} hold${live.length === 1 ? 's' : ''} a live claim` : ''}.** Row-level detail lives in the plan file, never here: a plan file wins over a row on this page.`,

    '',
    '| Plan | Rows open | What it covers | State |',
    '| --- | --- | --- | --- |',
    ...open.map(
      (entry) =>
        `| \`${entry.slug}\` | ${rowsCell(entry)} | ${cell(summaryOf(entry.goal, entry.slug))} | ${cell(stateText(entry))} |`
    ),
    '',
    'Two rules decide where a row belongs. Owner-only work is never a `[TODO]`: it is',
    '`[OWNER] <file_path> | owner: <register-row-id> | <what only the owner can do>` in the plan, and the',
    'work itself lives in `src/domain/humanAttentionRegister.ts` (`verify:plans` checks the id exists).',
    `\`${PLANS_LABEL}/*.md\` files are outside that gate: \`verify:plans\` reads top-level \`${PLANS_LABEL}/*.yaml\` only`,
    '(`workorder-*`, `handoff-*` and legacy `plan-*`), so the five `v4-engine-prep-set-*-of-5-*.md` files,',
    '`ai-studio-secrets-setup-guide.md` and `suggestions-backlog.md` are not counted above and are not listed',
    'in the table.',
    '',
    '## 3. Quiet claims',
    '',
    quiet.length === 0
      ? 'A quiet claim is a claim whose heartbeat is older than the 8-hour window, so `verify:plans` scores it free and `claim` will adopt it. No claim is quiet on this tip.'
      : `A quiet claim is a claim whose heartbeat is older than the 8-hour window, so \`verify:plans\` scores it free and \`claim\` will adopt it. On this tip: ${quiet
          .map((entry) => `\`${entry.slug}\` (\`${entry.claimedBy ?? 'nobody'}\`)`)
          .join(', ')}.`,
  ];
  if (blocked.length > 0) {
    lines.push(
      '',
      'Blocked on this tip:',
      ...blocked.map((entry) => `- \`${entry.slug}\` — ${entry.blocker ?? 'blocked'}`)
    );
  }
  return lines.join('\n');
}

function replaceRegion(text: string, region: { start: string; end: string }, body: string): string | null {
  const start = text.indexOf(region.start);
  const end = text.indexOf(region.end, start + region.start.length);
  if (start === -1 || end === -1) return null;
  const tail = text.slice(end + region.end.length).replace(/^\n+/, '');
  return `${text.slice(0, start + region.start.length)}\n\n${body.trim()}\n\n${region.end}\n\n${tail}`;
}

function expectedPage(text: string, entries: PlanEntry[]): string | null {
  const withCounts = replaceRegion(text, REGIONS.counts, buildCountsBlock(entries));
  if (withCounts === null) return null;
  return replaceRegion(withCounts, REGIONS.queue, buildQueueBlock(entries));
}

const args = process.argv.slice(2);
if (!plansRoot) {
  console.log(`[remaining-work] SKIP — ${NO_PLANS_NOTE}.`);
  process.exit(0);
}

const WRITE = args.includes('--write');
const now = Date.now();
const page = fs.readFileSync(PAGE, 'utf8');
const entries = readPlans(now);
const expected = expectedPage(page, entries);

if (expected === null) {
  console.error(
    '[remaining-work] FAIL — docs/agent/state/REMAINING_WORK.md is missing one of its generated-region markers; restore them from git before regenerating.'
  );
  process.exit(2);
}

const open = entries.filter((entry) => entry.open > 0).length;
const summary = `${open} open plan file(s) of ${entries.length}, ${PLAN_CLAIM_QUIET_HOURS}h claim window`;

if (expected === page) {
  console.log(`[remaining-work] PASS — docs/agent/state/REMAINING_WORK.md matches ${PLANS_LABEL} (${summary}).`);
  process.exit(0);
}

if (WRITE) {
  fs.writeFileSync(PAGE, expected);
  console.log(`[remaining-work] WROTE docs/agent/state/REMAINING_WORK.md (${summary}).`);
  process.exit(0);
}

const pageLines = page.split('\n');
const expectedLines = expected.split('\n');
const firstDiff = pageLines.findIndex((line, index) => line !== expectedLines[index]);
const lineNumber = firstDiff === -1 ? Math.min(pageLines.length, expectedLines.length) : firstDiff + 1;
console.error(
  `[remaining-work] FAIL — docs/agent/state/REMAINING_WORK.md no longer matches ${PLANS_LABEL} (${summary}).`
);
console.error(`  - first difference at line ${lineNumber}:`);
console.error(`    page:     ${JSON.stringify(pageLines[firstDiff] ?? '(missing line)')}`);
console.error(`    expected: ${JSON.stringify(expectedLines[firstDiff] ?? '(extra line on the page)')}`);
console.error('  - Fix: `npm run plans:index -- --write`, then land the page with the plan change that moved it.');
process.exit(1);
