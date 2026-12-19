SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# DURABLE-BACKUP-NOW-1 Back Up Now rescue state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/durable-backup-now-1-2026-12-18.md`](../state/durable-backup-now-1-2026-12-18.md)
on fresh `origin/main` `6bf64d43bbcf`, fetched 2026-12-18. The tip moved to `2d1d63fd4e07`
before landing; the target page, `scripts/chunk-budget.json` and the durable plan are unchanged
between the two tips. All 173 lines were read. The page was added in `e252820c4` (parent
`e41316a4c`, landed by merge `c3cae26ac`) and has not changed since. The page, code, plans and old
README rows were not edited; only this findings page, one row in each README and one wire entry
are added.

**Fix status (2026-12-19, fix round on fresh `origin/main` `f7fc48036`, commit `b600fd3b1`).** All 3 breaks are fixed in [`docs/agent/state/durable-backup-now-1-2026-12-18.md`](../state/durable-backup-now-1-2026-12-18.md): the dev preview boot cap is now 1,217 KiB (1,213 KiB keeper cap plus the 4 KiB allowance), with the measured 25 chunks / 1,216 KiB stated as measured and the boot chunk cap 29; the dev preview `precacheKiB` ceiling is 4,939 at this landing and 4,955 at the current tip (`f4b4ea5e6` to 4,949, `567455ab2` to 4,955); and `REMAINING_WORK.md` / `adminPlanRunSummary.ts` are attributed to the parallel landing `60d897728`, not this commit. The three state README rows that repeated 4,939 or called the measured boot a ceiling now state the 1,217 KiB cap and the 4,955 KiB tip value. Repeated stale ceiling prose in the plan constraint, `V3_TAG.md`, the budget reason tails and old wire entries is left alone. A new `chats` wire entry records the fix. The read below is kept as written and the break count stays 3.

**Result: 3 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 58–59, 110–111 | The dev preview boot ceiling is 1,216 KiB unchanged, beside the 1,213 KiB keeper ceiling. | The dev preview boot cap is 1,217 KiB: keeper `boot.maxKiB` 1,213 KiB plus `devPreview.bootAllowanceKiB` 4 KiB. The 25 chunks / 1,216 KiB is the dev preview's **measured** boot size, under that cap; the boot chunk ceiling is 29 in both builds. | `scripts/chunk-budget.json:2-4,49`; `scripts/lib/chunk-budget-dev-preview.ts:195,204`; `docs/agent/state/fix-offline-net-3-2026-12-17.md:36,52` records dev preview boot 1,216 KiB of 1,217 KiB. |
| 2 | 61–62, 110–111 | The dev preview `precacheKiB` ceiling rose from 4,935 to 4,939 and is 4,939 in `scripts/chunk-budget.json`. | 4,939 was true at `e252820c4`. At the tip the scalar is 4,955: `f4b4ea5e6` raised it 4,939 to 4,949 and `567455ab2` raised it 4,949 to 4,955. | `scripts/chunk-budget.json` `devPreview.precacheKiB: 4955`; `git log --format='%h %cI %s' e252820c4..HEAD -- scripts/chunk-budget.json`; `git diff e252820c4 HEAD -- scripts/chunk-budget.json`. |
| 3 | 87–88, 129–132 | `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` were refreshed for this work. | `e252820c4` changed neither file: both are absent from its 17-file diff from `e41316a4c`. The parallel landing `60d897728` last changed both before `e413`, and the durable D1 done row was already there. Both files are current at the tip (`verify:plan-freshness` passes); only the attribution is wrong. | `git show --stat e252820c4`; `git diff --name-only e41316a4c e252820c4`; `git show --stat 60d897728`; `npm run verify:plan-freshness` exit 0. |

Both wrong ceiling figures are also repeated outside the target page: the plan constraint at
`docs/plans/workorder-durable-backup-now-1.yaml:13`, `docs/agent/V3_TAG.md:58-59`, the four
`scripts/chunk-budget.json` reason tails, the two README state rows and the old wire entry. Those
were left as written.

### What matched

