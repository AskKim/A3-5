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
  `STALE_RECORD_COUNT_PROMPT.md` — retired 2026-12-18; see docs/agent/state/fix-restore-prompt-stale-count.md and docs/agent/state/fix-restore-prompt-marker-only-2026-12-15.md.
- **What was wrong.** After a keeper cleared the browser's site data, the card
  "Browser Storage Cleared — Restore Your Herd?" said "(20000 prior records)" while the database and
  the OPFS vault were empty. The number came from the prior-use marker in localStorage first, and
  that marker outlives the data it counted.
- **What changed.** The card now takes its count only from a backup it can restore: the latest OPFS
  vault backup, or a non-empty rolling snapshot. With both empty it still names the workspace and
  still offers the upload and reset doors, but it prints no count.
- **What is in flight.** Nothing. The work is landed on `main` in merge `a9380b8df`: commit
  `1be8715ff` carries the fix, the test and the docs, and `08fc097` is the branch tip the Merge Train
  merged.
- **What waits on whom.** Nothing waits on Kim for the code. One thing stays open for a later run: a
  real-device look at the cleared-site card (Detonate → clear site data → reload) with the browser
  console open, at a phone width and a desktop width.
- **The next exact step.** None for this defect. The one open item is that look; if a run takes it,
  start from the finding page and add what was seen to this page.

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

**Landed.** `main` merge `a9380b8df` carries branch tip `08fc097`, which holds `1be8715ff` (the fix,
the test, the register row deletion, the finding page, `KNOWLEDGE_BASE.md`) and `d949290d0` (the bo
wire entry). A first queue attempt (`358c683e4`) quarantined on a wire-file conflict while other
chats landed; a second (`50dee5d`) did the same; `08fc097` merged `main` immediately before the queue
and landed. No gate was red at any point — both quarantines named
`docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/bo.md` only.

**Waits on whom.** Nothing for the code. Still owed, for a later run with a real browser: the visual
check of the cleared-site card. This run tried it on the dev server in the cloud browser: after the
preview was onboarded and every IndexedDB database was deleted with the sentinel left at
`animalCount: 20000`, the boot reseeded the sample herd and showed no card, so the wiped card never
appeared and the change was not looked at. Treat the card's look as unverified.

**Next exact step.** None for this defect. The only open item is the look above.
