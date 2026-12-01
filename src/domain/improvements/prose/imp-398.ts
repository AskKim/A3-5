/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-398, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_398: ImprovementProse = {
  summary:
    '`scripts/verify-chunk-graph.ts` now treats a build with modules hidden as a projection of the all-active graph instead of a different one, which is what it is: dropping a screen removes the chunks only that screen imported, so a frozen cycle can stop being reported and a longer frozen cycle can collapse into a shorter report of the same violation. Two rules follow. A newly reported cycle is allowed only when every one of its members already sits together inside a single allowlisted entry — `shrunkIntoFrozen` compares member sets, so a cycle that brings a chunk the allowlist has never seen still fails in every build — and an allowlisted entry that no longer occurs warns instead of failing. With nothing hidden both rules are the old exact ratchet, and boot-closure additions still fail either way. The budget residual behind the same flips turned out not to be about hiding at all: the data ceiling was pinned under every build’s measurement, and main re-measured it, moved the per-entry prose into its own lazily loaded chunk and derived the ceiling from the prose source while this branch was open, so this entry carries the cycle rules only and no budget edit of its own. Grouping `judgeNotebook` and `mileageTaxLog` into the `domain-foundations` group was tried first, since that is what the gate prints, and reverted on the evidence: it removed both hidden-build cycles but produced a new all-active cycle (`domain-foundations` -> `index` -> `offThreadWorkerClient` -> `storage-sqlite` -> `pedigreeAppWiring` -> `journal` -> `domain-foundations`) plus two stale entries, because the reported simple-cycle set follows chunk membership. That is precisely why a hidden build may shorten a cycle but may not invent one. Measured on the landing tip: all-active PASS; the admin cascade (`journal judge genetics admin`, 6 screens omitted) PASS with 9 stale and 8 shortened warnings; all fifteen content modules (12 screens omitted) PASS with 13 stale and 5 shortened warnings (`domain-foundations <-> judgeNotebook`, `domain-foundations <-> mileageTaxLog`, and three `storageProtection` paths); `ocr-parser`, which is route-less, leaves the graph identical to all-active and PASSes with no warnings. `verify:hidden-omission` stayed PASS in all four builds. Follow-up: the rule moved into `scripts/chunk-cycle-rules.ts` so `src/app/__tests__/chunkCycleRules.test.ts` can pin it without a build — fourteen cases, including a cycle whose members are split across two frozen entries, which must still fail — and the three flips became `npm run verify:hidden-builds`, a build-only harness that flips `MODULE_STATUS` in one file, keeps the original bytes, restores them in a `finally`, refuses to overwrite a hand edit made mid-run rather than discarding someone else work, and rebuilds the all-active bundle before it exits. It stays out of CI and out of `verify` on purpose: the chain is about the all-active bundle, and three extra production builds on every workflow would buy a release mode CI never builds.',
  userIntent:
    'The owner asked for the Module Hider to be stress-tested against real builds. Three flips — an admin cascade, all fifteen content modules, and a route-less framework module — showed `verify:chunks` failing on hidden builds for two reasons the all-active gate never sees: allowlist entries that stop occurring, and frozen cycles that collapse into shorter reports of the same violation. The owner then asked for those residuals fixed rather than explained.',
  restorePlaybook: [
    'If a hidden build reports a cycle naming chunks no allowlisted entry contains together, that is a real graph change: group the members (see `domain-foundations` in vite.config.ts) and re-check all-active, because grouping moves which simple cycle gets reported.',
    '`--write-allowlist` writes the all-active cycle set only; run it with every module active, never from a tree that is hiding screens.',
  ],
};
