/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reading half of `npm run start:here`. It turns the repo's own files into
 * the facts a new teammate needs before touching anything, with no prose of its own: which files to
 * read first, where `main` and the working tree are, how many plans are open, claimed or quiet, what
 * the owner still has to answer, how many gates exist and whether they pass, the coverage floors, and
 * the install ceilings.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers for `scripts/start-here.ts`: no file system and no child process, so
 * `src/app/__tests__/startHere.test.ts` can feed each one a fixture and a missing source throws
 * instead of printing a guess. The claim arithmetic is imported from `src/domain/planClaims.ts`
 * rather than re-derived, so the quiet window and the claim schema cannot drift from `plan-claim.ts`.
 */
import {
  PLAN_CLAIM_QUIET_HOURS,
  parsePlanClaim,
  planClaimAgeHours,
} from '../../src/domain/planClaims';

export interface RepoState {
  readonly branch: string;
  readonly head: string;
  readonly mainTip: string;
  readonly dirty: number;
}

export interface PlanState {
  readonly open: number;
  readonly openSteps: number;
  readonly claimed: number;
  readonly quiet: number;
  readonly free: number;
}

export interface OwnerState {
  readonly open: number;
  readonly hard: number;
  readonly soft: number;
}

export interface GateState {
  readonly count: number;
  readonly outcome: 'PASS' | 'FAIL' | 'not run';
  readonly detail: string;
}

export interface CoverageState {
  readonly areas: readonly { name: string; lines: number }[];
  readonly lastRun: string | null;
}

export interface InstallState {
  readonly keeperPrecacheKiB: number;
  readonly keeperEntries: number;
  readonly keeperBootKiB: number;
  readonly keeperBootChunks: number;
  readonly devPrecacheKiB: number;
  readonly devEntries: number;
  readonly build: 'present' | 'missing';
}

export interface StartHereState {
  readonly reading: readonly string[];
  readonly repo: RepoState;
  readonly plans: PlanState;
  readonly plansLabel?: string;
  readonly owner: OwnerState;
  readonly gates: GateState;
  readonly coverage: CoverageState;
  readonly install: InstallState;
}

/** A source this command cannot read is a broken checkout, not a quiet zero. */
export function required<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) {
    throw new Error(`${what} is missing — this command reads it instead of guessing`);
  }
  return value;
}

/**
 * The three files the reading map puts first, in its own order. It reads §1 of
 * `docs/agent/rules/AGENT_READING_MAP.md`, so a new first file edits the map, not this command.
 */
