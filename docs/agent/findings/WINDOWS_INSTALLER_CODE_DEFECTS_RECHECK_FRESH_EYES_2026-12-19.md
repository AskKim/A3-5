SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows installer code defects state page recheck fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes recheck of
[`docs/agent/state/windows-installer-code-defects-2026-12-18.md`](../state/windows-installer-code-defects-2026-12-18.md)
on fresh `origin/main` `3a97d5603` (`3a97d5603d1f502eecd5a243d6e2a7504b0b2ad5`), fetched on
2026-12-19. All 150 lines (1,416 words, 11,086 bytes, blob
`fbc8d8d0796009ad12835e19ba9f52b67f5edca6`) were read. The requested findings path
`docs/agent/findings/WINDOWS_INSTALLER_CODE_DEFECTS_FRESH_EYES_2026-12-18.md` already holds the
earlier 2026-12-18 read of the 99-line page (`d7ee37f6a`, fix status `e1ea2ce88`); that file was
left untouched, and this new read uses
`docs/agent/findings/WINDOWS_INSTALLER_CODE_DEFECTS_RECHECK_FRESH_EYES_2026-12-19.md`. The page was
added in `d969e9706` (merged by `ac092106f`), had its shell-check citations fixed in `9db9d239f`,
and had the 2026-12-19 recheck section added in `b160b10e8` (parent `01cc1dfb0`). The target page,
code, plans, workflows and old README rows were not edited; only this findings page, one row in
each findings README and one new `chats` wire entry are added.

