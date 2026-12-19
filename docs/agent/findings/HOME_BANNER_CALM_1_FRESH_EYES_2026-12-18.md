SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Home banner calm 1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/home-banner-calm-1-2026-12-18.md`](../state/home-banner-calm-1-2026-12-18.md)
on fresh `origin/main` `bbc4a59bf` (`bbc4a59bfa8e6cee06054654783afb5c9f1013bc`). All 40 lines
(33 non-blank, 2,522 bytes) were read. Every path, quoted banner word, test name, README row and
wire entry claim was checked against the tree and git history. The source page was not edited;
no code, README or copy changed.

**Result: 1 break.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `375059b8f`, commit `576e30edb`).** The break is fixed in [`docs/agent/state/home-banner-calm-1-2026-12-18.md`](../state/home-banner-calm-1-2026-12-18.md): lines 16–20 now say the shell banner is off Home only while no snapshot snooze is persisted, since a stored `snapshot.settings.backupReminderSnoozedUntilMs` (`0` after a backup export or an expired `Snooze 24h` timestamp) wins over Home's `Infinity` local input and lets `showDismissibleBanner` be true on Home again; the code list now names `useBackupExports.ts` / `backupReminder.ts`; and both state README rows now state the same true fact. The old wire entry is left as written history and a new `chats` wire entry records this fix. The read below is kept as written and the break count stays 1.

| # | Lines | What the page says | What is true now | Proof |
| --- | --- | --- | --- | --- |
| 1 | 16-18, 27-28 | "The shell backup banner is off Home only and still shows on Settings and other routes"; Home "uses the existing snooze input to suppress the shell banner". | Home only passes `localSnoozedUntilMs: Infinity`. A persisted `snapshot.settings.backupReminderSnoozedUntilMs` wins over that local value, so once the field is set (to `0` by a backup export, or to a timestamp by `Snooze 24h`), an expired value stops suppressing the shell banner on Home. `showDismissibleBanner` is then true on Home and the shell banner renders again beside the Home row. The new hook test passes no snapshot snooze field, so it misses this path. The same claim is repeated in `docs/README.md:114`, `docs/agent/README.md:110` and `docs/agent/team/wire/chats.md:837`. | `src/hooks/useWorkspaceStore.ts:756` passes `Infinity` on `route === 'home'`; `src/hooks/workspaceStore/useBackupExports.ts:203-206` resolves `snapshot?.settings.backupReminderSnoozedUntilMs` before the local value; `src/hooks/workspaceStore/backupReminder.ts:106` returns `snapshotSnoozedUntilMs ?? localSnoozedUntilMs ?? 0`; `src/hooks/workspaceStore/useBackupReminderActions.ts:63` writes `backupReminderSnoozedUntilMs: 0` on a backup export and `:79` writes `untilMs` on snooze; `src/domain/backupStatus.ts:533-534` sets `isSnoozed = snoozedUntilMs > nowMs` and `showDismissibleBanner = hasRealData && needsReminder && !isSnoozed`; `src/App.tsx:1192` renders the shell banner from `showDismissibleBanner`. |

### What matched

- **Target page and history.** 40 lines (33 non-blank, 2,522 bytes), blob
  `d7c34de4ce6f273876d57d9facc3aed3c1f4275b`; added by `d0fbf73e0`
  (`fix(home): compress Home notices into one calm stack`, parent `f22e12bf4`), then line 10 was
  changed by `ea885b4aa` (2026-12-18T21:21:57Z) which retired the findings page. `d0fbf73e0` and
  the landing merge `376620293` (`queue-1797562273430-d0fbf73`) are ancestors of `origin/main`.
- **Paths and source copy.** All six cited code paths exist. `HomeSpeciesScreen.tsx:436` has
  `Home notices`; `:440` has `Backup reminder`; `:464` has `Save to Vault`; `:473` has
  `Open Backups`; `:482` has `Snooze 24h`; `compact` is passed at `:491` and `:504`.
  `routes/home.tsx:103` passes `store={store}`. `SampleDataNudges.tsx:70,83` gives the Home
  warning the terracotta dashed border and `AlertTriangle`; `SampleDataNotice.tsx:222,235` has
  the compact mode. `DeviceCapabilityCard.tsx:219,258-273,288` collapses fresh non-onboarding
  Home at every width and opens on `Details`; the onboarding branch is preserved. The 62 px row
  is the measured height recorded in the retired findings page (`ea885b4aa^:...:14,17`); source
  gives 2 px border + 24 px padding + 36 px button = 62 px minimum.
- **Defect row.** `HOME-BANNER-CALM-1` had a defect row and failing check in the retired findings
  file (`ea885b4aa^:docs/agent/findings/HOME_BANNER_CALM_1_2026-12-18.md:31-35`). No
  `HOME-BANNER-CALM-1` row exists in `docs/agent/state/REMAINING_WORK.md` or `docs/plans/*.yaml`
  at the tip, and the state page claims none.
- **Tests and numbers.** New test file has 4 tests; hook test is
  `src/hooks/__tests__/backupExportsResiduals.test.ts:336`; updated Home expectations are in
  `DeviceCapabilityCard.test.tsx` in `d0fbf73e0`. Focused run on this tip: 2 files / 17 tests
  passed. `1,242,094 B = 1,212.98 KiB`; 1,213 KiB = 1,242,112 B, 18 B spare; `scripts/chunk-budget.json`
  boot `maxKiB` is 1213 and `d0fbf73e0` did not touch the budget.
- **README rows and wire entry.** Both state rows exist (`docs/README.md:114`,
  `docs/agent/README.md:110`) and their links resolve; their base `f22e12bf4`, summary and test
  lines match the retired findings page. The wire entry at `docs/agent/team/wire/chats.md:836-841`
  exists with base `f22e12bf4`, the test paths, the `PHONE_TEST_LIST.md:778-808` quick check and
  the no-change list matching `d0fbf73e0` (no `src/main.tsx`, `src/App.tsx`, `index.html`,
  `scripts/chunk-budget.json` or `prompts/**` change).

### Notes (not counted as breaks)

- **Retired findings line (line 10).** This is the retirement sweep's standard self-carrier line,
  identical to `admin-quick-add-1-2026-12-18.md`, `herd-nobreed-filter-1-2026-12-18.md` and
  `stress-marked-count-mixup-1-2026-12-18.md`; the retirement is listed at
  `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`. The old wire entry keeps the
  deleted findings path as written history.
- **No fix commit or merge named.** The state page and wire entry name no fix commit or landing
  merge; only the base `f22e12bf4` is named (parent of `d0fbf73e0`). This is not a wrong claim; the
  actual fix and landing are `d0fbf73e0` / `376620293`.
- **"Two green sample notices" (line 12).** Pre-fix `SampleDataNotice` was sage-tinted; pre-fix
  `SampleDataNudges` had a plain surface with a sage `Sparkles` icon, so "green" is a loose colour
  description, not a wrong path or count.

### Not re-run

- The 390 × 844 and 1280 × 900 later-load browser walks, console/page error counts (including the
  Settings shell banner walk) and the red-first 4/17 failure were not re-run. The old-tree focused
  9 files / 140 tests were not replayed; on this tip the two named suites pass 2 files / 17 tests.
- `npx tsc --noEmit`, `npm run build`, `assets/index-JDsUn1Nx.js`, `npm run verify:bundle-budget`
  and old-tree `npm run verify:gates` were not rebuilt or re-run; the 1,213 KiB ceiling, byte
  arithmetic and build arenas were checked from the committed budget file and git history.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `bbc4a59bfa8e6cee06054654783afb5c9f1013bc` (`bbc4a59bf`), fetched
at the start of the read. Target page is 40 lines, 33 non-blank, 2,522 bytes, blob
`d7c34de4ce6f273876d57d9facc3aed3c1f4275b`; added in `d0fbf73e0` (2026-12-18T02:50:04Z, parent
`f22e12bf438d681df442778b64a3ee64d1d8f8fc`), last changed in `ea885b4aa` (2026-12-18T21:21:57Z).
Read-only on the target page; docs only.

**Break 1 — shell banner suppression is not Home-only once snapshot snooze is set (lines 16-18,
27-28; repeated at `docs/README.md:114`, `docs/agent/README.md:110`,
`docs/agent/team/wire/chats.md:837`).**

- `src/hooks/useWorkspaceStore.ts:756` passes
  `localSnoozedUntilMs: route === 'home' ? Infinity : localSnoozedUntilMs`.
- `src/hooks/workspaceStore/useBackupExports.ts:203-206` calls
  `resolveEffectiveSnoozedUntilMs(snapshot?.settings.backupReminderSnoozedUntilMs, localSnoozedUntilMs)`.
- `src/hooks/workspaceStore/backupReminder.ts:102-107` returns
  `snapshotSnoozedUntilMs ?? localSnoozedUntilMs ?? 0`; `backupReminder.test.ts:104-111` pins
  that precedence, including a stored `0`.
- `src/hooks/workspaceStore/useBackupReminderActions.ts:63` writes
  `backupReminderSnoozedUntilMs: 0` on every backup export; `:79` writes the snooze `untilMs`.
- `src/domain/backupStatus.ts:533-534` computes
  `showDismissibleBanner = hasRealData && needsReminder && !(snoozedUntilMs > nowMs)`;
  `src/App.tsx:1191-1194` renders the shell banner from `showDismissibleBanner` on every route
  except import/export.
- Therefore after a backup export (`0`) or an expired snooze timestamp, the snapshot value
  overrides Home's `Infinity`; when `needsReminder` becomes true, the shell banner renders on
  Home again while `HomeSpeciesScreen.tsx:154-160` also renders the Home backup row (it checks
  the snapshot snooze setting). Only the `undefined` snapshot-snooze path is Home-suppressed.
- The added hook test at `src/hooks/__tests__/backupExportsResiduals.test.ts:336-356` renders
  `useBackupExports` with `localSnoozedUntilMs: Infinity` over `makeEmptySnapshot()`, which has no
  `backupReminderSnoozedUntilMs`, so it does not cover the snapshot-set path. Focused run on this
  tip: `npx vitest run src/components/__tests__/homeBannerCalm.render.test.tsx src/hooks/__tests__/backupExportsResiduals.test.ts`
  passed 2 files / 17 tests.

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-18 | title, timestamp, retirement line, four-panel summary, compact stack description, onboarding | matches, except break 1 at lines 16-18; quoted copy all present in source |
| 20-40 | Defect, Code, Tests, Checks, No change | break 1 repeated in Code at 27-28; paths, quoted copy, retired findings page and defect-row history, test names and focused 17/17 tests match; red-first 4/17, old builds/walks not re-run |

**Break summary for fix round.** One wrong claim in the source page: the shell backup banner is
not off Home only when a persisted `snapshot.settings.backupReminderSnoozedUntilMs` exists (backup
export writes `0`; snooze writes a timestamp), because that value beats Home's `Infinity` local
snooze input. Both README state rows and the old `chats` wire entry repeat the claim. The source
page, code and READMEs were not edited here.

**Checks on this docs commit:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.
