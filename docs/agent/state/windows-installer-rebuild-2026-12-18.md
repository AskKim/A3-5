SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Windows installer rebuild steps 2 and 3, and shared platform setup

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The two Windows build workflows now come from one shared workflow, so the WebView2 pin and the
build steps cannot drift apart again. Android and Windows also share one setup workflow for Node,
npm install, the repository checks and the root PWA build. Actions and the Tauri CLI are pinned to
fixed versions. A new check, `verify:windows-installer`, guards the WebView2 pin, the hash check
before extraction, the runtime version and Microsoft signature checks, and the one-source rule.
Nothing was run on Windows: the real installer build and launch are still for a Windows machine.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `388b6a1ccda4000316e8f649` (claim label `c388b6a`), branch
  `freebuff/388b6a1ccda4000316e8f649`, plan `AskKim/buffy` `plans/windows-installer-rebuild-2026-12-18.md`
  steps 2 and 3 plus the cross-platform setup wrap. The plan is a Markdown file, so
  `npm run plans:claim` has no `.yaml` row to claim; no claim file was created.
- **What is done:**
  - `.github/workflows/reusable-windows-installer.yml` is the one Windows source: shared setup job,
    one WebView2 `159.0.4402.55` pin block with SHA-256 before `expand.exe`, runtime `ProductVersion`
    and Microsoft Authenticode checks, one `portable.marker`, one Tauri build step and the three
    artifact uploads.
  - `.github/workflows/build-windows-installer.yml` and `build-windows-admin-test.yml` are thin
    `workflow_dispatch` callers. The admin-test caller differs only by
    `dev-pages-repo: AskKim/A3-5`, `tauri-config: src-tauri/tauri.admin-test.conf.json`, portable
    folder/zip names, artifact names and its label; its header now names all three targets and the
    real differences.
  - `.github/workflows/reusable-platform-setup.yml` is the shared setup called by Android and
    Windows: checkout, Node setup, npm cache, install command, optional `npm test`, `verify:gates`,
    root PWA build with `DEV_PAGES_REPO` and OAuth client ID inputs, and `dist/` upload.
    `build-android-apk.yml` keeps its Android packaging steps and artifact names.
  - Actions are pinned to 40-character commit SHAs in the touched build workflows, and the Tauri
    CLI is pinned to `cargo install tauri-cli --version "=2.13.1" --locked`.
  - `scripts/verify-windows-installer.ts` (`npm run verify:windows-installer`) is in
    `scripts/gates.json` and `ci.yml`; focused tests are in
    `src/domain/__tests__/windowsInstallerWorkflows.test.ts`; existing Windows shell tests were
    updated for the shared workflow.
- **What is in flight:** nothing. The first landing (queue branch `queue-1797621155825-b77a8f118`,
  commit `b51016212` plus merges) landed on `main` as merge `e16e93333` on tip `93a687a73`; this
  follow-up state-page note records that landing.
- **What waits on whom:** a real Windows 11 run still has to dispatch both workflows and confirm the
  WebView2 download, NSIS/MSI bundling, portable zip launch, sandbox folders, printing and sign-in.
- **Files touched:** 30 files in `b51016212`:
  `.github/workflows/reusable-platform-setup.yml`,
  `.github/workflows/reusable-windows-installer.yml`,
  `.github/workflows/build-windows-installer.yml`,
  `.github/workflows/build-windows-admin-test.yml`,
  `.github/workflows/build-android-apk.yml`,
  `.github/workflows/reusable-android-apk.yml`, `.github/workflows/ci.yml`,
  `.github/structure.txt`, `.github/README.md`, `.github/WORKFLOWS_GUIDE.md`, `package.json`,
  `scripts/gates.json`, `scripts/verify-windows-installer.ts`, `scripts/verify-android.ts`,
  `scripts/verify-dev-preview-admin.ts`, `scripts/verify-sweep-parity.ts`, `scripts/README.md`,
  `src/domain/__tests__/windowsShellPhase1.test.ts`,
  `src/domain/__tests__/windowsInstallerWorkflows.test.ts`, `src/app/adminWorkflows.ts`,
  `desktop-wrapper/README.md`, `desktop-wrapper/INSTALLER_TARGETS.md`,
  `AskKim/buffy` `plans/windows-installer-rebuild-2026-12-18.md`, this page, the two README state rows,
  the wire entry and `docs/agent/team/wire/INDEX.md`; the regenerated `KNOWLEDGE_BASE.md` and
  `docs/agent/rules/AGENT_READING_MAP.md`.
- **Next exact step:** none for this chat; Kim dispatches the Windows workflows on a real Windows
  machine for step 4.

## Housekeeping

- Removed: no temporary files or worktrees were created; no dev server was started.
- Kept: the chat branch until the landing is proved by ancestry; other chats' branches and plans
  untouched.
- Checked: `npm run verify:gates` (PASS on the merged tree), `verify:windows-installer`,
  `verify:dev-preview-admin`, `verify:android`, `verify:structure`, `verify:sweep-parity`,
  focused Vitest suites (27 tests), `workflows:write`, `knowledge:write`, `regen:agent-config`,
  `gen-preflight`, `preflight:lint`, `audit:docs -- --check`, `verify:agent-doc-links`,
  `verify:landing-tree`, `verify:agent-config`, `verify:wire`, `verify:wire-index`,
  `git diff --check`, and actionlint 1.7.12 on every touched workflow (all PASS).
