/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The lid on the improvement registry. Adding a field to the entry shape has
 * repeatedly multiplied across every entry and grown the eager registry chunk long before anyone looked,
 * so a new field must now be classified at compile time and paid for out of a recorded budget. Eager
 * bytes, the largest single entry, the ledger's own size, the rationale prose still inline and the dead
 * rationale keys are each capped; adding one entry is allowed, adding a field to all of them is not.
 * PART 2 — FOR AI / DEVELOPERS: IMP-465. Pure by design — no `fs`, no clock. `scripts/
 * verify-improvements.ts` measures the tree and passes the numbers in; the caps live in `budget.json`
 * beside this module so the gate and the test read one source. `npm run verify:improvements --
 * --write-budget` records a measured change, which is the only way a cap moves.
 */

import type { ImprovementEntry, ImprovementRationaleMap } from './types';

/**
 * Where a field of `ImprovementEntry` is allowed to live.
 *
 * `Record<keyof ImprovementEntry, …>` is exhaustive on purpose: adding a field to the entry shape fails
 * `tsc --noEmit` until it is classified here, which is the cheapest possible gate against the
 * runaway-every-entry growth this log has suffered.
 */
export type RegistryFieldStorage = 'eager' | 'lazy' | 'operational';

export const REGISTRY_FIELD_POLICY: Record<keyof ImprovementEntry, RegistryFieldStorage> = {
  id: 'operational',
  title: 'eager',
  category: 'eager',
  release: 'operational',
  source: 'operational',
  summary: 'lazy',
  userIntent: 'lazy',
  files: 'eager',
  claimToken: 'operational',
  invariants: 'eager',
  restorePlaybook: 'lazy',
  decidedOn: 'eager',
  status: 'eager',
  supersededBy: 'eager',
  rejected: 'eager',
  commitSha: 'operational',
  topic: 'eager',
};

/** Caps recorded from a measured tree; `budget.json` beside this module holds the live values. */
export interface RegistryBudget {
  /** Entry count the byte caps below were recorded at. */
  recordedEntryCount: number;
  eagerBytesAtRecord: number;
  /** Allowance a single extra entry may add to the eager payload. */
  eagerBytesPerExtraEntry: number;
  largestEntryBytes: number;
  ledgerBytesAtRecord: number;
  /** Allowance a single extra entry may add to the ledger. */
  ledgerBytesPerExtraEntry: number;
  inlineRationaleBytes: number;
  deadRationaleKeys: number;
}

export interface RegistryBudgetMeasures {
  entryCount: number;
  /** Bytes of the entry modules and registry parts the app loads eagerly. */
  eagerBytes: number;
  largestEntryBytes: number;
  ledgerBytes: number;
  inlineRationaleBytes: number;
  deadRationaleKeys: number;
}

export interface RegistryBudgetViolation {
  measure: string;
  issue: string;
}

/**
 * Compares the measured tree with the recorded caps.
 *
 * Entry growth is allowed at a per-entry rate, not a fixed total: logging one more fix always grows the
 * log, while adding a field to every entry (433 at the time of writing) multiplies past any per-entry
 * allowance at once. That difference is the whole guard.
 */
export function evaluateRegistryBudget(
  measures: RegistryBudgetMeasures,
  budget: RegistryBudget
): RegistryBudgetViolation[] {
  const violations: RegistryBudgetViolation[] = [];
  const extraEntries = Math.max(0, measures.entryCount - budget.recordedEntryCount);
  const eagerCap = budget.eagerBytesAtRecord + budget.eagerBytesPerExtraEntry * extraEntries;
  const ledgerCap = budget.ledgerBytesAtRecord + budget.ledgerBytesPerExtraEntry * extraEntries;

  if (measures.eagerBytes > eagerCap) {
    violations.push({
      measure: 'eager bytes',
      issue: `${measures.eagerBytes} B exceeds ${eagerCap} B (recorded ${budget.eagerBytesAtRecord} B plus ${budget.eagerBytesPerExtraEntry} B per entry over ${budget.recordedEntryCount}) — a field that rides in every entry belongs in a lazy chunk, not the eager one`,
    });
  }

  if (measures.largestEntryBytes > budget.largestEntryBytes) {
    violations.push({
      measure: 'largest entry',
      issue: `${measures.largestEntryBytes} B of one serialized entry exceeds ${budget.largestEntryBytes} B — move its prose to improvements/prose/ and its explanations to improvements/rationales.ts`,
    });
  }

  if (measures.ledgerBytes > ledgerCap) {
    violations.push({
      measure: 'ledger bytes',
      issue: `${measures.ledgerBytes} B exceeds ${ledgerCap} B (recorded ${budget.ledgerBytesAtRecord} B plus ${budget.ledgerBytesPerExtraEntry} B per entry) — the ledger renders decisions, so a field that adds a line to every entry needs a shape decision first`,
    });
  }

  if (measures.inlineRationaleBytes > budget.inlineRationaleBytes) {
    violations.push({
      measure: 'inline rationale bytes',
      issue: `${measures.inlineRationaleBytes} B of rationale prose still sits in the eager registry, over the ${budget.inlineRationaleBytes} B cap — move it to improvements/rationales.ts`,
    });
  }

  if (measures.deadRationaleKeys > budget.deadRationaleKeys) {
    violations.push({
      measure: 'dead rationale keys',
      issue: `${measures.deadRationaleKeys} rationale key(s) resolve no invariant, over the ${budget.deadRationaleKeys} allowed — prune INVARIANT_RATIONALES`,
    });
  }

  return violations;
}

/**
 * Rationale keys that still resolve an invariant, computed exactly as `resolveEntryRationales` reads them
 * (an inline rationale wins and leaves its map key unused).
 */
export function collectUsedRationaleKeys(entries: readonly ImprovementEntry[]): Set<string> {
  const used = new Set<string>();
  for (const entry of entries) {
    const seenPerFile = new Map<string, number>();
    for (const invariant of entry.invariants) {
      const ordinal = (seenPerFile.get(invariant.filePath) ?? 0) + 1;
      seenPerFile.set(invariant.filePath, ordinal);
      if (invariant.rationale) continue;
      used.add(`${entry.id}#${invariant.filePath}#${ordinal}`);
    }
  }
  return used;
}

/** Rationale keys that no invariant reads, oldest prose first. */
export function findDeadRationaleKeys(
  entries: readonly ImprovementEntry[],
  rationales: ImprovementRationaleMap
): string[] {
  const used = collectUsedRationaleKeys(entries);
  return Object.keys(rationales).filter((key) => !used.has(key));
}
