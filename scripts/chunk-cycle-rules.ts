/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rule that says which chunk cycles stop a build. A cycle that already
 * existed is frozen in an allowlist; a cycle nobody has seen before fails. A release with modules
 * hidden is a smaller graph, so it may report a frozen cycle in a shorter form — but it may never
 * report one made of chunks the allowlist has not already seen together.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of `verify:chunks`, split out so the rule survives without a `dist/` build: the gate
 * discovers cycles and measures budgets, this module decides what those cycles mean. `classifyCycles`
 * is the whole contract — `verify-chunk-graph.ts` prints what it returns and exits on `failureCount`
 * — and `chunkCycleRules.test.ts` pins it, including the case that matters most: a hidden build may
 * shorten a frozen cycle but may not invent one.
 */

/** How chunk names are joined inside one allowlist key; the separator is part of the key format. */
export const CYCLE_KEY_SEPARATOR = ' <-> ';

export interface CycleRuleInput {
  /** Cycles this build reports that the allowlist does not name. */
  readonly fresh: readonly string[];
  /** Allowlisted cycles this build no longer reports. */
  readonly stale: readonly string[];
  /** The frozen cycle keys, as stored in `chunk-cycle-allowlist.json`. */
  readonly allowlist: readonly string[];
  /** Modules whose status word is `hidden`; empty means an all-active build. */
  readonly hiddenModuleIds: readonly string[];
}

export interface CycleRuleOutcome {
  /** Newly reported cycles that must fail the gate. */
  readonly failures: readonly string[];
  /** Frozen cycles this build reports in a shorter form, allowed only because modules are hidden. */
  readonly shortened: readonly string[];
  /** Stale allowlist entries that must fail (nothing is hidden). */
  readonly staleFailures: readonly string[];
  /** Stale allowlist entries allowed only because modules are hidden. */
  readonly staleAllowed: readonly string[];
  /** What the gate's exit code hangs on. */
  readonly failureCount: number;
}

/** One key split back into its chunk base names. */
export function cycleMembers(key: string): string[] {
  return key.split(CYCLE_KEY_SEPARATOR);
}

/**
 * True when every member of `key` already sits together inside a single allowlisted cycle.
 *
 * Inside *one* entry, not across several: a cycle whose chunks are spread over two frozen cycles is
 * a cycle that was never frozen, and hiding a screen is no licence to join them.
 */
export function shrunkIntoFrozen(key: string, allowlist: readonly string[]): boolean {
  const members = cycleMembers(key);
  return allowlist.some((frozen) => {
    const frozenMembers = new Set(cycleMembers(frozen));
    return members.every((member) => frozenMembers.has(member));
  });
}

const hiddenNote = (hiddenModuleIds: readonly string[]): string =>
  `${hiddenModuleIds.length} module(s) are hidden (${hiddenModuleIds.join(', ')})`;

/** The warning line for a frozen cycle a hidden build reports in a shorter form. */
export function shortenedCycleWarning(key: string, hiddenModuleIds: readonly string[]): string {
  return `${key} — a frozen cycle shortened by a hidden build; every member is already inside an allowlisted cycle (${hiddenNote(hiddenModuleIds)})`;
}

/** The warning line for an allowlisted cycle a hidden build no longer reports. */
export function staleEntryWarning(key: string, hiddenModuleIds: readonly string[]): string {
  return `${key} — stale allowlist entry, allowed because ${hiddenNote(hiddenModuleIds)}; re-record with --write-allowlist when that set settles`;
}

/**
 * Decide what this build's cycle set means.
 *
 * All-active (nothing hidden) is the exact ratchet: every newly reported cycle fails, and every
 * allowlisted cycle that stopped occurring fails until it is removed.
 *
 * With modules hidden the graph is a projection of the all-active one, so two changes are expected
 * and warn instead: a frozen cycle collapsing into a subset of itself, and a frozen cycle that no
 * longer occurs. A cycle carrying a chunk that no frozen entry holds together still fails, because
 * that is a new import violation, not a smaller graph.
 */
export function classifyCycles(input: CycleRuleInput): CycleRuleOutcome {
  const hidden = input.hiddenModuleIds.length > 0;
  const failures = hidden
    ? input.fresh.filter((key) => !shrunkIntoFrozen(key, input.allowlist))
    : [...input.fresh];
  const shortened = hidden ? input.fresh.filter((key) => shrunkIntoFrozen(key, input.allowlist)) : [];

  return {
    failures,
    shortened,
    staleFailures: hidden ? [] : [...input.stale],
    staleAllowed: hidden ? [...input.stale] : [],
    failureCount: failures.length + (hidden ? 0 : input.stale.length),
  };
}