export function parseReadingOrder(markdown: string): string[] {
  const section = /^##\s+1\.[^\n]*\n([\s\S]*?)(?=^##\s)/m.exec(markdown);
  if (!section) throw new Error('docs/agent/rules/AGENT_READING_MAP.md has no "## 1." reading-order section');
  const files = [...section[1].matchAll(/^\s*\d+\.\s+`([^`]+)`/gm)].map((match) => match[1]);
  if (files.length === 0) {
    throw new Error('the reading-order section of AGENT_READING_MAP.md names no numbered file');
  }
  return files;
}

/** The gate list, or a throw: a list with no entries would verify nothing and read as green. */
export function parseGates(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new Error('scripts/gates.json holds no gate entries');
  const entries: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string' || entry.trim() === '') {
      throw new Error('scripts/gates.json holds a non-string or empty entry');
    }
    entries.push(entry.trim());
  }
  return entries;
}

const OPEN_STEP = /^\s*-\s*\[(?:WIP|TODO)\]/gm;
const CLAIMED_BY = /^claimed_by:[ \t]*(\S+)/m;

/** One plan file: how many open steps it holds and which label claims it, if any. */
export function planFacts(text: string): { openSteps: number; claimedBy?: string } {
  const claimed = CLAIMED_BY.exec(text);
  return { openSteps: (text.match(OPEN_STEP) ?? []).length, claimedBy: claimed ? claimed[1] : undefined };
}

/** Totals across the plan folder, with a claim past the quiet window counted out of `claimed`. */
export function sumPlans(
  plans: readonly { openSteps: number; claimedBy?: string }[],
  claims: readonly { plan: string; raw: unknown }[],
  now: number
): PlanState {
  let open = 0;
  let openSteps = 0;
  for (const plan of plans) {
    if (plan.openSteps > 0) open += 1;
    openSteps += plan.openSteps;
  }
  let claimed = 0;
  let quiet = 0;
  for (const { plan, raw } of claims) {
    const parsed = parsePlanClaim(raw, plan);
    if (typeof parsed === 'string') continue;
    if (planClaimAgeHours(parsed, now) > PLAN_CLAIM_QUIET_HOURS) quiet += 1;
    else claimed += 1;
  }
  return { open, openSteps, claimed, quiet, free: Math.max(0, open - claimed - quiet) };
}

/** The two tier counts the owner register already carries. */
export function sumOwnerRows(rows: readonly { tier: 'hard' | 'soft' }[]): OwnerState {
  return {
    open: rows.length,
    hard: rows.filter((row) => row.tier === 'hard').length,
    soft: rows.filter((row) => row.tier === 'soft').length,
  };
}

/** Every per-area coverage floor in `vitest.config.ts`, lowest `lines` first. */
export function parseCoverageFloors(config: string): { name: string; lines: number }[] {
  const floors = [...config.matchAll(/'(src\/[^']+)\/?\*\*':\s*\{[^}]*lines:\s*(\d+)/g)].map((match) => ({
    name: match[1],
    lines: Number(match[2]),
  }));
  if (floors.length === 0) throw new Error('vitest.config.ts holds no per-area coverage floor');
  return floors.sort((a, b) => a.lines - b.lines);
}

/** The four keeper numbers and the dev preview's own block. */
export function parseInstall(raw: unknown): InstallState {
  const budget = raw as {
    precacheKiB?: unknown;
    precacheEntries?: unknown;
    boot?: { maxKiB?: unknown; maxChunks?: unknown };
    devPreview?: { precacheKiB?: unknown; precacheEntries?: unknown };
  };
  const number = (value: unknown, what: string): number => {
    if (typeof value !== 'number') throw new Error(`scripts/chunk-budget.json has no ${what}`);
    return value;
  };
  return {
    keeperPrecacheKiB: number(budget.precacheKiB, 'precacheKiB'),
    keeperEntries: number(budget.precacheEntries, 'precacheEntries'),
    keeperBootKiB: number(budget.boot?.maxKiB, 'boot.maxKiB'),
    keeperBootChunks: number(budget.boot?.maxChunks, 'boot.maxChunks'),
    devPrecacheKiB: number(budget.devPreview?.precacheKiB, 'devPreview.precacheKiB'),
    devEntries: number(budget.devPreview?.precacheEntries, 'devPreview.precacheEntries'),
    build: 'missing',
  };
}

const line = (label: string, text: string) => `  ${label.padEnd(16)}${text}`;

/** The whole report, in the order a new teammate needs it. */
export function renderStartHere(state: StartHereState): string {
  const out: string[] = [];
  out.push('[start:here] The Free Pedigree Project — the repo state a new teammate needs');
  out.push('');
  out.push('Read first (docs/agent/rules/AGENT_READING_MAP.md §1), in this order:');
  state.reading.forEach((file, index) => out.push(`  ${index + 1}. ${file}`));
  out.push('  Then run `npm run rules:load` once in this session.');
  out.push('');
  out.push('Repo');
  out.push(line('branch', state.repo.branch));
  out.push(line('this tree', state.repo.head));
  out.push(line('main', state.repo.mainTip));
  out.push(
    line(
      'working tree',
      state.repo.dirty === 0 ? 'clean' : `${state.repo.dirty} changed path(s) — not clean`
    )
  );
  out.push('');
  out.push(`Plans (${state.plansLabel ?? 'docs/plans'}/)`);
  out.push(
    line(
      'open',
      `${state.plans.open} plan file(s), ${state.plans.openSteps} open step(s): ${state.plans.claimed} claimed, ${state.plans.quiet} quiet, ${state.plans.free} free`
    )
  );
  out.push('');
  out.push('Owner rows (src/domain/humanAttentionRegister.ts)');
  out.push(line('open', `${state.owner.open}: ${state.owner.hard} hard, ${state.owner.soft} soft`));
  out.push('');
  out.push('Gates (scripts/gates.json)');
  out.push(line('entries', `${state.gates.count}`));
  out.push(line('outcome', `${state.gates.outcome}${state.gates.detail ? ` — ${state.gates.detail}` : ''}`));
  out.push('');
  out.push('Coverage (vitest.config.ts floors)');
  const lowest = state.coverage.areas[0];
  out.push(
    line(
      'floors',
      `${state.coverage.areas.length} area(s); lowest lines floor ${lowest ? `${lowest.lines}% on ${lowest.name}` : 'none'}`
    )
  );
  out.push(line('last run', state.coverage.lastRun ?? 'none here — run `npm run verify:coverage`'));
  out.push('');
  out.push('Install budget (scripts/chunk-budget.json)');
  out.push(
    line(
      'keeper',
      `${state.install.keeperPrecacheKiB} KiB precache / ${state.install.keeperEntries} entries; boot ${state.install.keeperBootKiB} KiB / ${state.install.keeperBootChunks} chunks`
    )
  );
  out.push(
    line(
      'dev preview',
      `${state.install.devPrecacheKiB} KiB precache / ${state.install.devEntries} entries`
    )
  );
  out.push(line('built dist', state.install.build === 'present' ? 'present' : 'missing — run `npm run build` to measure it'));
  out.push('');
  out.push('Next: `docs/agent/rules/START_HERE.md` says what this report means and where to go after it.');
  return out.join('\n');
}
