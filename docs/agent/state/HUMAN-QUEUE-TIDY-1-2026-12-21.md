SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Owner queue tidy — HUMAN-QUEUE-TIDY-1 — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**Job:** `HUMAN-QUEUE-TIDY-1` from Bea, 2026-12-21 09:27 CST, from Kim's words: "go into it, deduplicate it, find anything that we no longer need to do, then sort it into category." Tidy `src/domain/humanAttentionRegister.ts` in four Merge Train landings: H1 drop done or no-longer-needed rows; H2 merge duplicate or overlapping rows; H3 sort into topic groups; H4 update the admin screen intro, docs and register tests, and reconcile `HUMAN_REGISTER_REVIEWED_ON`.

**Base:** fresh `origin/main` from `AskKim/A3-5`. The first attempt from `12f3e06bf` conflicted in the doc index with later landings; H1 was rebased on the fresh `main` (`6e24a0696`), where the queue held 75 open rows across 5 sections (11 hard, 64 soft) and 126 evidence anchors. The work order's 78-row count came from an earlier read; the tidy works on the rows present on `origin/main` (63 after H1).

**Constraints kept:** only `src/domain/humanAttentionRegister.ts`, its tests and docs that print its counts or group names. No app behaviour, `src/App.tsx`, boot lock, ceiling, budget, release or deploy file, or `AskKim/Pedigree` change.

## PART 2 — FOR AI / DEVELOPERS

## H1 — rows dropped as done or no longer needed (12)

Each row is removed with its reason in the H1 landing commit:

- `decision-browser-middle-band`: owner decision already made 2026-12-03 and recorded in `scripts/verify-browser-floor.ts` (`ownerDecision`).
- `decision-licence`: confirmed 2026-12-07 in `AskKim/staging` `plans/handoff-v4-engine-extraction.yaml`.
- `decision-lean-build-trial-gate`: `AGENTS.md` §5.5 no longer names a trial gate; doneWhen met.
- `decision-w7-helper-bodies`: W7 cleanup done; `docs/agent/state/w7-duplicate-helpers-2026-12-19.md` records safe merges and reasons for 85 names left apart; plan row DONE.
- `decision-shows-delete-confirm`: fixed `56b6e153e`; finding row 1 in `docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`.
- `decision-shows-legs-count-rule`: fixed `56b6e153e`; finding row 3.
- `decision-shows-elegs-door-and-certificate-entry`: fixed `56b6e153e`; finding rows 2 and 5.
- `decision-shows-module-routes-address`: fixed `56b6e153e`; finding row 6.
- `decision-herd-bulk-delete-honesty`: fixed in `9b2f95e3c`; confirm alert, toast and the stub in the Archived list now tell one story.
- `decision-herd-archive-restore-controls`: fixed in `9b2f95e3c`; button scoping by `statusFilter` and no-op restore guard. Remaining hard-cull toast reporting is agent work.
- `decision-herd-for-sale-control-owner`: 2026-12-08 decision keeps `pedigree-cards`/For Sale hidden; `9b2f95e3c` made the editor honest; the 2026-12-19 walk closed the finding by decision.
- `decision-herd-backup-alert-above-list`: `docs/agent/findings/HERD_KEEPER_WALK_2026-12-19.md` records that the first row and Clear Search are inside 844 px; doneWhen met.

Rows kept when Kim still has to act: `decision-v4-start` (staging `workorder-mvp-transfer-importers-and-photos.yaml` says the owner will not say V4 until the importers work), all `release-*` rows for the next release, `decision-shows-gc-eligibility-and-copy` (award-code wording still open), `decision-herd-search-copy`, and the three open owner calls dated 2026-12-21.

## H2 — rows merged into one each

- Search-engine setup: `account-search-console` and `account-bing` are absorbed into `account-verification-strings` (hard). The surviving row keeps the secret setup, Google Search Console and Bing verification, and the sitemap in one action. Both old ids are in its `note`, and its anchor list keeps `scripts/verify-indexability.ts` and `prompts/preflight/uni/reports/crawl-audit.md`.
- Cleanup calls: `decision-misc-staging-folders` and `decision-dependabot-dev-dependencies-branch` are absorbed into `decision-backup-branches-and-screenshot-rule` (soft), retitled "Clean up old branches and staging folders". Both old ids are in its `note`, and it keeps the existing anchors from the three rows.
- The queue goes from 63 to 59 open rows (11 hard, 48 soft).
- Release-day rows stay separate: `release-final-go-no-go`, `release-dispatch` and `release-branch` have distinct actions, done-when and tier.
- Reports and Shows rows stay separate because each asks for a different choice.

## H3 — rows sorted into 12 topic groups

All 59 rows are sorted into topic groups named for the work Kim does. The five old groups are gone. Counts by group:

| Group | Rows |
| --- | ---: |
| Before the release | 7 |
| Version, V4 and modules | 4 |
| Build, budget and browsers | 3 |
| First-run and phone wording | 2 |
| Herd and Shows screens | 3 |
| Reports and Economics | 7 |
| Imports and offline | 6 |
| Pedigree and printing | 2 |
| Repo, gates and housekeeping | 5 |
| Accounts and secrets | 5 |
| Repository and policy settings | 6 |
| Proofs that need a device | 9 |

The row objects stay in one flat list and each section lists its row ids, so a row cannot be silently left out: an unknown id throws, and `verify:human-register` checks every row and anchor. No single-row group was created.

## H4 — admin screen, docs and tests

Keeper-visible words sent to Bea for read before landing; Bea approved with changes on 2026-12-21. The admin screen intro says the rows are sorted into topic groups and reads "Each row is marked hard (it blocks something or risks a lockout) or soft (it never blocks a build)."; the release intro says "The one row here that only you can do is the press itself."; the accounts intro keeps its words; the twelve titles and other intros stand. The screen wording avoids "human queue", "workspace" and "Needs You". Updated to match the new file: `src/components/HumanAttentionRegisterPage.tsx` intro and header comment, `src/components/README.md` page row, `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` count and search-engine row name, `EXTRACTION_INVENTORY.md` count and section count, `docs/agent/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md` count note, and `src/domain/__tests__/ownerRegisterDigest.test.ts` fake row (dropped `decision-licence` and old section replaced with surviving `decision-v4-start` and `Version, V4 and modules`). `HUMAN_REGISTER_REVIEWED_ON` is `2026-12-21`, today's reconciliation date.
