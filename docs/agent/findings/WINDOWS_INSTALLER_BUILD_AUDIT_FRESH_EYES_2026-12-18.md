SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows installer build audit fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`AskKim/buffy` `audits/windows-installer-build-2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/audits/windows-installer-build-2026-12-18.md)
on fresh `origin/main` `a65e86f77` (`a65e86f77fd15e9ed6362225560303c7f4544ac4`), fetched on
2026-12-18. All 229 lines (202 non-blank, 16,821 bytes) were read in one pass. The audit was made
against `f250d58f8`; every cited source, workflow, plan and test file is unchanged between
`f250d58f8` and this HEAD. The audit page and all code, workflows and plans were left untouched.

**Result: 4 breaks.**

**Fix status (2026-12-18, commit `71e759159`).** All 4 breaks are fixed on
[`windows-installer-build-2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/audits/windows-installer-build-2026-12-18.md) in
`71e759159`: lines 27-30 now record the two Windows builds (`49501968556` and `49990832125`) with no
runtime launch recorded; line 81 cites `shell_naming.rs:23`; lines 169-170 state that no unreachable
code follows `app.restart()` and lines 704 and 725 after the `if` are reachable when the condition
is false; and lines 174-176 say line 342 of the 344-line test file only checks that the chooser
HTML contains the script name. The audit's verdicts and other items are unchanged, and the read
below is kept as written.

| # | Audit lines | What the audit says | What is true | Proof |
| --- | --- | --- | --- | --- |
| 1 | 27 | "nothing has been run on Windows." | The tree records successful Windows-runner builds before the 2026-12-18 pin commits. Run `49501968556` on `main` `4ded958a8` uploaded all three artifacts (2026-12-15); Windows run `49990832125` from `2fb472a` had all three Windows artifacts available on 2026-12-17. No runtime launch of the shell is recorded, so the current pinned rebuild and the Windows 11 walk remain unproven, but "nothing" is false. Line 209's "neither workflow was dispatched" is true only for this audit session. | `docs/agent/state/windows-installer-build-2026-12-15.md:19,48-51`; `docs/agent/state/admin-installer-builds-2026-12-17.md:24-27`; `docs/plans/workorder-windows-installer.yaml:4`; both state pages exist at `f250d58f8` (`git show f250d58f8:docs/agent/state/...`). |
| 2 | 80 | "labels are `print-<millis>-<sequence>` (`shell_naming.rs:24-27`)." | The format is line 23: `format!("print-{now_millis}-{sequence}")`. Lines 24-27 are the closing brace, a blank line, the doc comment and the signature of `is_print_window_label`; its `starts_with("print-")` is line 28. The cited range does not contain the label format. | `desktop-wrapper/src-tauri/src/shell_naming.rs:17-28`. |
| 3 | 168-169 | "The unreachable code after `restart()` also produces an `unreachable_code` warning when compiled." | In both blocks `app.restart()` is the last statement inside the `if`; the lines after the `if` (`lib.rs:704` and `725`) are reachable when the condition is false. No statement follows `restart()` inside either branch, so the tree has no unreachable code there; the audit did not compile Tauri (line 212). | `desktop-wrapper/src-tauri/src/lib.rs:699-704` and `720-725`; `rg -n 'app\.restart\(\)' desktop-wrapper/src-tauri/src` returns only lines 702 and 723. |
| 4 | 173-174 | "The static tests only check that the chooser page and script are shipped (`windowsShellPhase1.test.ts:320-350`)." | The test file has 344 lines; the `WIN-SANDBOXES-1` test is lines 320-343. Its only chooser assertion (line 342) reads `public/desktop-sandbox-chooser.html` and checks that it contains the string `desktop-sandbox-chooser.js`. No test reads `public/desktop-sandbox-chooser.js` or asserts the script file exists. | `wc -l src/domain/__tests__/windowsShellPhase1.test.ts` -> 344; `src/domain/__tests__/windowsShellPhase1.test.ts:320-344`, assertion at 342; `rg -n 'desktop-sandbox-chooser' src scripts --glob '*.test.*'` returns only line 342. |

### What matched

- **Page shape and history:** SPDX header, title, `Last-Edited Timestamp: 2026-12-18`, both PART
  headings, 229 lines; commit `742d48992` adds the audit page and one `docs/README.md` row only;
  the audit names no chat id.
- **Workflows and pins:** both workflow line counts (144 and 151), the diff's only intended
  differences, step names, action tags (`actions/checkout@v7`, `actions/setup-node@v7`,
  `actions/cache@v6`, `dtolnay/rust-toolchain@stable`, `Swatinem/rust-cache@v2`,
  `actions/upload-artifact@v4`), and Tauri CLI `--version "^2" --locked` match at the cited lines.
  Both workflows carry the same WebView2 URL, SHA-256
  `959cd7b6a485455e48c4434c8a91d41d35d2f46412ab4c9a75def82320be3fe4`, version `159.0.4402.55`;
  hash check before `expand.exe`, `ProductVersion` check and Microsoft Authenticode check are
  present, with no `/releases/latest/` or `http://`; artifact names, `workflow_dispatch` only,
  `permissions: contents: read`, separate concurrency, `if-no-files-found: error`, and no release,
  tag or push step all match.
