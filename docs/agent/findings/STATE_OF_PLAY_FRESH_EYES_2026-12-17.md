SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State of play fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/STATE_OF_PLAY.md`](../team/STATE_OF_PLAY.md) on fresh
`origin/main` `6c137a823` (`6c137a8234614d3c8208d8e9e430ae8afbdbdec5`). All 100 lines (68 non-blank)
were read. Every named path was resolved, and the running, done, tip, tag and readiness lines were
checked against the tree and the latest findings pages. The page was not edited; no code or copy
changed.

**Result: 9 breaks.**

**Fix status (2026-12-17, commit `b3a79dff6`).** All nine breaks are fixed in [`STATE_OF_PLAY.md`](../team/STATE_OF_PLAY.md) in `b3a79dff6`; the read below is kept as written. Docs only; no code changed.

| Line | What the page says | What the tree and latest pages show | Fix in one sentence |
| --- | --- | --- | --- |
| 13 | "Three things nobody has checked yet: the delete dialog on screen, the certificate screens, and the photo limits on a weak phone." | The delete dialog has since been walked and quoted at 390 × 844 and 1280 × 900 in [`DELETE_RESTORE_WHOLE_2026-12-16.md`](./DELETE_RESTORE_WHOLE_2026-12-16.md) (first and second delete steps, both widths; screenshots recorded in [`delete-restore-fresh-eyes-2026-12-16.md`](../state/delete-restore-fresh-eyes-2026-12-16.md)). The certificate/pedigree print dialog has a PASS in [`audits/REGRESSION_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/REGRESSION_WALK_2026-12-14.md) line 25 (four doors, `anyClipped false`). Only the weak-phone photo limit still has no check in the latest pages. | Name only what is still unchecked (the photo limit on a weak phone), or update the list to match the walks already recorded. |
| 50 | The Evans row asks for "their single-animal pedigree export (HTML)" as part of "What it must be". | Lines 35-40 and 53-56 of the same page, and [`EVANS_XPEDX_FORMAT.md`](./EVANS_XPEDX_FORMAT.md), say no real Evans `.HTM` file exists anywhere, real Evans exports are `.XPEDX` flat files, and the hidden `.HTM` reader was removed on 2026-12-15. Kim's real export was 132 printed PDFs and 111 `.XPEDX` flat files. | Replace the HTML export request with the real `.XPEDX` flat file and printed PDFs that arrived, and drop the `.HTM` part. |
| 67-69 | "The samples under `docs/fixtures/import-samples/` are ours: three files we wrote by hand on 2026-12-14." | The folder now holds the three 2026-12-14 files plus `messy-2026-12-16/` (eight invented files added 2026-12-16). [`docs/fixtures/import-samples/README.md`](../../fixtures/import-samples/README.md) has four sample rows (lines 28-31), the fourth being that messy folder. | Say the samples are the three files from 2026-12-14 plus the invented messy set added 2026-12-16. |
| 73-74 | "Until a real file arrives, both importers stay marked unproven." | Line 53 of the same page says Kim's real Evans export arrived on 2026-12-14 (111 `.XPEDX` files). The Evans importer is still unproven because no `.XPEDX` reader exists, not because no file has arrived; the Everbreed side still has no real file or reply. | Say each importer stays unproven until a real export is read by a built importer: Evans waits on the `.XPEDX` reader, Everbreed waits on a real export. |
| 78 | The suite reading is "on `ee8331ab6` (2026-12-13), the last tip it was read on, ... 6,973 tests: 6,970 passed, 3 skipped, 0 failed, across 617 test files plus 1 skipped." | Later readings exist and are larger: 8,306 tests across 764 files at `1909ebfbe` ([`tag-gates-at-tip-2026-12-16.md`](../state/tag-gates-at-tip-2026-12-16.md)); 8,475 tests after coverage rows 8-14 ([`coverage-weak-spots-2026-12-17.md`](../state/coverage-weak-spots-2026-12-17.md)); and 8,297 tests in the 2026-12-16 [`LANDED.md`](../team/LANDED.md) entry. `ee8331ab6` is not the last tip the suite was read on. `known-red-tests.json` does hold `"tests": []`. | Replace the old reading or remove the "last tip it was read on" claim and point at the dated suite pages. |
| 84-86 | "Then `#32`, `#27`, `#31`, `#30`, `#26`." and "`#26`, `#30` and `#31` land last because they share generated renders." | The PR head commits for `#26` (`d4692721`), `#27` (`4d1371660`), `#30` (`6329ebdf2`) and `#32` (`ce5960469`) are ancestors of fresh `origin/main`; `#27` is recorded merged in [`audits/AUDIT_BUILD_SCREENS.md`](https://github.com/AskKim/buffy/blob/main/audits/AUDIT_BUILD_SCREENS.md) lines 35 and 88 and [`storage-stress-u4-walk-2026-12-15.md`](../state/storage-stress-u4-walk-2026-12-15.md). Only `#31` (`f28eb4ce2`) is not an ancestor, and `refs/pull/31/merge` exists. | Replace the 2026-12-13 landing order with the current open PR state, or remove the old order lines and point at the queue. |
| 96 | "Not verified: the delete-in-use dialog and the certificate screens on a real screen..." | The delete-in-use dialog was walked at 390 × 844 and 1280 × 900 in [`DELETE_RESTORE_WHOLE_2026-12-16.md`](./DELETE_RESTORE_WHOLE_2026-12-16.md): the first step is headed `Delete Willow Whole?` and lists `Willow Whole is used in these records:` with `Breeding records: 1`, `Active pedigrees: 1`, `Care records: 2`, `Open chores: 6`, and the second step gives the full clearing warning. The certificate/pedigree print dialog also has a PASS in [`audits/REGRESSION_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/REGRESSION_WALK_2026-12-14.md) line 25. | Remove the delete-in-use dialog from "Not verified" and narrow the certificate line to whatever part still lacks a recorded walk. |
| 96 | "...and the tier limits against a real 25 percent-image workspace." | Decision `2026-12-13-photo-tiers-protect-memory-not-browsers` in [`decisions.json`](../../decisions/decisions.json) says the 25 percent estimate "was never properly tested". Row T3 of [`workorder-mvp-transfer-importers-and-photos.yaml`](../../plans/workorder-mvp-transfer-importers-and-photos.yaml) says the old 25 percent estimate "is deleted and replaced by a measured ladder" and the work order repeats: "do not quote the estimate again anywhere." No measured ladder numbers exist yet; the device run waits on owner row `device-real-device-smoke`. | Remove the 25 percent wording and say the measured photo-tier ladder, opened on the oldest device, is not verified. |
| 100 | The branch `freebuff/3bd52159473ec2ed6d199d8f` "carries 31 unlanded commits ... It is left in place as a record, not as a landing." | `git ls-remote origin refs/heads/freebuff/3bd52159473ec2ed6d199d8f` returns nothing on fresh `origin/main`; the named branch is not on `origin`. | Remove the branch warning, or mark it historical and say the branch is no longer on `origin`. |

**Fix status by row (2026-12-17).** Each break is fixed in `b3a79dff6`:

- Line 13 — fixed in `b3a79dff6`: the unchecked line now names only the photo limits on a weak phone.
- Line 50 — fixed in `b3a79dff6`: the Evans row now asks for flat `.XPEDX` files from the XML export and a printed pedigree PDF; the HTML export request is gone.
- Lines 67-69 — fixed in `b3a79dff6`: the samples are now the three 2026-12-14 files plus the invented messy set added on 2026-12-16.
- Lines 73-74 — fixed in `b3a79dff6`: the importers stay unproven until a real export is read by a built importer; Kim's Evans file has arrived, no `.XPEDX` reader is built yet, and no real Everbreed export has arrived.
- Line 78 — fixed in `b3a79dff6`: the 6,973-test reading is now a dated `ee8331ab6` reading, with links to the later 8,306-test (`1909ebfbe`) and 8,475-test readings.
- Lines 84-86 — fixed in `b3a79dff6`: the landing order now records `#32`, `#27`, `#30` and `#26` on `main` (`#27` brought Storage Stress), `#31` not on `main`, and that the old shared-render reason no longer holds.
- Line 96 (delete and certificate items) — fixed in `b3a79dff6`: the walked delete-in-use dialog and certificate screens are removed from "Not verified".
- Line 96 (25 percent estimate) — fixed in `b3a79dff6`: "Not verified" now names the measured photo-tier ladder in a photo-heavy workspace on the oldest device; the retired 25 percent wording is gone.
- Line 100 — fixed in `b3a79dff6`: the page records that the branch carried 31 unlanded commits, is no longer on `origin`, and warns against landing a copy whole.

### What matched

- Every named path in the page resolves and exists: [`V3_TAG.md`](../V3_TAG.md) (from
  `../V3_TAG.md`), [`MODULE_KEEP_OFF.md`](../state/MODULE_KEEP_OFF.md),
  [`EVANS_XPEDX_FORMAT.md`](./EVANS_XPEDX_FORMAT.md),
  [`docs/fixtures/import-samples/README.md`](../../fixtures/import-samples/README.md),
  [`docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`](../../plans/workorder-mvp-transfer-importers-and-photos.yaml),
  `ROADMAP.md`, `docs/specs/ALPHA_TO_BETA_SPEC.md` and
  [`docs/agent/known-red-tests.json`](../known-red-tests.json). The only missing target is the
  `freebuff/3bd52159473ec2ed6d199d8f` branch (break at line 100).
- Lines 5-9, 15: the freeze end at 2026-12-14 12:25 Central, the five V3 blockers (`#38`, `#35`,
  `#36`, `#33`, `#34`) landed on 2026-12-13, and the one-at-a-time rule agree with
  [`LANDED.md`](../team/LANDED.md) and the team decision pages. The cleared-queue sentence is
  historical and no current queue of those PRs remains.
- Line 11: no release tag exists (`git tag --list` is empty; `package.json` is `0.1.0-alpha.3`), the
  tag call stays Kim's in [`V3_TAG.md`](../V3_TAG.md), and the live deploy and tag remain in the
  owner-decides section of [`TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md) and
  [`tag-at-a-glance-2026-12-16.md`](../state/tag-at-a-glance-2026-12-16.md).
- Lines 17-34: the quoted decision matches `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` in
  [`decisions.json`](../../decisions/decisions.json), and the post-V3/pre-V4 scope agrees with
  `V3_TAG.md`, row T2 of the transfer work order, `ROADMAP.md` lines 95-100 and
  `docs/specs/ALPHA_TO_BETA_SPEC.md` line 7.
- Lines 35-40: `evans-importer` is gone from the source and from the keep-off list; the `.HTM` sample
  is recorded removed in the sample README line 37; no `.XPEDX` reader or exporter exists.
- Lines 42-44: no Evans or Everbreed import is claimed to work; this sentence is still true.
- Lines 51: Everbreed/Hutch row matches the repo's record; no reply or later message was found in
  docs or the wire, and the Everbreed importer remains unproven.
- Lines 53-62: Kim's real Evans export arrival, the lifted sample-data ban, and the measured counts
  (111 files, 2,668 animal records, 47 fields, four generations) match
  [`EVANS_XPEDX_FORMAT.md`](./EVANS_XPEDX_FORMAT.md). The reader and exporter are not built.
- Lines 78: `docs/agent/known-red-tests.json` holds `"tests": []` and says nothing is known red.
- Line 88: both `handoff-v4-package-shell-and-gate-split` and
  `handoff-v4-boot-lock-shims-and-cutover` are unclaimed on fresh `origin/main`; `REMAINING_WORK.md`
  lists both as `free` and `docs/plans/claims/` has no file for either. The date 2026-12-14 is old,
  but the unclaimed fact still holds.
- Line 90: `allow-red-tests` is owner-only and the guard prints the known-red tests by name when it
  is applied, matching `scripts/repo-guard.mjs` and `reusable-repo-guard.yml`.
- Line 92: `askkim.github.io/A3-5/` is the preview site, sent with `noindex, nofollow` and
  `Disallow: /`; the live site stays indexable, matching `docs/DEPLOY_WHAT_PUBLISHES_WHAT.md`.
- Line 94: the quoted section title matches line 17 exactly, and the section holds the gate, the
  plain sentence and the export needs list.

### Notes (not counted as breaks)

- `docs/fixtures/import-samples/README.md` line 10 still says "Every file in this folder was written
  by us, by hand, on 2026-12-14", while its own table row 31 dates `messy-2026-12-16/` to 2026-12-16.
  This job did not edit that README.
- Line 96's "Kim's installed app is behind the repo" has no newer page recording that her installed
  app was updated; it is left as unverified rather than counted as a break.
- Line 98's account-isolation rule is not testable from this repository; no tree evidence
  contradicts it.
- The page's last change is commit `2782073b4` (2026-12-16 01:03:28 UTC, removal of the hidden Evans
  `.HTM` reader), so the stale facts above post-date or predate that edit as noted.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `6c137a8234614d3c8208d8e9e430ae8afbdbdec5` (`6c137a823`), fetched at
the start of the read. `docs/agent/team/STATE_OF_PLAY.md` is 100 lines (68 non-blank); its last
change is `2782073b4` on 2026-12-16 01:03:28 UTC. Read-only on `STATE_OF_PLAY.md`; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main`, `git rev-parse origin/main` | `6c137a8234614d3c8208d8e9e430ae8afbdbdec5`; local `main` fast-forwarded to it |
| `wc -l` and non-blank count on `STATE_OF_PLAY.md` | 100 lines, 68 non-blank |
| `git ls-remote origin refs/heads/freebuff/3bd52159473ec2ed6d199d8f` | empty; named branch absent on `origin` |
| `git ls-remote origin refs/pull/{26,27,30,31,32}/head` and `git merge-base --is-ancestor` | `#26`, `#27`, `#30`, `#32` heads are ancestors of `origin/main`; `#31` head `f28eb4ce2` is not; `refs/pull/31/merge` exists at `e3ecccfc4` |
| `git tag --list`; `package.json` version | tags empty; version `0.1.0-alpha.3` |
| `rg` checks: `allow-red-tests`, `evans-importer`, sample README, `25 percent`, certificate/delete walks | matches and breaks recorded above |
| `docs/plans/claims/` and `REMAINING_WORK.md` | both handoff-v4 plans free; only claim file is `workorder-android-sign-in-return.json`; `plans:sync` warns that claim is 1,698 commits stale (unrelated to this read) |
| `cat docs/agent/known-red-tests.json` | `"tests": []`, explanation says nothing is known red |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-4 | Title and SPDX/header shape | match |
| 5-10 | Freeze end, five V3 blockers, cleared queue, one-at-a-time rule | match against `LANDED.md`, decisions and team pages |
| 11 | Live deploy and V3 tag wait on Kim; `../V3_TAG.md` path | path resolves; tag absent; Kim's call current |
| 13 | Three unchecked things | break: delete dialog walked; certificate/pedigree print dialog PASS; only weak-phone photo limit remains |
| 15 | Stale-line dating and memory rule | match |
| 17-24 | Section title and Kim's quoted V3 decision | title matches line 94 quote; quoted decision exists in `decisions.json` |
| 26-34 | V3 gate, post-V3/pre-V4 scope, workorder/ROADMAP/spec wording | match current workorder row T2, `ROADMAP.md` and `ALPHA_TO_BETA_SPEC.md` |
| 35-40 | Hidden Evans `.HTM` reader removed, stubs/sample/tests gone, not on keep-off list | match; no `evans-importer` in source or keep-off; sample removed |
| 42-44 | No import claimed; samples are ours | match; sentence still true |
| 46-51 | What a real export needs table, Evans and Everbreed rows | break at line 50 (HTML export request); line 51 Everbreed row matches; no reply found |
| 53-62 | Real Evans export arrival, counts, shape page, data rule | match `EVANS_XPEDX_FORMAT.md` |
| 64-65 | Slow vendors; nothing claimed | match |
| 67-71 | Samples are three files from 2026-12-14; README lists each | break at line 67-69: folder now has three files plus `messy-2026-12-16/` (four README rows) |
| 73-74 | "Until a real file arrives, both importers stay marked unproven" | break: Evans real file arrived 2026-12-14; reader not built; Everbreed still waits |
| 76-78 | Tick/log instruction, suite reading, known-red list | break at line 78 (old 6,973 reading called last tip); `"tests": []` matches |
| 80-82 | Landing order: five V3 blockers landed 2026-12-13 | match |
| 84-86 | Landing order `#32`, `#27`, `#31`, `#30`, `#26`; last-three render reason | break: four heads are on `main`; `#27` landed; only `#31` not an ancestor |
| 88 | Two handoff-v4 plans unclaimed as of 2026-12-14 | match: both free, no claim files; date old |
| 90 | Red test blocks landing; owner `allow-red-tests` records red tests by name | match `repo-guard.mjs` and workflow |
| 92 | Dev site URL; dev no-index; live indexable | match `DEPLOY_WHAT_PUBLISHES_WHAT.md` |
| 94 | Pointer to section title and what it holds | match line 17 title and section contents |
| 96 | Not verified list; installed app behind repo | breaks: delete-in-use dialog and certificate print dialog are walked; 25 percent estimate retired by decision and workorder T3; installed-app claim has no newer record, left unverified |
| 98 | Assistant account/folder isolation; this folder is shared record | no repo contradiction; not externally testable |
| 100 | Branch `freebuff/3bd52159473ec2ed6d199d8f` holds 31 unlanded commits and is left in place | break: branch missing on `origin` |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No page edit, code or copy change.
