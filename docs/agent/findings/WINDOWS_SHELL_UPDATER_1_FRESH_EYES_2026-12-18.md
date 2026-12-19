SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WINDOWS-SHELL-UPDATER-1 — Windows shell updater state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/windows-shell-updater-1-2026-12-18.md`](../state/windows-shell-updater-1-2026-12-18.md)
on fresh `origin/main` `165096d1e`, fetched 2026-12-19. The tip moved to `bc3c4c787` before landing;
the target page, its code and tests are unchanged between the two tips (the moved commits are other
chats' files and a Windows installer workflow fix). All 111 lines (95 non-blank, 7,682 bytes) were
read. The page was added in `89e3574d2` (parent `df9088489`, 2026-12-18T21:20:28Z). The page, code,
tests, workflows and old README rows were not edited; only this findings page, one row in each
README and one wire entry are added.

**Fix status (2026-12-19, fix round on fresh `origin/main` `67ad3392e`, commit `9f3ec2073`).** All 3 breaks are fixed. Break 1: [`docs/agent/README.md`](../README.md) now has a state row for [`windows-shell-updater-1-2026-12-18.md`](../state/windows-shell-updater-1-2026-12-18.md) beside the sibling Windows state rows, and the state page Docs bullet names both README rows. Break 2: the state page no longer calls the fallback text honest or quotes "new installer"; Part 1 and the Visible line now give the checked-on-launch sentence `Windows app updates are checked on launch. A signed update shows an update line in the app.` set in `b160b10e8` and note that the earlier `In-app update is not available yet.` sentence was replaced. Break 3: the Chat and Basis lines now give the chat label `cc63608` without `--mine`, say no plan claim was made (no `claimed_by`, no claim file), and note that the earlier claim `c01fb0a` was released in `c21934578` on 2026-12-18 before this basis. The `docs/README.md` state row did not repeat any of the wrong claims and is unchanged. A new `chats` wire entry records the fix. The read below is kept as written and the break count stays 3.

**Result: 3 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 66–68 (Docs) / both README rows | The Docs bullet lists the landed documents and README rows are not named; the work landed without a state row in `docs/agent/README.md`. | Only `docs/README.md:196` has a state row for this page. `docs/agent/README.md` has none, though its state table lists sibling pages such as `windows-installer-rebuild-2026-12-18.md` at line 63. `89e3574d2` changed `docs/README.md` only, not `docs/agent/README.md`. | `git show --stat 89e3574d2`; `git show 89e3574d2 -- docs/README.md` (one row); `grep -n -i updater docs/agent/README.md` (only the `windows-installer-code-defects` row, line 60). |
| 2 | 15–17, 64–65 | The app keeps "the existing honest build text" and `AdminBuildStamp` keeps "the existing honest \"new installer\" text otherwise". | At `89e3574d2` the fallback shell text in `AdminBuildStamp` was `Windows app updates arrive with a new installer. In-app update is not available yet.` That is not honest once the updater installs updates in the app. Commit `b160b10e8` (2026-12-19T03:26:09Z, LOW shell checks recheck) changed it to `Windows app updates are checked on launch. A signed update shows an update line in the app.` At the tip the quoted "new installer" text no longer exists in the shell branch. | `git show 89e3574d2 -- src/components/AdminBuildStamp.tsx`; `git show b160b10e8 -- src/components/AdminBuildStamp.tsx`; `src/components/AdminBuildStamp.tsx:432-436`; `desktop-wrapper/UPDATER_RELEASE.md:102` quotes the new sentence. |
| 3 | 27–28 | Chat: `freebuff/c63608c381c7956dc5be9118` (`--mine cc63608`); Basis: fresh `origin/main` `df9088489`, "merged into the chat branch before claim". | No claim exists for this chat. `docs/plans/workorder-windows-installer.yaml` has no `claimed_by`, and `docs/plans/claims/` holds only `workorder-android-sign-in-return.json` at `89e3574d2` and at the tip. The only claim ever recorded for this plan (`c01fb0a`) was released in `c21934578` (2026-12-18T06:41:26Z), before the stated basis `df9088489` (2026-12-18T20:38:55Z). | `git show c21934578`; `git ls-tree -r --name-only 89e3574d2 docs/plans/claims`; `grep -n claimed_by docs/plans/workorder-windows-installer.yaml` (no match); `git log --all -- docs/plans/claims/workorder-windows-installer.json`. |

### What matched

- **Commit, branch and plan.** `89e3574d2` is one commit whose parent is `df9088489`, matching the
  basis. `93cc3d49a` and `0e4c9152e` merge `origin/main` into the chat branch
  `freebuff/c63608c381c7956dc5be9118`, and `89e3574d2` is an ancestor of `origin/main`. The plan row
  `PHASE 3 — the shell's own updater (WIN-SHELL-UPDATER-1)` at
  `docs/plans/workorder-windows-installer.yaml:20` was updated by `89e3574d2` and is `[TODO]`; the
  `PHASE 1 — prove the shell on a real Windows run` row is also `[TODO]`, as the page says.
