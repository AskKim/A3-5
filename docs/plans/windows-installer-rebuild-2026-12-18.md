# PLAN — Windows installer rebuild as one project

From Kim, 2026-12-18 00:53 CST, passed on by Casey. Updated by Bea 01:04 CST.

## Goal

Pick up the whole Windows installer effort and rebuild it as one project, aligned with the code as it is now. Bea finishes her part first. Then anyone with tokens, after the V3 blockers (graceful offline handling), can build it all the way through.

## What exists now (aligned with main, 2026-12-18)

- `.github/workflows/build-windows-installer.yml`: the keeper Windows installer and portable zip. WebView2 download pinned to `159.0.4402.55` with a SHA-256 check (scanner row 5, `325bbc2e8`).
- `.github/workflows/build-windows-admin-test.yml`: the admin-on test build for Kim's Windows test units, the Windows equivalent of the debug APK. A hand copy of the installer workflow; the header says it must stay in step. Both workflows now use the official Microsoft WebView2 `159.0.4402.55` URL with SHA-256 check (`c71eb2497`); the moving `latest` URL is gone. The stale `workorder-windows-installer` claim was released and landed `38092ef66` (bea chat `554f7e9e`).
- Shared code both builds use: per-person sandboxes, portable USB layout, admin-test isolation (`3a6e9a189`, `0921dff43`); scanner rows 1 to 4 (OAuth cross-talk, print stage, storage key encoding, installer repo slug), all in shared app or Rust code.
- Why the gap: the admin-test workflow was written in Freebuff while the Antigravity scan ran, so the scan could not see it and named only `build-windows-installer.yml`.

## Steps

1. DONE 01:01 CST: Bea's part finished. Stale claim released (`38092ef66`); `WEBVIEW2-ADMIN-TEST-PIN-1` was already on main (`c71eb2497`).
2. DONE 2026-12-18: Rebuild the two workflows as one source, so they cannot drift: one shared workflow with a single WebView2 pin block, one portable marker, one set of build steps. The admin-test build differs only by its admin-test config, `DEV_PAGES_REPO: AskKim/A3-5`, `noindex`, distinct artifact names and its own label. Both callers use `reusable-windows-installer.yml`; Android and Windows share `reusable-platform-setup.yml`; actions and the Tauri CLI are pinned to fixed versions.
3. DONE 2026-12-18: Add a verify check that guards both variants: no `latest` URL, hash check present before extraction, runtime version and signature checked. `verify:windows-installer` is in `scripts/gates.json` and CI, with focused tests in `src/domain/__tests__/windowsInstallerWorkflows.test.ts`.
4. Walk the whole Windows build end to end against the current code, including the sandbox work, and list what a real Windows machine must confirm.
5. Land as one project through the Merge Train, after the V3 blockers. Never edit the live repo, gates, ceilings or prompts; keep WebView2 out of user downloads.

## What Kim will do

Kim knows it needs retesting and will do it tomorrow when she is back. The earlier phase-one test is not relied on: Neon was not told about it and changes have landed since, though it showed a lot of what was needed.

## Open

- Bo to read and react in the box.