- **History and merges.** `e252820c4` is one commit whose parent is `e41316a4c`; the parallel
  landing `60d897728` is an ancestor of `e41316a4c`; `e252820c4` is an ancestor of landing merge
  `c3cae26ac` and of `origin/main`. The earlier merge `66129cfbd` exists, is not an ancestor of
  `origin/main`, and its diff deletes `docs/agent/state/backup-now-rescue-2026-12-18.md` and
  replaces README lines, matching the page's quarantine story. The tree has one Admin rescue card,
  no duplicate `backup-now-rescue` state page or README rows, and no durable row in
  `docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`.
- **Paths and line refs.** The page cites no line-number refs. Every cited source, test, doc and
  plan path exists at the tip. `AdminInstallerBuildsPage.tsx` exists and is not in `e252820c4`.
  `src/app/README.md:20` has the `backupNowAction.ts` catalog row. `V3_TAG.md:52-61,140-148`
  records Bea's ruling, the Back Up Now row and Kim's installer-builds note.
- **Rescue path.** `src/app/backupNowAction.ts` does exactly what the page lists: hydrate when
  offered, read OPFS cold bundles with an unreadable count on failure, merge, refuse an empty
  export over a non-empty live herd, name the file
  `pedigree-full-backup-<stamp>.json`, stream `generateWorkspaceBackupJsonChunks` through
  `downloadTextChunks`, and return the unreadable count. It has no network call.
  `src/components/AdminScreen.tsx:137-168,237-286` has the one Back Up Now card, busy state, plain
  `role="alert"` error and saved status; it calls `saveBackupNowAction`, records
  `recordBackupExport('json', filename)` when the store offers it, and uses no fetch. The Admin
  header door (`src/App.tsx:834`, `AdminHeaderButton.tsx`) and Settings quick launcher
  (`SettingsOverviewPanel.tsx:237-242`) were not changed by `e252820c4`; the Admin route is gated
  by `isAppRouteEnabled('admin')`.
- **Tests and counts.** `adminBackupNow.render.test.tsx` (2 tests),
  `adminRescueBackupNow.render.test.tsx` (2 tests), `adminScreen.render.test.tsx` (11 tests),
  `rescuePrecache.test.ts` (5 tests), `backupExports.test.ts` (5), `backupFileTransfers.test.ts`
  (7) and `syncAndExports.test.ts` (23) were re-run here: 7 files, 55/55 tests pass. The test
  names, the 2 + 2 rescue counts, the `Rescue Rabbit` / two-animal assertions and the
  `rescuePrecache` guard for `BACKUP-NOW-1`, Bea, 2026-12-17 and Back Up Now match the source.
  All four budget reason fields also contain both `BACKUP-NOW-1` and `DURABLE-BACKUP-NOW-1`, Bea,
  2026-12-17 and Back Up Now. The broader backup/export set matches 45 test/spec files whose path
  holds backup or export at `e252820c4`; its 452/452 run was not re-run.