- **Scope kept.** `89e3574d2` changed 18 files. No `release.yml`, deploy file, `scripts/gates.json`,
  `scripts/chunk-budget.json`, prompt or boot lock file changed, and `src/App.tsx`, `index.html` and
  `src/main.tsx` are unchanged from `df9088489`.
- **Signed metadata.** `desktop-wrapper/src-tauri/Cargo.toml` adds `tauri-plugin-updater = "2"`.
  `tauri.conf.json` sets `plugins.updater.pubkey` (the base64 text decodes to a minisign public key
  header), the HTTPS endpoint
  `https://github.com/AskKim/A3-5/releases/latest/download/latest.json`, and
  `requireSignedVersion: true`. `.gitignore:57` ignores `/desktop-wrapper/updater-signing.key`, and
  no key file is tracked.
- **Shell commands and guards.** `desktop-wrapper/src-tauri/src/lib.rs` registers
  `tauri_plugin_updater::Builder::new().build()`, adds `bridge_update_check` (line 464),
  `bridge_update_busy` (line 503) and `bridge_update_apply` (line 512), and lists all three in
  `generate_handler!` (lines 1186–1188). `update_gate.rs` (77 lines, `std`-only) holds 4 tests:
  `is_trusted_update_metadata` trims the signature, refuses blank, short (under 16) or
  whitespace-bearing signatures and non-HTTPS URLs; `is_shell_busy_reason` orders `applying` >
  `print` > `dialog`. `NativeDialogGuard` (lines 54–67) counts native Save dialogs at the export
  and sandbox-backup dialogs (lines 258 and 980). `bridge_update_apply` re-checks print windows and
  native dialogs with `shell_interrupt_reason` after the download and before `update.install`.
  Both update commands return `portable` on a portable copy.
- **App-side script.** `include_str!("desktop_update.js")` is at `lib.rs:1098` inside the main
  window's initialization script, which only `open_main_window` sets (line 767); the chooser window
  (line 773) sets no initialization script, and the print window loads `desktop-print.html` with no
  initialization script. `__pedigreeDesktopUpdateAutoStart = true` is set beside the include. In
  `desktop_update.js` (525 lines): `POLL_MS = 1000`; `checkOnLaunch` runs once; `parseCheck` refuses
  any `available` answer without `ok: true`, a non-blank version and `signed: true`; the script is
  quiet on `none`, `portable`, `offline` and failed checks; `readWriteLockBusy` treats a held or
  pending lock whose name ends in `pedigree_db_write_v1` as busy and returns busy when
  `navigator.locks.query` is absent; `computeBusyReason` also checks `[role="dialog"]` and
  `dataset.pedigreeImporting === '1'` (set and cleared in
  `src/components/external-importer/useExternalImporterBindings.tsx:772,829`) and the shell busy
  answers `print`, `dialog`, `applying`. The line is `#pedigree-desktop-update-line` with
  `role="status"` and `aria-label` `Windows app update`; the title is `Update <version> is ready`;
  the waiting button text is `Install when idle` and the idle button text is
  `Install Update & Restart`; `dataset.desktopUpdateVersion` and the
  `pedigree:desktop-update-state` event are published. `AdminBuildStamp` reads the dataset on mount
  and listens for the event (`src/components/AdminBuildStamp.tsx:248-261`).
- **Docs.** `desktop-wrapper/UPDATER_RELEASE.md` (120 lines) covers key handling, the
  `signer sign --app-version` command, the `latest.json` shape and a numbered nine-step checklist.
  `desktop-wrapper/BRIDGE_CONTRACT.md` names the `bridge_update_check`, `bridge_update_busy` and
  `bridge_update_apply` result shapes. `desktop-wrapper/README.md` section 4 links
  `UPDATER_RELEASE.md`. Both page links to `UPDATER_RELEASE.md` resolve from `docs/agent/state/`.
- **Tests.** `src/domain/__tests__/windowsShellUpdater.test.ts` has 20 tests at the tip and drives
  the real `desktop_update.js` in jsdom plus shell-file and signing-doc guards;
  `src/components/__tests__/adminBuildStamp.render.test.tsx` has 16 tests at `89e3574d2` (17 at the
  tip after `b160b10e8`). The page's "20 + 16 = 36 passed" matches the landing tree; the two files
  ran here at the tip: 20 + 17 = 37 pass.
