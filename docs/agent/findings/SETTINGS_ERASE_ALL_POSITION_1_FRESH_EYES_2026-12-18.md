SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SETTINGS-ERASE-ALL-POSITION-1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/settings-erase-all-position-1-2026-12-18.md`](../state/settings-erase-all-position-1-2026-12-18.md)
on fresh `origin/main` `5c82707f2` (`5c82707f24fb2e3e63b58d7201e25264399cd315`), fetched on
2026-12-19. All 30 lines (23 non-blank, 2,768 bytes) were read. The page was added in `fdae02ffc`
(parent `b6da6ced7`) and has only that one commit. The target page, code, workflows, plans and old
wire entries were not edited; only this findings page, one row in each README and one wire entry
are added. The target state page already has rows in `docs/agent/README.md:53` and
`docs/README.md:64`, so no state row was added.

**Result: 2 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `67c63ec32`).** All 2 breaks are fixed in [`docs/agent/state/settings-erase-all-position-1-2026-12-18.md`](../state/settings-erase-all-position-1-2026-12-18.md). Break 1: the page now says the move changed only placement and records the later `9e2884d3c` plain error wording and `64efe9964` lowercase typed phrase `erase everything` (matched without regard to case), with the current heading and buttons; the recheck line asks for the current copy and lowercase phrase, and both README state rows are corrected. Break 2: the What changed list now names `docs/agent/state/factory-reset-everywhere.md` (Settings location and Files row updated) and `KNOWLEDGE_BASE.md` (regenerated footprint counts). A new chats wire entry records the fix. The read below is kept as written and the break count stays 2.

**Breaks.**

1. **Lines 12-13, 28 and 30 say the FactoryResetPanel wording, confirm step and typed phrase are
   unchanged; later commits changed them.** At `fdae02ffc` the panel was untouched, but on the
   current tree `9e2884d3c` (2026-12-19T00:22:09Z, landed in merge `cd4cbd498`) replaced the
   panel's raw error text with plain sentences
   (`src/components/FactoryResetPanel.tsx:69-75,88-90,101-103`), and `64efe9964`
   (2026-12-19T04:48:25Z, landed in merge `d1e384533`) changed the typed phrase from
   `ERASE EVERYTHING` to lowercase `erase everything` in
   `src/domain/developmentGuardrails.ts:292` and removed the input's `uppercase` class
   (`src/components/FactoryResetPanel.tsx:222-231`); `erase_everything` now matches the lowercase
   phrase case-insensitively (`src/domain/developmentGuardrails.ts:303-306`), and
   `src/components/__tests__/factoryResetPanel.test.tsx:87-88` types `erase everything`. Kim's A6
   ruling in `docs/agent/state/one-thing-two-names-2026-12-18.md:91` also names `erase everything`
   as the typed phrase. Smallest fix: qualify the "unchanged" statements as true at `fdae02ffc`
   (the move itself did not touch the panel), add the later `9e2884d3c` and `64efe9964`
   wording/phrase changes so line 30 no longer tells Kim the typed phrase is unchanged, and update
   the two README state rows (`docs/README.md:64`, `docs/agent/README.md:53`) that also say
   wording/confirmation unchanged.
2. **Lines 23-27 list what changed but omit two files changed in the same commit.** `git show
   --name-status --format= fdae02ffc` lists 11 paths: it changed
   `docs/agent/state/factory-reset-everywhere.md` (lines 42 and 56 now put the panel at the bottom
   of Settings and point to `SETTINGS-ERASE-ALL-POSITION-1`) and regenerated the footprint numbers
   in `KNOWLEDGE_BASE.md` (852 to 853 test files, 252,068 to 252,137 test lines, 258,939 to 258,940
   source lines; `git show fdae02ffc -- KNOWLEDGE_BASE.md`). The page lists the Settings screen,
   test, two desktop docs, this page, the two READMEs and the wire entry, but not these two.
   Smallest fix: add a bullet naming `docs/agent/state/factory-reset-everywhere.md` (Settings
   location row and Files row updated) and `KNOWLEDGE_BASE.md` (generated footprint counts).

**What matched.**

- **Base and landing history.** `fdae02ffc` (2026-12-18T20:58:52Z) has parent `b6da6ced7`
  (2026-12-18T20:43:14Z), matching the Base line; it is on `origin/main` through merge `1868ab75f`
  (2026-12-18T21:00:06Z, queue branch `queue-1797627568326-fdae02f`). Its stat is 11 paths.
- **Settings move.** `SettingsAndSyncScreen.tsx` no longer renders the factory reset inside the
  left column after `StorageMemorySection`; at the tip the form closes at line 296 and
  `<FactoryResetPanel snapshot={snapshot} testId="settings-factory-reset" />` is at line 302, after
  the two-column grid and form and before the privacy footer at lines 304-311. All six section
  ids exist in the order `identity`, `species_standards`, `storage_memory`, `appearance`,
  `calendar`, `backup_install_shortcuts` (Calendar is conditional on `calendarModuleEnabled`).
  The Storage Stress panel is still at `StorageStressPage.tsx:1183`.
- **Test.** `src/components/__tests__/settingsEraseAllPosition.test.tsx` exists and renders the
  real screen; it compares the six section landmarks and `settings-factory-reset` in document
  order. On the old layout reset sat between `storage_memory` and `appearance`, so the final
  `backup_install_shortcuts` before reset check fails. On the tip:
  `npx vitest run src/components/__tests__/settingsEraseAllPosition.test.tsx` passes (1 test), and
  the five focused factory-reset/Settings suites (`factoryResetPanel.test.tsx`,
  `settingsEraseAllPosition.test.tsx`, `settingsAndSyncScreenFlows.render.test.tsx`,
  `healthAndSettingsPanels.render.test.tsx`, `saveFailureNotice.settingsPanels.render.test.tsx`)
  pass 5 files / 66 tests. Merge Train run `50387203511` for `fdae02ffc` completed success; the
  job's drain-queue step is success (it runs `verify:gates --skip-build`; the later CI run on merge
  `1868ab75f` failed `Test, Typecheck & Build` on the pre-existing red `releaseReadiness.test.ts`
  fixed separately in `bo.md:58`).
- **Uninstall docs.** `desktop-wrapper/README.md:39-50` has the Windows uninstall section
  (`Start over: erase everything in this browser`, installed `%LOCALAPPDATA%\org.askkim.pedigree\`,
  admin-test `%LOCALAPPDATA%\org.askkim.pedigree.admintest\`, portable `sandboxes\` beside the
  `.exe`, uninstaller leaves data); `desktop-wrapper/INSTALLER_TARGETS.md:7,16` has the matching
  table row and guardrail. Those paths match `tauri.conf.json:5` (`org.askkim.pedigree`),
  `tauri.admin-test.conf.json:3` (`.admintest`) and `sandboxes.rs:44-54,74-93` (portable
  `exe_dir/sandboxes`, installed `app_local_data_dir/sandboxes`, legacy `EBWebView`). No
  uninstaller code changed in `fdae02ffc`, and no later commit changed the uninstall section.
- **Rows and wire.** Both state rows exist (`docs/README.md:64`, `docs/agent/README.md:53`), and
  the chats wire entry is at `docs/agent/team/wire/chats.md:528-533`. The old wire entry line 530
  calls the new test `settingsEraseAllPosition.render`; the file is
  `settingsEraseAllPosition.test.tsx`. That old wire line is left as history and is not counted as
  a target-page break.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `5c82707f24fb2e3e63b58d7201e25264399cd315`, fetched 2026-12-19.
Target page 30 lines, 23 non-blank, 2,768 bytes, blob
`f16aebd628e30a0872c042913922a02c9dadd79a`; one commit `fdae02ffc`, no edits after it.

**Checks run.** Read all 30 target lines; `git show` on `fdae02ffc`, `b6da6ced7`, `1868ab75f`,
`9e2884d3c`, `64efe9964` and `f72148ab2`; `git diff fdae02ffc origin/main` on the Settings screen,
FactoryResetPanel, guardrails, desktop docs and sandboxes; `git show --name-status` on
`fdae02ffc`; read both README tables and the wire entry; ran the focused five Vitest suites
(5 files / 66 tests pass) and checked Merge Train run `50387203511` and CI run `50388023329`.
No target page, code, workflow, plan or old wire entry changed.

**Break count.** 2: stale FactoryResetPanel wording/typed-phrase claims after later commits
(`9e2884d3c`, `64efe9964`), and the incomplete What changed list missing
`docs/agent/state/factory-reset-everywhere.md` and `KNOWLEDGE_BASE.md`.
