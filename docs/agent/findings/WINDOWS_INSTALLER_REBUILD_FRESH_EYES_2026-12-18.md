SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WINDOWS-INSTALLER-REBUILD — Windows installer rebuild state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/windows-installer-rebuild-2026-12-18.md`](../state/windows-installer-rebuild-2026-12-18.md)
on fresh `origin/main` `01cc1dfb0`, fetched 2026-12-19. The read started on tip `67761e6f6`; the
tip moved to `01cc1dfb0` before landing, and the target page, workflows, verify script, gates file
and tests are unchanged between the two tips (only the two README files gained a row each). All 75
lines were read. The page was added in `b51016212` (parent `688608035`) and its landing note added
in `4f74a9020`. The page, workflows, code and old README rows were not edited; only this findings
page, one row in each README and one wire entry are added.

**Fix status (2026-12-19, fix round on fresh `origin/main` `872e8bf2a`, commit `e61735dd7`).** The 1 break is fixed in [`docs/agent/state/windows-installer-rebuild-2026-12-18.md`](../state/windows-installer-rebuild-2026-12-18.md): the **Files touched** list now names all 30 files changed by `b51016212`, including `.github/WORKFLOWS_GUIDE.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` and `docs/agent/team/wire/INDEX.md`. The two state README rows did not repeat the count, so they are unchanged. A new `chats` wire entry records the fix. The read below is kept as written and the break count stays 1.

**Result: 1 break.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 48–61 | The "Files touched" list names the files this work touched (26 files listed). | `b51016212` changed 30 files. The list omits four: `.github/WORKFLOWS_GUIDE.md` (the Build Android APK row rewritten for the shared setup), `KNOWLEDGE_BASE.md` and `docs/agent/rules/AGENT_READING_MAP.md` (regenerated), and `docs/agent/team/wire/INDEX.md` (regenerated). | `git show --name-only --format='' b51016212` lists 30 files; `git show --stat b51016212` shows the four omitted paths; the page's lines 48–61 account for 26 files. |

### What matched

- **Paths and cited names.** The page cites no line-number refs. Every workflow, script, test,
  plan, doc and README path it names exists at the tip. The header of
  `.github/workflows/build-windows-admin-test.yml` names all three targets (NSIS `.exe`, `.msi`,
  portable) and the real differences.
- **Shared Windows workflow.** `.github/workflows/reusable-windows-installer.yml` (165 lines) is
  the one Windows source: a `setup` job that calls `reusable-platform-setup.yml`, one WebView2
  `159.0.4402.55` pin block (`WEBVIEW2_RUNTIME_URL`, SHA-256, version at lines 88–90), the SHA-256
  check before `expand.exe`, the `ProductVersion` check and `Get-AuthenticodeSignature` Microsoft
  check, one `portable.marker` write, one Tauri build step (`cargo tauri build --bundles nsis,msi`)
  and three `upload-artifact` uploads. No other Windows workflow carries a `WEBVIEW2_RUNTIME_URL`.
  `build-windows-installer.yml` and `build-windows-admin-test.yml` are thin `workflow_dispatch`
  callers; the admin-test caller differs only by `dev-pages-repo: AskKim/A3-5`,
  `tauri-config: src-tauri/tauri.admin-test.conf.json`, `portable-dir`, its three artifact names
  and its label.
- **Shared platform setup.** `.github/workflows/reusable-platform-setup.yml` is called by
  Android (`build-android-apk.yml`) and by the Windows reusable workflow. Its steps are checkout,
  Node setup, npm cache, install command, optional `npm test` (`run-tests`), `npm run verify:gates`,
  root PWA build with `DEV_PAGES_REPO` and `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` inputs, and the
  `dist/` upload. `build-android-apk.yml` keeps its Android packaging steps and artifact names.
- **Pins and gate.** Every `uses:` in the six touched build workflows is a 40-character commit SHA
  (plus two local `./` workflow calls). The Tauri CLI pin is exactly
  `cargo install tauri-cli --version "=2.13.1" --locked` at
  `.github/workflows/reusable-windows-installer.yml:81`. `verify:windows-installer` is at
  `scripts/gates.json:20` and `npm run verify:windows-installer` is at
  `.github/workflows/ci.yml:280`. `npm run verify:windows-installer` passes at the tip. The check
  in `scripts/verify-windows-installer.ts` guards the pin, hash-before-extract order, runtime
  version and Microsoft signature checks, and the one-source rule, as the page says.
- **Tests.** `src/domain/__tests__/windowsInstallerWorkflows.test.ts` exists with 9 tests at
  `b51016212` and 11 at the tip; `src/domain/__tests__/windowsShellPhase1.test.ts` was changed for
  the shared workflow (18 tests at `b51016212`, 26 at the tip). The two suites ran here at the
  tip: 37/37 pass. The page's "focused Vitest suites (27 tests)" matches 9 + 18 in the
  `b51016212` tree.
- **Plan and history.** `AskKim/buffy` `plans/windows-installer-rebuild-2026-12-18.md` exists and its steps
  2 and 3 are `DONE`; it is a Markdown plan and `scripts/plan-claim.ts` accepts only `.yaml` plan
  files, and no Windows claim file exists in `docs/plans/claims/`. `b51016212` is one commit whose
  parent is `688608035`; it is an ancestor of `b77a8f118`, which is an ancestor of the merge
  `e16e93333` (parents `2fb744f45` + `b77a8f118`); `93a687a73` is the child of `e16e93333` and
  `4f74a9020` (parent `93a687a73`) is the state-page note. All are ancestors of `origin/main`.
- **README rows and wire entry.** The two state rows at `docs/README.md:67` and
  `docs/agent/README.md:61` match the page. The `chats` wire entry at
  `docs/agent/team/wire/chats.md:477-482` (2026-12-18 12:56 CST, chat `freebuff/388b6a1ccda4000316e8f649`)
  matches the page, and its "no live repo, `release.yml`, deploy, prompt, budget or ceiling
  changed" claim matches the `b51016212` stat.
- **Housekeeping names.** `gen-preflight` is the script label this repo uses for
  `node prompts/preflight/uni/scripts/gen-preflight.mjs` (the npm script is `preflight:gen`);
  every other listed command name exists in `package.json`. The actionlint default version
  `1.7.12` matches `.github/workflows/reusable-actionlint.yml:16`.

### What was not re-run

- Nothing on Windows: the page itself says the real installer build and launch are still for a
  Windows machine.
- The historical checks recorded in Housekeeping (the 27-test focused run, `verify:gates` PASS on
  the merged tree, the other `verify:*` gates, the generators, and actionlint 1.7.12) were not
  replayed on the `b51016212` tree. At the tip `verify:windows-installer` passes and the two
  focused suites pass 37/37.
- The housekeeping claim that no temporary files or worktrees were created is not provable from
  the tree.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read tips `67761e6f6`, then `01cc1dfb0` after `git merge --ff-only`; the moved commits
between them changed only `docs/README.md`, `docs/agent/README.md` and other chats' files. Target
page is 75 lines (67 non-blank, 4,975 bytes), added in `b51016212`
(`ci(workflows): unify Windows installer build and share platform setup`, 2026-12-18T19:01:36Z),
with the landing note added in `4f74a9020` (2026-12-18T19:23:55Z). Method: `git show`,
`--name-only`, `--stat`, `git diff`, `git log`, `git merge-base --is-ancestor`, `nl -ba`, grep,
`npm run verify:windows-installer`, and a two-file Vitest run. The page has no line-number refs.

**Counts.** 1 break.

**Break 1 — incomplete "Files touched" list (target lines 48–61).** `git show --name-only
--format='' b51016212` lists 30 files. The page's list accounts for 26. Omitted: `.github/WORKFLOWS_GUIDE.md`
(the `build-android-apk.yml` row now describes the shared platform setup), `KNOWLEDGE_BASE.md`,
`docs/agent/rules/AGENT_READING_MAP.md`, and `docs/agent/team/wire/INDEX.md`. The first is a
hand-written workflow guide change; the other three are generated by the `knowledge:write`,
`regen:agent-config` and wire index steps the page itself records running. No other claim in the
page is wrong.