- **README row and wire entry.** `docs/README.md:196` matches the page. The `chats` wire entry at
  `docs/agent/team/wire/chats.md:413-418` (2026-12-18 15:16 CST, chat
  `freebuff/c63608c381c7956dc5be9118`) matches the page and the `89e3574d2` change.

### What was not re-run

- The red-first run before the TypeScript modules existed (`src/engine/bridge/desktopUpdater`,
  `src/components/DesktopUpdateBanner`) is not recorded in git and cannot be replayed from the tree.
- The historical checks listed in Verification (`tsc`, `verify:versions`, `verify:windows-installer`,
  `verify:layers`, `verify:plans`, `verify:plan-freshness`, `verify:structure`, `verify:readmes`,
  `verify:extraction`, `verify:inventory`, `verify:wire`, `verify:wire-index`,
  `verify:agent-doc-links`, `relock:boot`, `build --base=/`, `verify:chunks`,
  `verify:bundle-budget`) were not replayed on the `89e3574d2` tree. From that tree, the budget
  ceilings were checked: keeper 112 chunks, 641 static edges, 133 precache entries, 4,639 KiB
  precache and 372 KiB largest chunk; boot cap 29 chunks and 1,213 KiB; dev preview 115 chunks,
  674 edges, 136 entries and 4,955 KiB. The measured keeper and dev-preview figures the page quotes
  sit at or below those ceilings.
- `rustc --edition 2021 --test update_gate.rs` was not run here: no `rustc` is installed in this
  workspace.
- `shell-rust-build` and `windows-runtime` remain unrun, as the page says: no Tauri crate build and
  no real Windows run.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on fresh `origin/main` `165096d1e` (2026-12-19), fetched and `--ff-only` merged;
the tip moved to `bc3c4c787` before landing and the moved commits touch other chats' files and a
Windows installer workflow, not the target page or its code. Target page is 111 lines (95
non-blank, 7,682 bytes), added in `89e3574d2`
(`feat(windows): add signed in-app update path for the shell (WIN-SHELL-UPDATER-1)`,
2026-12-18T21:20:28Z, parent `df9088489`), unchanged since. Method: `git show`, `--stat`,
`--name-only`, `git diff`, `git log`, `git merge-base --is-ancestor`, `git ls-tree`, `nl -ba`, grep,
`git show <rev>:scripts/chunk-budget.json`, and a two-file Vitest run. The page has no line-number
refs.

**Counts.** 3 breaks.

**Break 1 — no state row in `docs/agent/README.md` (page lines 66–68 Docs; README index).**
`89e3574d2` changed `docs/README.md` and added the state row now at `docs/README.md:196`, but did
not change `docs/agent/README.md`. That file's state table lists sibling state pages (for example
`windows-installer-rebuild-2026-12-18.md` at line 63) and has no row for `windows-shell-updater-1`.
A cold reader looking up the page in the agent README state table finds only the `updater` mentions
in the `windows-installer-code-defects-2026-12-18.md` row at line 60.

**Break 2 — the fallback build stamp text is called honest and quoted as "new installer" (page
lines 15–17 and 64–65).** The page says the app stays quiet and keeps "the existing honest build
text" and that `AdminBuildStamp` keeps "the existing honest \"new installer\" text otherwise". At
`89e3574d2` that fallback text was `Windows app updates arrive with a new installer. In-app update
is not available yet.` (`git show 89e3574d2 -- src/components/AdminBuildStamp.tsx`). That sentence
became false with the same commit, because `desktop_update.js` is embedded in the shell init
script and installs signed updates from the update line. Commit `b160b10e8` (LOW shell checks
recheck, 2026-12-19T03:26:09Z) changed it to `Windows app updates are checked on launch. A signed
update shows an update line in the app.` (`AdminBuildStamp.tsx:435`), and the same commit updated
`desktop-wrapper/UPDATER_RELEASE.md:102` to quote that sentence. At the tip no "new installer" text
exists in the shell branch.

**Break 3 — "before claim" and `--mine cc63608` name a claim that never existed (page lines
27–28).** The chat line gives `--mine cc63608` and the basis line says the fresh `origin/main` was
"merged into the chat branch before claim". No claim exists for this chat or this plan:
`docs/plans/workorder-windows-installer.yaml` has no `claimed_by` at `89e3574d2` or the tip, and
`docs/plans/claims/` contains only `README.md` and `workorder-android-sign-in-return.json` at both
trees. `git log --all -- docs/plans/claims/workorder-windows-installer.json` shows one earlier
claim deleted by `c21934578` (`chore(plans): release workorder-windows-installer claim c01fb0a`,
2026-12-18T06:41:26Z), which is before the page's basis commit `df9088489` (20:38:55Z). A cold
reader who looks for the claim file finds none.
