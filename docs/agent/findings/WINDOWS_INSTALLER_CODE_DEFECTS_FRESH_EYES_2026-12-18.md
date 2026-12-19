SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows installer code defects state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/windows-installer-code-defects-2026-12-18.md`](../state/windows-installer-code-defects-2026-12-18.md)
on fresh `origin/main` `d3d11bf7f` (`d3d11bf7f226560f59f46481940a00514f21c93a`), fetched on
2026-12-18. All 99 lines (85 non-blank, 6,831 bytes) were read. The page was added in
`d969e9706` (merged by `ac092106f`) and has not changed since. The page, workflows, code, plans
and README rows were not edited; only this findings page, one row in each README and one wire
entry are added.

**Fix status (2026-12-18, fix round on fresh `origin/main` `b517e2b49`, commit `9db9d239f`).** All 2 breaks are fixed in [`docs/agent/state/windows-installer-code-defects-2026-12-18.md`](../state/windows-installer-code-defects-2026-12-18.md): line 62 now cites `(shell check; docs/plans/workorder-windows-installer.yaml:13)` and line 69 now cites `(shell check and fix; docs/plans/workorder-windows-installer.yaml:13)`. No README state row repeated the wrong citation; both README findings rows note this fix round. Old wire entries are left as written history; a new wire entry notes this fix. The read below is kept as written and the break count stays 2.

**Result: 2 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 62 | Defect 6 heading: **Built shell `dist/index.html` service-worker check (audit item 6, check).** | The audit page has findings 1–9 only. Audit item 6 is the LOW failed print-window close defect (`public/desktop-print.js` `plugin:window\|close`), not the service-worker check. The audit page has no service-worker, registration, update-notice or build-stamp item. The service-worker check comes from `docs/plans/workorder-windows-installer.yaml:13` ("check the built dist/index.html for a service-worker registration script ... and keep the worker out of the shell build"). | `nl -ba AskKim/buffy audits/windows-installer-build-2026-12-18.md \| sed -n '135,176p'`; `rg -ni 'service.?worker\|registerSW\|register-sw\|update notice\|check for update\|build stamp\|AdminBuildStamp' AskKim/buffy audits/windows-installer-build-2026-12-18.md` -> none; `nl -ba docs/plans/workorder-windows-installer.yaml \| sed -n '13p'`. |
| 2 | 69 | Defect 7 heading: **Check for update / update notice in the shell (audit item 7, check and fix).** | Audit item 7 is the LOW backup self-zip defect (`zip_directory`), not the update-notice check. The audit page has no Check-for-update or update-notice item. That check comes from `docs/plans/workorder-windows-installer.yaml:13` ("Check that the shell's Check for update button and any update notice do not offer an update the shell cannot install before Phase 3"). | `nl -ba AskKim/buffy audits/windows-installer-build-2026-12-18.md \| sed -n '145,161p'`; `rg -ni 'service.?worker\|registerSW\|register-sw\|update notice\|check for update\|build stamp\|AdminBuildStamp' AskKim/buffy audits/windows-installer-build-2026-12-18.md` -> none; `nl -ba docs/plans/workorder-windows-installer.yaml \| sed -n '13p'`. |

### What matched

- **Page shape and history.** The page has the SPDX header, `Last-Edited Timestamp: 2026-12-18`,
  both PART headings, 99 lines (85 non-blank, 6,831 bytes). It was added in `d969e9706`
  (`docs(state): record Windows installer code defect fixes`) and merged by `ac092106f`; no later
  commit changed it. The page commit changed only `docs/README.md`, `docs/agent/README.md`, the
  state page, `docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/chats.md`.
- **Basis, chat and code commit.** `2754c082f` is the parent of `58d7053e2` and an ancestor of
  `origin/main`; `58d7053e2` is an ancestor of `origin/main` with subject
  `fix(windows-shell): fix installer code defects from the Windows audit`. The page chat and
  branch `freebuff/0e9096aaab0aa6ecdecf50c5` match the wire entry. The 15 files changed by
  `58d7053e2` contain no workflow, `release.yml`, live deploy, prompt, budget, ceiling, plan or
  claim file.
- **The five defects are real at `2754c082f` and fixed at the tip.**
  - `manifest_to_json` at `2754c082f` had `"sandboxesRoot": inner.sandboxes_root.to_string_lossy()`
    (line 435); current `lib.rs:604` returns `recordsFolderLabel`, and `records_folder_label`
    (578–584) returns `"Beside the app (portable)"` or `"App data folder (installed)"`. The
    Settings section (`DesktopSandboxSection.tsx:179`) and chooser (`desktop-sandbox-chooser.js:75`)
    show the label. `BRIDGE_CONTRACT.md:101-108` names the shape and §3 at line 152 holds the
    quoted rule. `WIN-SANDBOX-PATH-1` is at `windowsShellPhase1.test.ts:361`; the render test
    asserts `Beside the app (portable)` at `desktopSandboxSection.render.test.tsx:57`.
  - `public/desktop-print.js` `closeWindow` (99–119) calls `plugin:window|close` and attaches
    `fallbackCloseWindow` (91–97, calls `window.close`) as the rejection handler; the
    rejecting-invoke case `WIN-PRINT-CLOSE-1` is at `desktopPrintScript.test.ts:188-209`.
  - `sandboxes::is_backup_destination` (`sandboxes.rs:134-142`) compares exact and canonical paths;
    `zip_directory` skips it at `lib.rs:813`; the Rust test
    `backup_saved_inside_sandbox_is_never_zipped_into_itself` is at `sandboxes.rs:344-356`; the
    source guard `WIN-SANDBOX-BACKUP-SELF-1` is at `windowsShellPhase1.test.ts:375-386`.
  - `bridge_sandbox_create` (`lib.rs:849-887`) and `bridge_sandbox_switch` (`lib.rs:890-908`) build
    the returned state, drop the lock, call `app.request_restart()` and return `Ok(out)`; old
    `app.restart()` at `2754c082f` lines 702/723 is gone. Guard `WIN-SANDBOX-RESTART-1` is at
    `windowsShellPhase1.test.ts:388-402`.
  - `public/desktop-sandbox-chooser.js` uses an inline text input with Save and Cancel in the row
    (94–129) and calls `bridge_sandbox_rename` on Save (114); `window.prompt` is gone. Test
    `WIN-CHOOSER-RENAME-1` (`desktopSandboxChooser.test.ts:57-107`) drives Rename, checks
    `window.prompt`, types `Kimberly` and saves; the source guard is at
    `windowsShellPhase1.test.ts:404-409`.
- **The two shell checks hold, apart from their audit citations.** `dist/index.html` has no
  case-insensitive match for `serviceWorker`, `registerSW`, `register-sw`, `sw.js` or `virtual:pwa`;
  `dist/sw.js` exists. `initPwaUpdater` (`pwaUpdateManager.ts:581-592`) returns before `registerSW`
  for the desktop shell; `pwaUpdateRemainder.test.ts:168-177` checks that `registerSW` is not
  called and `updateAvailable` stays false. `builtServiceWorker.test.ts:53-56` guards the built
  `index.html` and its 4 tests pass. `AdminBuildStamp.tsx` detects `isDesktopTauriShell()` (236),
  skips the fetch (370–375), and its shell branch (408–427) shows the exact quoted sentence
  `Windows app updates arrive with a new installer. In-app update is not available yet.` with no
  check or reload button. `WIN-SHELL-UPDATE-1` is at `adminBuildStamp.render.test.tsx:158-175`;
  the 16 render cases and 16 update-check cases pass.
- **Red/green and plan claims.** At `58d7053e2` the five red-first files hold 46 tests
  (22 + 6 + 1 + 1 + 16) and the old five files held 39 (18 + 5 + 1 + 0 + 15); the 7 new tests plus
  the changed render assertion account for 8 failed and 38 passed. The seven focused files at
  `58d7053e2` hold 73 tests (22 + 6 + 1 + 1 + 16 + 16 + 11) and `builtServiceWorker.test.ts` holds 4.
  `docs/plans/workorder-windows-installer.yaml:13` is still `[TODO] LOW — print window label and
  other shell checks`, names the two checks and the dormant `bridge_storage_op` write, and row 14
  is the `[TODO] PHASE 1 — prove the shell on a real Windows run` row. No plan file or claim was
  changed by `58d7053e2`.
- **README rows and wire entry.** `docs/README.md:47` and `docs/agent/README.md:55` match the page
  and the audit; neither repeats the wrong audit-item labels. The `chats` wire entry at
  `docs/agent/team/wire/chats.md:291-296` matches the chat id, commit `58d7053e2`, fix summary,
  focused counts, basis `2754c082f` and open Windows run/`bridge_storage_op`/unrun Rust items.
- **Read-only scope.** No target page, workflow, code, plan or old README row was changed; this
  job adds only this findings page, its two README rows and one `chats` wire entry.

### What could not be checked from the tree

- The red-first run before the fixes (8 failed, 38 passed) was not re-executed; the test-file
  changes and counts support the figures. At the fresh tip `d3d11bf7f`, the seven focused files
  hold 77 tests, not 73, because later commit `f72148ab2` added 4 tests to
  `windowsShellPhase1.test.ts`; the page's 73 matches its fix commit `58d7053e2` and page commit
  `d969e9706`, so this is not counted as a break. A fresh focused run of those 7 files passed
  77 tests, and `builtServiceWorker.test.ts` passed 4/4.
- `tsc --noEmit`, `npm run build -- --base=/` and the Rust tests were not re-run here; `rustc` is
  not installed in this workspace, matching the page. `dist/index.html` and `dist/sw.js` were
  checked in the existing build output.
- No Windows machine or Windows workflow run was used; the single-instance restart, print-close
  fallback, backup self-zip skip and chooser inline rename still need the Phase 1 Windows run.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `d3d11bf7f226560f59f46481940a00514f21c93a`, fetched 2026-12-18.
Target page is 99 lines (85 non-blank, 6,831 bytes), added in
`d969e9706f65cdc0df2c5f7138e447deb11e5e93` and merged by
`ac092106f`; its only file history entry is `d969e9706`. The page's code commit is
`58d7053e2dc6a18b1a22aeae071473b0aae5e1ce`, whose sole parent is
`2754c082f98d9d7d2d5c2c5b7100421d6c57eec0`.

**Method.** Read all 99 lines. Checked pages, paths, test names, quotes and line anchors with
`nl -ba`, `rg`, `git show 2754c082f:...`, and `git merge-base --is-ancestor`. Checked page and
code commit file lists with `git show --stat`/`--name-only`. Checked README rows and the wire
entry against the page. Counted tests at `58d7053e2` and the tip with `git show ... | rg -c`.
Ran the seven focused files (77 tests pass at the tip) and `builtServiceWorker.test.ts` (4 pass).
Did not edit the target page, workflows, code, plans or old README rows.

**Counts.** 2 breaks. Audit findings 5–9 are at `AskKim/buffy` `audits/windows-installer-build-2026-12-18.md`
lines 135, 145, 154, 163 and 172; audit items 6 and 7 are the print-close and backup self-zip
defects. Workorder row 13 (`docs/plans/workorder-windows-installer.yaml:13`) is the source of the
two shell checks; the audit page has no shell-check items.

**Suggested corrections (not applied here).** On line 62 replace `(audit item 6, check)` with a
workorder row 13 reference or `(shell check)`; on line 69 replace `(audit item 7, check and fix)`
with a workorder row 13 reference or `(shell check and fix)`.

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.
