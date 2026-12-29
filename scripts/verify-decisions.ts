/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the decision ledger — every entry complete, every date real, every
 * pointer and gate naming something that exists, and every gated decision still true on disk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Decision-ledger gate (`npm run verify:decisions`, `scripts/verify-decisions.ts`). The ledger is
 * build-excluded JSON under `docs/decisions/`; `tsx` is its only reader, so no bundler, app code or
 * hidden module touches it. `validateDecisions` is exported for the unit test beside the domain.
 *
 * Fails on: a bad schema or `version`, a non-unique `id`, a `decidedOn` that is not a real calendar
 * date, `superseded` without a `supersededBy` naming an existing id, `supersededBy` on an active row,
 * a `rule`/`gated` row without an existing `where`, a `gate` that is not a `package.json` script,
 * `invariants` outside a `gated` row, a `gated` row with neither a gate nor invariants, and an active
 * `gated` invariant whose required substring is missing or whose forbidden substring is present.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireEngineSubmodule } from './lib/framework-paths';

type DecisionLevel = 'soft' | 'rule' | 'gated';
type DecisionStatus = 'active' | 'superseded';

interface DecisionInvariant {
  filePath: string;
  requiredSubstrings: string[];
  forbiddenSubstrings?: string[];
}

interface DecisionRecord {
  id: string;
  decidedOn: string;
  decision: string;
  why: string;
  level: DecisionLevel;
  status: DecisionStatus;
  supersededBy?: string;
  where?: string;
  gate?: string;
  invariants?: DecisionInvariant[];
}

export interface DecisionLedger {
  version: number;
  decisions: DecisionRecord[];
}

const LEVELS: readonly string[] = ['soft', 'rule', 'gated'];
const STATUSES: readonly string[] = ['active', 'superseded'];
const ID_PATTERN = /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * True only for a real calendar date written as `YYYY-MM-DD`.
 *
 * The gate's own copy, so this check does not depend on a domain module: a shape regex alone let
 * `2026-13-45` through, while a UTC round-trip rejects an impossible month or day and still accepts
 * a real leap day.
 */
function isRealCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day
  );
}

