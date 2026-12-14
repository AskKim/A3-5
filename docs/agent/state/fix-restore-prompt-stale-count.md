SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the restore prompt no longer counts records that are not there

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for the fix of `defect-restore-prompt-stale-count`. Another agent can pick it
up from this page alone.

- **Which chat and plan.** The chat that owns this working copy, on its own branch
  `freebuff/88f3d5c99e79889fff357334`. There is no `docs/plans/` file: the job came as a direct
  request, so the request is the plan. The goal is
  [`STALE_RECORD_COUNT_PROMPT.md`](../findings/STALE_RECORD_COUNT_PROMPT.md).
- **What was wrong.** After a keeper cleared the browser's site data, the card
  "Browser Storage Cleared — Restore Your Herd?" said "(20000 prior records)" while the database and
  the OPFS vault were empty. The number came from the prior-use marker in localStorage first, and
  that marker outlives the data it counted.
- **What changed.** The card now takes its count only from a backup it can restore: the latest OPFS
  vault backup, or a non-empty rolling snapshot. With both empty it still names the workspace and
  still offers the upload and reset doors, but it prints no count.
- **What is in flight.** Nothing in the source. The run is at the commit-and-land step.
- **What waits on whom.** Nothing waits on Kim for the code. One thing stays open for a later run: a
  real-device look at the cleared-site card (Detonate → clear site data → reload) with the browser
  console open, at a phone width and a desktop width.
- **The next exact step.** Merge `origin/main`, run `npm run verify:gates`, then `npm run land`, and
  confirm the commit is on `origin/main`.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan.** Chat branch `freebuff/88f3d5c99e79889fff357334` in this working copy. No
`docs/plans/` file: the job arrived as a direct request, and the plan is the request itself. The goal
is `docs/agent/findings/STALE_RECORD_COUNT_PROMPT.md`: a cleared site with an old marker either offers
no restore, or names only the records a real backup holds.

**The defect.** `src/components/WipedStorageRecoveryModal.tsx` computed
`priorAnimalCount = context.sentinel?.animalCount ?? latest?.animalCount ?? nonEmptyRollingBackups[0]?.animalCount ?? 0`.
The first term is `pedigree.priorUseSentinel.v1` in localStorage, written by
`markPriorUseSentinelFromSnapshot` in `src/storage/opfsStorage.ts`. It survives `clear site data`
for the app's stores, so the card printed a number beside an empty `sqlite_files` table and empty
OPFS. `detectReturningUserWipedStorage` already returns `detected: false` with no marker or a
sample-only marker, so a fresh install gets no prompt; the missing guard was only the count.

**Done.**

- `src/components/WipedStorageRecoveryModal.tsx` — `priorAnimalCount` is now
  `latest?.animalCount ?? nonEmptyRollingBackups[0]?.animalCount ?? 0`. The marker still decides
  whether the prompt appears and still supplies the workspace name. The rendering condition
  (`priorAnimalCount > 0`) is unchanged, so a real backup keeps its count and an empty store shows no
  count.
- `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` — new case
  `shows no prior-record count when the old marker is all that survived`: marker with
  `animalCount: 20000`, `latestOpfsBackup: null`, no rolling backups, no cold bundles; asserts the
  heading and the workspace name still show, and that neither "prior records" nor "20000" appear.
  Measured red before the fix (the paragraph rendered " (20000 prior records)") and green after; the
  file is 26/26 passing, including the existing case that a real vault backup still shows
  "12 prior records".
- `src/domain/humanAttentionRegister.ts` — the `defect-restore-prompt-stale-count` row was deleted,
  because the register is open-only and this run finished it.
- `docs/agent/findings/STALE_RECORD_COUNT_PROMPT.md` — states the fix, names the test, and marks the
  missing-guard bullet as fixed.
- `KNOWLEDGE_BASE.md` — regenerated with `npm run knowledge:write`.

**Deliberately not changed.** The heading, the upload door, the cold-store door, the two reset
doors, the rolling-backup count on each button, and `detectReturningUserWipedStorage` are untouched.
A cold-store bundle only still shows no prior-record count, because the bundle's own button already
names its animal count. No `prompts/`, scorecard, deploy, budget or keep-off file was touched, and
nothing was pushed to `AskKim/Pedigree` or its `release` branch.

**In flight.** Nothing in the source. The run is at the commit-and-land step.

**Waits on whom.** Nothing for the code. Still owed, for a later run with a real browser: the visual
check of the cleared-site card (the cloud browser could not reproduce Detonate → clear site data →
reload in this run), at a phone width and a desktop width with the console open.

**Next exact step.** Merge `origin/main`, run `npm run verify:gates`, run `npm run land`, then confirm
the commit is on `origin/main` and record the merge id on the wire.
