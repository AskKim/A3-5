/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An improvement id is reserved by a small claim file and then described by an
 * entry, and both carry the same secret token. Because those are two files, a merge can keep one
 * side's claim and the other side's entry, and the token stops matching. This module holds the rule
 * that puts the pair back together: the landed entry wins, never the claim. It also decides which
 * leftover claim is safe to delete: one that never became an entry and is older than a day.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure reconcile rule for the two halves of an improvement id (`improvements/claims/IMP-NNN.json`
 * and `entries/imp-nnn.ts`). `npm run improvements:id -- reconcile` reads the files and writes the
 * result; `scripts/post-git-merge.sh` runs it after every merge, and `verify:entries` names it when
 * a pair still disagrees.
 *
 * The entry wins because it is the artifact the gate, the ledger and the prose describe; the claim
 * is only a reservation of the number, and its token exists to prove the two files are one pair. So
 * a mismatch is always repaired on the claim side, and the three other states are reported rather
 * than written: no claim file (the gate fails that entry) or no token on the entry (nothing to copy).
 *
 * `claimPrunePlan` answers the third state — a reservation that never became an entry. It deletes
 * only a claim the gate does not need and no chat can still be writing: no entry, and claimed more
 * than a day ago. `npm run improvements:id -- prune` applies it and `claim` runs that sweep itself.
 */

/** The two tokens of one id, as read from the files; `null` means the file carries none. */
export interface ImprovementClaimTokenPair {
  claimToken: string | null;
  entryToken: string | null;
}

export type ClaimTokenRepairReason =
  | 'already-aligned'
  | 'token-mismatch'
  | 'no-claim'
  | 'no-entry-token';

export interface ClaimTokenRepair {
  /** The token the claim file should carry, or `null` when nothing should be written. */
  token: string | null;
  reason: ClaimTokenRepairReason;
}

/**
 * What to write into the claim file for one id. Only a real mismatch writes; every other state is
 * named so the caller can report it instead of guessing a token.
 */
export function claimTokenRepair(pair: ImprovementClaimTokenPair): ClaimTokenRepair {
  if (pair.claimToken === null) return { token: null, reason: 'no-claim' };
  if (pair.entryToken === null) return { token: null, reason: 'no-entry-token' };
  if (pair.claimToken === pair.entryToken) return { token: null, reason: 'already-aligned' };
  return { token: pair.entryToken, reason: 'token-mismatch' };
}

export interface ImprovementClaimSide {
  id: string;
  token: string | null;
}

export interface ImprovementEntrySide {
  id: string;
  claimToken?: string | null;
}

export interface ImprovementClaimReconcilePlan {
  /** Claims whose token is rewritten from their entry. */
  repairs: { id: string; token: string }[];
  /** Ids an entry uses with no claim file on disk — the gate's "has no claim" case. */
  entryWithoutClaim: string[];
  /** Ids whose entry carries no token, so there is nothing to copy onto the claim. */
  entryWithoutToken: string[];
}

/**
 * The whole reconcile in one pass: every entry that has a claim is compared, and only a token
 * mismatch produces a write. Callers pass entries filtered to the claimed-id range, because the
 * legacy parts below that floor never had a claim and are not a defect.
 */
export function claimReconcilePlan(input: {
  claims: readonly ImprovementClaimSide[];
  entries: readonly ImprovementEntrySide[];
}): ImprovementClaimReconcilePlan {
  const claims = new Map(input.claims.map((claim) => [claim.id, claim.token]));
  const plan: ImprovementClaimReconcilePlan = {
    repairs: [],
    entryWithoutClaim: [],
    entryWithoutToken: [],
  };

  for (const entry of input.entries) {
    const entryToken = entry.claimToken ?? null;
    const repair = claimTokenRepair({
      claimToken: claims.get(entry.id) ?? null,
      entryToken,
    });
    if (repair.reason === 'no-claim') plan.entryWithoutClaim.push(entry.id);
    else if (repair.reason === 'no-entry-token') plan.entryWithoutToken.push(entry.id);
    else if (repair.token !== null) plan.repairs.push({ id: entry.id, token: repair.token });
  }

  return plan;
}

/** How long a claim with no entry may sit before it is residue rather than work in progress. */
export const CLAIM_PRUNE_GRACE_MS = 24 * 60 * 60 * 1000;

/** One claim file as read from disk; `claimedAt` is `null` when the file is missing or unreadable. */
export interface ImprovementClaimAge {
  id: string;
  claimedAt: string | null;
}

export type ClaimPruneReason = 'entry-landed' | 'reservation-active' | 'unknown-age';

export interface ClaimPrunePlan {
  /** Claims safe to delete, ascending. */
  prune: string[];
  /** Claims that must stay, with the rule that spared each. */
  keep: { id: string; reason: ClaimPruneReason }[];
}

/**
 * Which claim files to delete, and why each survivor is kept. A claim is never pruned when its entry
 * exists (the gate compares the pair's tokens, so the claim is load-bearing) or when it is younger
 * than the grace window (another chat may still be writing that entry — including one whose id now
 * sits below a later entry, which is exactly the reservation the old `newestEntry` comparison ate).
 * An unreadable `claimedAt` is kept too: "cannot tell" is not "abandoned".
 */
export function claimPrunePlan(input: {
  claims: readonly ImprovementClaimAge[];
  entries: readonly { id: string }[];
  now: number;
  graceMs?: number;
}): ClaimPrunePlan {
  const landed = new Set(input.entries.map((entry) => entry.id));
  const graceMs = input.graceMs ?? CLAIM_PRUNE_GRACE_MS;
  const plan: ClaimPrunePlan = { prune: [], keep: [] };

  for (const claim of input.claims) {
    if (landed.has(claim.id)) {
      plan.keep.push({ id: claim.id, reason: 'entry-landed' });
      continue;
    }
    const claimedAt = claim.claimedAt === null ? NaN : Date.parse(claim.claimedAt);
    if (!Number.isFinite(claimedAt)) {
      plan.keep.push({ id: claim.id, reason: 'unknown-age' });
      continue;
    }
    if (input.now - claimedAt <= graceMs) {
      plan.keep.push({ id: claim.id, reason: 'reservation-active' });
      continue;
    }
    plan.prune.push(claim.id);
  }

  plan.prune.sort();
  return plan;
}