function filled(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function readText(
  repoRoot: string,
  relPath: string,
  cache?: Map<string, string | null>
): string | null {
  const absolute = path.join(repoRoot, relPath);
  if (cache?.has(absolute)) return cache.get(absolute) ?? null;
  const text = fs.existsSync(absolute) ? fs.readFileSync(absolute, 'utf8') : null;
  cache?.set(absolute, text);
  return text;
}

/** Every problem in the ledger, as one human-readable line each; an empty list is a valid ledger. */
export function validateDecisions(
  ledger: unknown,
  repoRoot: string,
  scripts: Readonly<Record<string, string>>,
  fileTextCache: Map<string, string | null> = new Map()
): string[] {
  const problems: string[] = [];
  if (typeof ledger !== 'object' || ledger === null || Array.isArray(ledger)) {
    return ['the ledger is not a JSON object'];
  }
  const entries = (ledger as { decisions?: unknown }).decisions;
  const version = (ledger as { version?: unknown }).version;
  if (version !== 1) problems.push(`version must be 1, found ${JSON.stringify(version)}`);
  if (!Array.isArray(entries) || entries.length === 0) {
    problems.push('decisions must be a non-empty array');
    return problems;
  }

  const rows = entries as DecisionRecord[];
  const ids = new Set<string>();
  for (const row of rows) {
    const label = typeof row?.id === 'string' ? row.id : '<missing id>';
    const keys = Object.keys(row ?? {});
    if (!filled(row?.id) || !ID_PATTERN.test(row.id)) {
      problems.push(`${label}: id must be a kebab date+slug`);
      continue;
    }
    if (ids.has(row.id)) problems.push(`${label}: duplicate id`);
    ids.add(row.id);
    if (!filled(row.decidedOn) || !isRealCalendarDate(row.decidedOn)) {
      problems.push(`${label}: decidedOn is not a real calendar date`);
    }
    if (row.id.slice(0, 10) !== row.decidedOn) {
      problems.push(`${label}: id must begin with its decidedOn date`);
    }
    if (!filled(row.decision)) problems.push(`${label}: decision is required`);
    if (!filled(row.why)) problems.push(`${label}: why is required`);
    if (!LEVELS.includes(row.level)) problems.push(`${label}: level must be one of ${LEVELS.join(', ')}`);
    if (!STATUSES.includes(row.status)) problems.push(`${label}: status must be one of ${STATUSES.join(', ')}`);
    for (const key of keys) {
      if (!['id', 'decidedOn', 'decision', 'why', 'level', 'status', 'supersededBy', 'where', 'gate', 'invariants'].includes(key)) {
        problems.push(`${label}: unknown field ${key}`);
      }
    }
    if (row.level !== 'gated' && row.invariants !== undefined) {
      problems.push(`${label}: invariants are only allowed on a gated row`);
    }
    if (row.status === 'active' && row.supersededBy !== undefined) {
      problems.push(`${label}: an active row cannot name supersededBy`);
    }
    const where = row.where;
    if (typeof where === 'string' && where.trim().length > 0) {
      // A repo-qualified path (`AskKim/buffy ...`) names a file in another repository,
      // so it cannot be checked against this checkout's tree.
      const otherRepo = /^AskKim\/[A-Za-z0-9._-]+\s+\S/.test(where);
      if (!otherRepo && readText(repoRoot, where, fileTextCache) === null) problems.push(`${label}: where does not exist: ${where}`);
    } else if (row.level === 'rule' || row.level === 'gated') {
      problems.push(`${label}: ${row.level} rows require where`);
    }
    if (row.gate !== undefined) {
      if (!filled(row.gate)) problems.push(`${label}: gate must be a script name`);
      else if (!Object.hasOwn(scripts, row.gate)) problems.push(`${label}: gate is not a package.json script: ${row.gate}`);
    }
    if (row.level === 'gated' && row.gate === undefined && !Array.isArray(row.invariants)) {
      problems.push(`${label}: a gated row needs a gate, invariants, or both`);
    }
    for (const invariant of Array.isArray(row.invariants) ? row.invariants : []) {
      const filePath = invariant?.filePath;
      const required = Array.isArray(invariant?.requiredSubstrings) ? invariant.requiredSubstrings : [];
      if (typeof filePath !== 'string' || filePath.trim().length === 0 || required.length === 0) {
        problems.push(`${label}: every invariant needs filePath and requiredSubstrings`);
        continue;
      }
      if (row.status === 'superseded') continue;
      const text = readText(repoRoot, filePath, fileTextCache);
      if (text === null) {
        problems.push(`${label}: invariant file does not exist: ${filePath}`);
        continue;
      }
      for (const needle of required) {
        if (!text.includes(needle)) problems.push(`${label}: ${filePath} no longer contains ${JSON.stringify(needle)}`);
      }
      for (const needle of invariant.forbiddenSubstrings ?? []) {
        if (text.includes(needle)) problems.push(`${label}: ${filePath} still contains ${JSON.stringify(needle)}`);
      }
    }
  }

  for (const row of rows) {
    if (row?.status !== 'superseded') continue;
    const target = row.supersededBy;
    if (typeof target !== 'string' || target.trim().length === 0) {
      problems.push(`${row.id}: superseded rows require supersededBy`);
    } else if (!ids.has(target)) {
      problems.push(`${row.id}: supersededBy names no decision: ${target}`);
    }
  }

  return problems;
}

function main(): void {
  const repoRoot = process.cwd();
  requireEngineSubmodule('[verify:decisions]', repoRoot);
  const ledgerPath = path.join(repoRoot, 'docs/decisions/decisions.json');
  const problems: string[] = [];
  const fileTextCache = new Map<string, string | null>();
  let ledger: unknown = null;
  const raw = readText(repoRoot, 'docs/decisions/decisions.json', fileTextCache);
  if (raw === null) {
    problems.push('docs/decisions/decisions.json is missing');
  } else {
    try {
      ledger = JSON.parse(raw);
    } catch (error) {
      // The parse failure is reported below with the parser's own message, so nothing is swallowed.
      problems.push(`docs/decisions/decisions.json is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  // `package.json` is read here, not imported: the script runs from the repo root and a JSON import
  // attribute would tie the gate to a module-resolution detail for no gain.
  const manifest = JSON.parse(readText(repoRoot, 'package.json', fileTextCache) ?? '{}') as { scripts?: Record<string, string> };
  if (ledger !== null) problems.push(...validateDecisions(ledger, repoRoot, manifest.scripts ?? {}, fileTextCache));

  if (problems.length > 0) {
    console.error(`[verify:decisions] FAIL — ${problems.length} problem(s) in ${ledgerPath}`);
    for (const line of problems) console.error(`  - ${line}`);
    process.exit(1);
  }
  const count = (ledger as DecisionLedger).decisions.length;
  console.log(
    `[verify:decisions] PASS — ${count} decision(s) valid; every active gated invariant holds on disk.`
  );
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