**Result: 3 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `7410aa499`, fix commit `4796f70a1`).** All 3 breaks are fixed in [`docs/agent/state/windows-installer-code-defects-2026-12-18.md`](../state/windows-installer-code-defects-2026-12-18.md): break 1 replaces the stale opening "offers no in-app update" wording and Defect 7's removed sentence with the shell update-line text set in `b160b10e8`; break 2 records that the plan has no `claimed_by` and no claim file and that chat label `c61d61a` was not recorded as a claim; break 3 says `vaultSnapshot` ignores key and data, writes no file, and creates the empty `bridge-storage` folder if missing (`fs::create_dir_all` at `lib.rs:371`). A new `chats` wire entry records the fix. The break count stays 3 and the read below is kept as written.

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 14–15, 82–86 | PART 1 says the Admin build stamp "offers no in-app update"; Defect 7 says it now shows "Windows app updates arrive with a new installer. In-app update is not available yet." and calls the test text "honest text". | At the tip `AdminBuildStamp`'s shell branch shows `Windows app updates are checked on launch. A signed update shows an update line in the app.` when no update waits, or `Windows update v<version> is ready. Use the update line in the app to install it.` when one waits. The old "new installer" sentence no longer exists in the source; `b160b10e8` replaced it, and the page's own recheck at lines 118–126 says so. Defect 7 and the opening sentence are stale current-tense claims unless marked as the 2026-12-18 state. | `nl -ba src/components/AdminBuildStamp.tsx \| sed -n '419,439p'`; `git show b160b10e8 -- src/components/AdminBuildStamp.tsx`; `desktop-wrapper/UPDATER_RELEASE.md:101-102`; target page lines 118–126. |
| 2 | 106 | "Plan `workorder-windows-installer` claimed as `c61d61a`." | No claim record for `c61d61a` was saved. `workorder-windows-installer.yaml` has no `claimed_by` at `b160b10e8` or the tip, and `docs/plans/claims/` holds only `README.md` and `workorder-android-sign-in-return.json` at both trees. `git log --all -- docs/plans/claims/workorder-windows-installer.json` ends with the earlier claim `c01fb0a` released in `c21934578` (2026-12-18T06:41:26Z). `c61d61a` matches the naming rule (chat id `freebuff/61d61a3395ed8dab67342250` gives label `c61d61a`), but no claim file or marker was recorded. | `git show b160b10e8:docs/plans/workorder-windows-installer.yaml \| grep -n claimed_by` -> none; `git ls-tree -r --name-only b160b10e8 docs/plans/claims`; `git log --all -- docs/plans/claims/workorder-windows-installer.json`; `git log --all -S 'c61d61a' --oneline` -> only `b160b10e8` (this page's text). |
| 3 | 23, 136–137 | The recheck says the shell answers `vaultSnapshot` with a file list "without reading `key` or `data` or writing anything" and that it "writes nothing". | `bridge_storage_op`'s `"list" \| "vaultSnapshot"` branch calls `fs::create_dir_all(&root)` at `lib.rs:371` before `fs::read_dir` (lines 372–379). It therefore creates `<sandboxes_root>/<active_id>/bridge-storage` when that folder is absent. It does not read `key` or `data` and writes no file, but "writing anything" and "writes nothing" are too strong. | `nl -ba desktop-wrapper/src-tauri/src/lib.rs \| sed -n '359,380p'`; `storage_root` at lines 205–212. |

### What matched

- **Page shape and history.** The page has the SPDX header, `Last-Edited Timestamp: 2026-12-19`,
  both PART headings, 150 lines (1,416 words, 11,086 bytes). `d969e9706` added it (merged by
  `ac092106f`), `9db9d239f` fixed the two shell-check citations, and `b160b10e8` added the recheck
  section and updated the plan note. All three are ancestors of `origin/main`. `2754c082f` is the
  sole parent of `58d7053e2`; `ac322c547` is an ancestor of `01cc1dfb0` (parent of `b160b10e8`).
- **The five defect fixes hold at the tip.** `lib.rs:578-584` returns
  `Beside the app (portable)` / `App data folder (installed)` and `manifest_to_json` at line 604
  returns `recordsFolderLabel`; `public/desktop-print.js` has `fallbackCloseWindow` (lines 91–118);
  `sandboxes.rs:134-142` has `is_backup_destination` and `lib.rs:813` skips it in `zip_directory`;
  `lib.rs:550`, `884`, `905` use `app.request_restart()`; `public/desktop-sandbox-chooser.js:114`
  calls `bridge_sandbox_rename` from the inline row input with no `window.prompt`.
  `BRIDGE_CONTRACT.md:152` holds the quoted rule "Never expose raw filesystem paths". The named
  tests exist in `windowsShellPhase1.test.ts`, `desktopPrintScript.test.ts`,
  `desktopSandboxSection.render.test.tsx`, `desktopSandboxChooser.test.ts` and `sandboxes.rs`.
- **The two shell checks hold.** The existing `dist/index.html` (built 2026-12-19 08:00) has no
  match for `serviceWorker`, `registerSW`, `register-sw`, `sw.js` or `virtual:pwa`; `dist/sw.js`
  exists. `initPwaUpdater` returns before `startServiceWorker` in `desktop-tauri`
  (`src/storage/pwaUpdateManager.ts:579-590`), guarded by `pwaUpdateRemainder.test.ts:168-178`.
  `AdminBuildStamp` skips the fetch in the shell (effect at `AdminBuildStamp.tsx:381-386`) and its
  shell branch at lines 419–438 has no Check for update or Reload button. The old sentence quoted
  in Defect 7 is still in `58d7053e2`, but was replaced in `b160b10e8` (break 1 covers the page's
  stale current-tense wording). `UPDATER_RELEASE.md:101-102` matches the new sentence.
- **Red-first and test counts.** At `58d7053e2` the five named files hold 46 tests
  (22 + 6 + 1 + 1 + 16); 8 failed + 38 passed = 46. The seven focused files at that commit hold 73
  tests (22 + 6 + 1 + 1 + 16 + 16 + 11, adding `adminBuildStamp.updateCheck.test.tsx` and
  `pwaUpdateRemainder.test.ts`), and `builtServiceWorker.test.ts` holds 4. The recheck counts match
  the tip: `adminBuildStamp.render.test.tsx` 17, `windowsShellPhase1.test.ts` 26,
  `windowsShellUpdater.test.ts` 20, `builtServiceWorker.test.ts` 4 = 67. A focused run of those
  four plus the other five related files at the tip passed 9 files / 106 tests.
- **The recheck claims apart from break 2 and break 3.** `01cc1dfb0` is the parent of `b160b10e8`;
  `ac322c547` is its ancestor; the wire entry at `docs/agent/team/wire/chats.md` for chat
  `freebuff/61d61a3395ed8dab67342250` matches the recheck. `AdminBuildStamp.tsx:432-436` gives the
  two new strings and `b160b10e8` added the waiting-version test. `safe_storage_key`
  (`shell_naming.rs:76-90`) accepts only `[A-Za-z0-9._-]`, rejects empty, over-200, leading/trailing
  dot, `..` and reserved device names. `storage_root` resolves
  `<sandboxes_root>/<active_id>/bridge-storage`. `mirrorSnapshotToNativeVaultIfWrappedAction`
  (`useBackupExports.ts:109-158`) is the only non-test caller that sends `action: 'vaultSnapshot'`;
  `NativeBridgeStorageAdapter` is the only code that sends `action: 'write'`
  (`nativeBridgeStorageAdapter.ts:129`); `requiresIosStorageBridge` is only true for
  `ios-wkwebview` (`platformBridge.ts:269`); OPFS and IndexedDB candidates are pushed before the
  native candidate (`resilientStorageAdapter.ts:160-185`); `createPedigreeDomainStorageAdapter`
  gates it on the iOS flag (`pedigreeAppWiring.ts:192,240`); and `decodeBridgeValue`
  (`nativeBridgeStorageAdapter.ts:37-51`) decodes the JSON/base64 wrapper. The key checks sit in
  front of read, write and delete.
- **No-change statements and plan.** `58d7053e2` changed 15 files and no workflow, `release.yml`,
  live deploy, prompt, budget, ceiling or plan. `b160b10e8` changed 13 files and no gate, ceiling,
  budget, prompt, workflow, `release.yml` or live deploy; it did update
  `workorder-windows-installer.yaml` (row 13 `[DONE] LOW — print window label and other shell
  checks` with the three results) as the page says. The Phase 1 real-Windows run row and the Phase
  2 and Phase 3 rows remain `[TODO]`; the real-Windows updater proof remains open in
  `docs/agent/state/windows-shell-updater-1-2026-12-18.md`.
- **README state rows and wire history.** Existing state rows in `docs/README.md` and
  `docs/agent/README.md` describe the fix and the 2026-12-19 recheck without repeating a wrong test
  count or commit. Old wire entries for the 2026-12-18 fix and read are left as written history.

### Notes (not counted as breaks)

- **Requested path already occupied.** The WO named
  `WINDOWS_INSTALLER_CODE_DEFECTS_FRESH_EYES_2026-12-18.md`, but that file is the earlier read of
  the 99-line page and its fix status. It was kept as written; this read uses the new `RECHECK`
  filename.
- **Plan `verified:` line is stale.** `docs/plans/workorder-windows-installer.yaml:34` still lists
  `adminBuildStamp.render.test.tsx 16; 36 total`, though `b160b10e8` added the 17th test and the
  target page's recheck correctly says 17 passed. This is a plan-line issue, outside this docs-only
  read, not a wrong claim in the target page.
- **Historical counts are not stale.** The 73-test and 16-case figures belong to `58d7053e2`; later
  commits added tests (106 tests across the 9 related files at the tip), so they are not counted as
  breaks.
- **Rust tests.** `rustc` is not installed in this workspace, so the `sandboxes.rs` test was not
  run here. The page's statement matches this workspace. The plan line recording `rustc-test=pass`
  comes from another run and was not replayed here.

### What could not be checked from the tree

- The red-first run on `2754c082f` (8 failed, 38 passed) was not replayed; the test counts at the
  old and fixed commits support the figure.
- `tsc --noEmit`, the original `npm run build -- --base=/`, and the old-tree 7-file / 73-test run
  were not replayed. The existing `dist/index.html` and `dist/sw.js` were checked, and the focused
  tests above were re-run at the tip.
- No Windows machine or Windows workflow run was used. The page's real-Windows limits and open
  rows still hold. No claim file exists for `c61d61a`, so the claim cannot be confirmed (break 2).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `3a97d5603d1f502eecd5a243d6e2a7504b0b2ad5` (`3a97d5603`), fetched
2026-12-19. Target page `docs/agent/state/windows-installer-code-defects-2026-12-18.md`: 150 lines,
1,416 words, 11,086 bytes, blob `fbc8d8d0796009ad12835e19ba9f52b67f5edca6`. History:
`d969e9706f65cdc0df2c5f7138e447deb11e5e93` (2026-12-18T20:16:38Z, added; merged
`ac092106fb4b49c9e14ef8e80bd6f7b9c22afe03`), `9db9d239f30d91375333444ecc84d24e8412b9fe`
(2026-12-19T01:17:03Z), and `b160b10e81205b43600117f211185658c4fc27d7` (2026-12-19T03:26:09Z,
parent `01cc1dfb041aa15e932bdb6b4570117a52909e44`). Page added after code commit
`58d7053e2dc6a18b1a22aeae071473b0aae5e1ce` (parent
`2754c082f98d9d7d2d5c2c5b7100421d6c57eec0`). The requested read path already held
`d7ee37f6a`/`e1ea2ce88`; docs-only changes here are this findings page, its two README rows and
the new wire entry.

**Method.** Read all 150 lines. Checked page, source, tests, plans, README rows and wire with
`git show`, `git diff`, `git log`, `git merge-base --is-ancestor`, `git ls-tree`, `git log -S`,
`nl -ba`, grep and `git rev-parse`. Ran `npx vitest run` on the 9 focused files
(`adminBuildStamp.render.test.tsx`, `windowsShellPhase1.test.ts`, `windowsShellUpdater.test.ts`,
`builtServiceWorker.test.ts`, `desktopPrintScript.test.ts`, `desktopSandboxChooser.test.ts`,
`desktopSandboxSection.render.test.tsx`, `adminBuildStamp.updateCheck.test.tsx`,
`pwaUpdateRemainder.test.ts`) -> 9 files / 106 tests passed. Checked existing `dist/index.html`
with `grep -nEi 'serviceWorker|registerSW|register-sw|sw\.js|virtual:pwa'` -> no matches, and
`dist/sw.js` present. Did not edit the target page, code, plans, workflows or old README rows.

**Counts.** 3 breaks.

**Break 1 — stale shell-stamp sentences in PART 1 and Defect 7 (lines 14–15, 82–86).** The page
was written after `58d7053e2`, where the shell text was the old "new installer / In-app update is
not available yet." sentence. `b160b10e8` changed `AdminBuildStamp.tsx` to the checked-on-launch
and waiting-version sentences now at lines 432–436 and `UPDATER_RELEASE.md:101-102`; the page's own
recheck lines 118–126 state the old sentence was false. Defect 7 and the opening "offers no in-app
update" should be marked as the 2026-12-18 state or updated to the current sentence. Smallest fix:
qualify Defect 7 and PART 1 line 15 with "at `58d7053e2`" / "superseded in `b160b10e8`", or quote
the current checked-on-launch sentence and say no browser update button is shown.

**Break 2 — claim `c61d61a` is not recorded (line 106).** `c61d61a` exists only in this state page
(`git log --all -S 'c61d61a' --oneline` -> `b160b10e8`). At `b160b10e8` and the tip,
`workorder-windows-installer.yaml` has no `claimed_by`, `docs/plans/claims/` has only `README.md`
and `workorder-android-sign-in-return.json`, and the claim history for
`workorder-windows-installer.json` ends with `c01fb0a` released in `c21934578`. The label matches
the chat-id rule, but no claim was saved. Smallest fix: say "chat label `c61d61a`; no plan claim was
made" (or cite the actual claim file if one exists outside git).

**Break 3 — `vaultSnapshot` does create a folder (lines 23, 136–137).** Rust
`bridge_storage_op` matches `"list" | "vaultSnapshot"` and calls `fs::create_dir_all(&root)` at
`lib.rs:371` before reading the directory. It returns names only and ignores `key` and `data`, but
it creates `<sandboxes_root>/<active_id>/bridge-storage` if absent, so "writes nothing" and
"without ... writing anything" are wrong. Smallest fix: change both to "writes no file (it creates
the empty `bridge-storage` folder if missing)".

**Commands run.** `git log --all -- docs/plans/claims/workorder-windows-installer.json`;
`git ls-tree -r --name-only b160b10e8 docs/plans/claims`; `git show b160b10e8 -- <files>`;
`git merge-base --is-ancestor`; `nl -ba`; `grep`; `npx vitest run <9 files>`.

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire`, `npm run verify:wire-index`, `git diff --check`.