- **Plan and guard:** the real plan is `AskKim/buffy` `plans/windows-installer-rebuild-2026-12-18.md`, its
  only commit is `b179702c5`, step 1 is DONE (`38092ef66`, `c71eb2497`) and steps 2-5 are open;
  step 2's shared-workflow and step 3's verify check are not done; `scripts/gates.json` has no
  WebView2, Windows, vitest or admin-test guard. The admin-test header finding (line 4, lines
  13-16, 115-117, 126-130, 132-144) and all its line refs match.
- **Commits, counts and code claims:** every named commit exists in history (`f250d58f8`,
  `5a5a22c2f`, `b179702c5`, `38092ef66`, `c71eb2497`, `e53ad62f5`, `325bbc2e8`, `0921dff43`,
  `3a6e9a189`); the plan's `bea chat 554f7e9e` is plan-only. The Rust test counts are 3 + 13 + 9 =
  25 (`rg -c '#\[test\]'`). The raw `sandboxesRoot` path, print-close, zip self-inclusion,
  restart/single-instance, sandbox matcher, print page, OAuth loopback and admin-test isolation
  anchors match except for the warning claim above.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `a65e86f77fd15e9ed6362225560303c7f4544ac4` (`a65e86f77`), fetched on
2026-12-18. The audit's basis is `f250d58f80294e62aeb8d9872b63de0cfe68df17` (`f250d58f8`); the
audit page blob is `7c28abeb801c833341a999b6430c0fbdbb01bdc9`. `git diff --stat f250d58f8..HEAD`
over the cited workflows, `desktop-wrapper/`, `public/`, the cited app files, `vite.config.ts`,
`scripts/siteIdentity.ts`, `scripts/gates.json`, `scripts/run-gates.ts` and the plan is empty; the
audit page itself was added at `742d48992`. Changed files for this job: this findings page, one row
in each of `docs/README.md` and `docs/agent/README.md`, and one wire entry. No audit page, source,
workflow, plan, claim or gate was edited.

**Evidence read.** `AskKim/buffy` `audits/windows-installer-build-2026-12-18.md`;
`AskKim/buffy` `plans/windows-installer-rebuild-2026-12-18.md`; `docs/plans/workorder-windows-installer.yaml`;
`.github/workflows/build-windows-installer.yml`; `.github/workflows/build-windows-admin-test.yml`;
`scripts/gates.json`; `scripts/verify-dev-preview-admin.ts`;
`src/domain/__tests__/windowsShellPhase1.test.ts`; `desktop-wrapper/src-tauri/src/lib.rs`,
`sandboxes.rs`, `shell_naming.rs`, `oauth_loopback.rs`; `desktop-wrapper/BRIDGE_CONTRACT.md`;
`public/desktop-print.js`; `public/desktop-sandbox-chooser.js`; `src/components/settings-sync/DesktopSandboxSection.tsx`;
`scripts/siteIdentity.ts`; `vite.config.ts`; `src/utils/googleCalendarClient.ts`;
`src/storage/cloudAppFolderSync.ts`; `docs/agent/state/windows-installer-build-2026-12-15.md`;
`docs/agent/state/admin-installer-builds-2026-12-17.md`.

**Commands and probes.** `git fetch origin main` -> `a65e86f77fd15e9ed6362225560303c7f4544ac4`;
`git merge-base --is-ancestor` checks for the named commits; `git log --oneline -- AskKim/buffy plans/windows-installer-rebuild-2026-12-18.md`
-> only `b179702c5`; `git log` for both workflows includes `e53ad62f5`, `325bbc2e8`, `0921dff43`,
`3a6e9a189`; `diff -u` on the workflows; `rg` for WebView2 URL/SHA/version, action tags, Tauri CLI,
`/releases/latest/`, `http://`, `app.restart()`, `desktop-sandbox-chooser`, and Rust `#[test]`;
`wc -l` on `windowsShellPhase1.test.ts` and the audit; `git show f250d58f8:docs/agent/state/...` for
the earlier Windows builds. `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates` and `git diff --check` pass for this page.

**What could not be checked here.** `rustc` is not installed in this workspace, so the three
std-only module test runs could not be repeated; only the counts and std-only imports were checked.
No Windows runner or real Windows 11 launch was used; the earlier build facts come from the state
pages and workorder, not a new GitHub API query. The audit's external statements about Tauri's
restart documentation and upstream single-instance reports were not checked against the web.

**Notes (not counted as breaks).** Historical audit claims about `rustc 1.100.1` passing 25 tests
and `verify:gates` not being run on Windows are consistent with the tree and dated records; they
were not re-executed here. Line refs at audit lines 85-87 are approximate in places (the allowlist
body is `oauth_loopback.rs:28-34` and the final Google state check is
`googleCalendarClient.ts:628`), but the named files contain the stated checks, so no claim is
contradicted.