- **Budget figures that still match.** AdminScreen chunk growth 3,072 B to 196,420 B matches
  the budget reason prose. Keeper ceilings 133 entries / 4,639 KiB still match the top-level
  fields, and the keeper measured 129 entries / 4,570 KiB and dev preview measured 136 entries /
  4,923 KiB match the reason prose. Dev preview fields at the tip are 115 chunks, 674 static
  edges (ceiling; the page's 673 is a measured count), largest 372 KiB and 136 entries.
- **Plan, README rows and wire entry.** `docs/plans/workorder-durable-backup-now-1.yaml:8-9` has
  D1 `[DONE]` and D2 `[TODO]` for import/restore after the tag, matching the page; its line 13
  still repeats the wrong 1,216 KiB dev ceiling. The README state rows at the read tip
  `docs/README.md:140`, `docs/README.md:562` and `docs/agent/README.md:132` match the page and the landing basis, with
  rows 140 and 132 repeating the stale 4,939 figure. The `chats` wire entry at the read tip
  `docs/agent/team/wire/chats.md:851-856` (chat `backup-now-rescue`, 2026-12-17 18:40 CST)
  matches the page, including both wrong ceiling figures; it is append-only history. `INDEX.md`
  shows each author's newest entry, so the later chats entries replacing this row is expected.

### What was not re-run

- The stale two-build phone walk at 390 × 844 was not re-run. The tree cannot prove its build
  asset names, build B marker, timestamps, backup file byte sizes, 31/31 checks, 0 server hits,
  71/71 cached responses, 0 console/page errors or the 293-animal / 327-record sample herd. The
  page's no-screenshot/no-backup-in-tree claim matches `e252820c4` having no such files.
- The red-first failure of `adminBackupNow.render.test.tsx` before implementation was not re-run;
  its current 2 tests pass and the test code matches the page's description.
- The broader backup/export run (45 files, 452/452 tests) was not re-run; only the 45-file count
  at `e252820c4` was checked.
- `npm run verify:bundle-budget` and `verify:layers` were not re-run for this read. Build totals
  and chunk graph counts were compared against `scripts/chunk-budget.json`, its reason text and
  git history only.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read tip `6bf64d43bbcf`; landing tip after `git merge --ff-only origin/main`
`2d1d63fd4e07`. Target page is 173 lines, added in `e252820c4` (`feat(admin): make Back Up Now
rescue durable before V3 tag`, 2026-12-18T01:04:50Z, parent `e41316a4c`), merged by `c3cae26ac`.
The page did not change between the read tip and landing tip. Method: `nl -ba`, `git show`,
`git diff`, `git merge-base --is-ancestor`, `git ls-tree`, `git log`, a focused Vitest run, and
`npm run verify:plan-freshness`. The target page has no line-number refs to check.

**Counts.** 3 breaks.

**Break 1 — dev preview boot ceiling (lines 58–59 and 110–111).** The budget gives dev preview
`boot.maxKiB = budget.boot.maxKiB + allowanceKiB` in
`scripts/lib/chunk-budget-dev-preview.ts:195,204`: 1,213 + 4 = 1,217 KiB. `scripts/chunk-budget.json`
lines 2–4 hold `boot.maxChunks: 29`, `boot.maxKiB: 1213`, and line 49 holds
`devPreview.bootAllowanceKiB: 4`; `devPreviewCaps` returns `bootMaxChunks` 29 and `bootMaxKiB`
1,217. The page's 25 chunks / 1,216 KiB is the measured dev boot closure (below both caps), and
`docs/agent/state/fix-offline-net-3-2026-12-17.md:36,52` already records "dev preview boot 1216
KiB of 1217 KiB". So the ceiling is 1,217 KiB, not 1,216 KiB; the chunk ceiling is 29, not 25.
The same 1,216 KiB ceiling error is in the plan constraint line 13, `V3_TAG.md:58-59`, all four
budget reason tails and the wire entry.

**Break 2 — dev preview precache ceiling stale (lines 61–62 and 110–111).** `e252820c4` raised
`devPreview.precacheKiB` 4,935 to 4,939. After it, `f4b4ea5e6` (2026-12-18T04:14:14Z, Desktop
Sandbox section) raised the scalar to 4,949, and `567455ab2` (2026-12-18T05:41:29Z, merge-train
speedup 2) raised it to 4,955. The current scalar is 4,955; the current reason tails still repeat
the old 4,939 sentence, which does not change the scalar. The page's "4,935 to 4,939" is a
landing-time value now stale at the tip. Both README state rows at `docs/README.md:140` and
`docs/agent/README.md:132` repeat 4,939; the wire entry repeats it too. The old wire entry is
left as history.

**Break 3 — generated files attributed to the wrong refresh (lines 87–88 and 129–132).**
`git show --stat --format='' e252820c4` lists 17 files and does not include
`docs/agent/state/REMAINING_WORK.md` or `src/app/adminPlanRunSummary.ts`; `git diff --name-only
e41316a4c e252820c4` also omits both. They were changed by the parallel landing `60d897728`
(2026-12-18T00:23:44Z), an ancestor of `e41316a4c`, and `git diff 60d897728 e252820c4` shows no
durable-plan row change in either file (its lines already showed `workorder-durable-backup-now-1`
with one open step and one `[DONE]`). `npm run verify:plan-freshness` exits 0 on the landing tip,
so the rows are correct at the tip; the page wrongly says this job/commit refreshed them.
