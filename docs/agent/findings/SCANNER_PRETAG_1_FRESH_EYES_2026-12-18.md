SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SCANNER-PRETAG-1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/scanner-pretag-1-2026-12-18.md`](../state/scanner-pretag-1-2026-12-18.md)
on fresh `origin/main` `8896a585f` (`8896a585f012375ed7aaf83661df1e9cad885158`), fetched on
2026-12-18. All 68 lines (57 non-blank, 3,956 bytes) were read. The page was added in `4daa47e3f`
(2026-12-18 04:43:32 UTC) and last changed in `ea885b4aa` (2026-12-18 21:21:57 UTC), the findings
retirement commit. The target page, workflows, code and README were not edited; only this findings
page, one row in each README and one wire entry are added.

**Result: 3 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `b358cf6b9`, commit `55c903f5b`).** All 3 breaks are fixed in [`docs/agent/state/scanner-pretag-1-2026-12-18.md`](../state/scanner-pretag-1-2026-12-18.md): row 4 now says Vite `BASE_URL` sends `/A3-5/` and `/` to `AskKim/A3-5` and `/Pedigree/` to `AskKim/Pedigree`; lines 33–34 now mark `SCANNER_PRETAG_1_2026-12-18.md` retired 2026-12-18; and lines 64–65 now keep only the state page with its README rows and wire entry, with the findings page and its README rows retired 2026-12-18. Both state README rows now say the findings page was retired. No code, workflow, plan or old wire entry changed. A new `chats` wire entry records this fix. The read below is kept as written and the break count stays 3.

| # | Lines | What the page says | What is true at the tip | Proof |
| --- | --- | --- | --- | --- |
| 1 | 23–24 | `INSTALLER-REPO-SLUG-1`: installer builds query the active repo identity (`AskKim/A3-5` for the dev preview build, `AskKim/Pedigree` for the keeper/live build). | At the tip `src/app/installerBuilds.ts` resolves the repo from Vite `BASE_URL`: `/A3-5/` gives `AskKim/A3-5`, `/Pedigree/` gives `AskKim/Pedigree`, and the root `/` falls back to `AskKim/A3-5`. The keeper Windows installer build builds the PWA at the root base (`--base=/`), so that keeper build queries `AskKim/A3-5`, not `AskKim/Pedigree`; only the live site served at `/Pedigree/` gets `AskKim/Pedigree`. | `nl -ba src/app/installerBuilds.ts \| sed -n '32,55p'`; `src/app/__tests__/installerBuilds.test.ts:444-455` (lines 453–455 expect `resolveInstallerRepo('/')` to be `AskKim/A3-5`); `.github/workflows/build-windows-installer.yml:11` and `.github/workflows/reusable-platform-setup.yml:94-100`; `git show 51603f424 -- src/app/installerBuilds.ts` (the landed parallel fix uses `BASE_URL`). |
| 2 | 33–34 | Defects: five rows of the staged `workorder-scanner-pretag.md` (cleared after completion); details and failing checks in the findings page. | The findings page `docs/agent/findings/SCANNER_PRETAG_1_2026-12-18.md` was retired and removed on 2026-12-18 by `ea885b4aa`; it is absent at the tip, and the state page itself now says at lines 10–11 that it is retired. There is no findings page at the tip holding the details and failing checks. | `git ls-tree -r --name-only origin/main docs/agent/findings` has no `SCANNER_PRETAG_1` file; `git show --stat ea885b4aa -- docs/agent/findings/SCANNER_PRETAG_1_2026-12-18.md` shows it deleted; the file exists at its parent `f54f1cbd9`; `nl -ba docs/agent/state/scanner-pretag-1-2026-12-18.md \| sed -n '10,11p;33,34p'`. |
| 3 | 64–65 | Kept: `AskKim/buffy` `plans/workorder-scanner-posttag.md` ...; findings and state pages with their README rows and wire entries. | The findings page and its two README rows were removed by `ea885b4aa`; only the state page, its two state-page README rows (`docs/README.md:108`, `docs/agent/README.md:105`) and the wire entry remain. So the findings page and its README row are not kept at the tip. | `git show --stat ea885b4aa -- docs/agent/findings/SCANNER_PRETAG_1_2026-12-18.md docs/README.md docs/agent/README.md`; `git show ea885b4aa -- docs/README.md docs/agent/README.md \| rg SCANNER_PRETAG` shows the findings row removed and the state row kept; `rg -n 'SCANNER_PRETAG_1\|scanner-pretag-1-2026-12-18' docs/README.md docs/agent/README.md` returns only the two state rows. |

**What matched.**

- **Page shape and history.** 68 lines, 57 non-blank, 3,956 bytes; SPDX lines 1–2; title, date and
  PART 1/2. `4daa47e3f` added the page, later edits landed through `ad0ed9a57`, and `ea885b4aa`
  updated only the retired-findings line. Lines 10–11 correctly mark the findings page retired.
- **Row 1 (`OAUTH-CALLBACK-CROSSTALK-1`).** `cloudAppFolderSync.ts` uses
  `CLOUD_OAUTH_STATE_PREFIX = 'cpcloud_'` and `googleCalendarClient.ts` uses the `cpcal_` prefix;
  both consumers ignore a native result or web callback carrying the other flow's prefix before
  touching the pending record, and keep the own-prefix expired/mismatch errors. The named cloud
  and Google tests cover both native and web directions and the expired own-prefix error.
- **Row 2 (`WINDOWS-PRINT-STAGE-CLEANUP-1`).** At the tip
  `src/components/PrintPreviewModal.tsx:865-890` removes the main-window stage, style and title in
  `finishTauriPrint` when the Tauri `printDocument` call resolves or rejects.
  `public/desktop-print.js` sanitises the HTML and closes through `plugin:window|close` only on
  `afterprint` (or a thrown `window.print()`).
- **Row 3 (`TAURI-STORAGE-KEY-COLON-1`).** `nativeBridgeStorageAdapter.ts` scopes keys as
  `kv__<namespace>__<key>`, keeps ASCII letters and digits, and escapes every other UTF-16 code
  unit as `_<lower-case hex>_`; `shell_naming.rs` documents the same format and accepts the
  encoded keys while refusing raw colon keys; `nativeBridgeStorageKeys.test.ts` round-trips
  `rt:text` and other scoped keys. The Rust validator itself also accepts `.` and `-`, but encoded
  adapter keys use only letters, digits and underscores as stated.
- **Row 5 (`WEBVIEW2-DOWNLOAD-PIN-1`).** Both `.github/workflows/build-windows-installer.yml` and
  `build-windows-admin-test.yml` call `.github/workflows/reusable-windows-installer.yml`, which at
  lines 86–116 pins the official Microsoft x64 URL and version `159.0.4402.55`, checks SHA-256
  before extraction, and keeps the Authenticode check. The parallel mirror pin `325bbc2e8` is on
  `main` and used a GitHub mirror; the tip has the official URL. The URL answered HTTP 200 with
  `Content-Length: 437491712` (about 437 MB). No scanner commit changed bundling.
- **Post-tag order and cleared pre-tag order.** `AskKim/buffy` `plans/workorder-scanner-posttag.md` exists
  (69 lines), its only history entry is the staging commit `7c8c41071`, and its header says not to
  start before the V3 tag lands and Kim says go. `docs/plans/workorder-scanner-pretag.md` is
  absent; `4ffc6cd3e` deleted it. `AskKim/buffy` `agent/PHONE_TEST_LIST.md` has the Google Calendar quick
  check and the Windows portable print check.
- **Commits, paths and tests.** `66dc58078` is on `main`; staging order merge `90737fd95` landed
  before the first row commit `4daa47e3f`; all seven scanner commits (`4daa47e3f`, `b23e03a27`,
  `4ffc6cd3e`, `e59d5bf5b`, `a7e83ba7c`, `e53ad62f5`, `ad0ed9a57`) are on `main`. Every code
  path and every test path cited on lines 37–53 exists at the tip. Focused Vitest run of all 10
  listed test files plus `src/domain/__tests__/desktopPrintScript.test.ts`: 11 files, 188 tests,
  all passed. No scanner commit touched gates, ceilings, budget records, the master prompt or
  `tauri.conf.json`.
- **README rows and wire entry.** `docs/README.md:108` and `docs/agent/README.md:105` point at the
  state page and match the job; `docs/agent/team/wire/chats.md:854-859` matches the historical
  scanner landing, phone rows and the post-tag wait. Both state-page README rows still name the
  now-retired findings page without a retired note, and the wire entry says "added findings/state
  pages" in past tense; those are covered with breaks 2–3, not counted again.
- **Base wording (not counted as a break).** `66dc58078` is on `main` at 04:30:33 UTC; staging
  merge `90737fd95` landed at 04:24:21 UTC before the first row commit `4daa47e3f` at 04:43:32
  UTC. The first row commit's parent is the staging commit `7c8c41071`, and `66dc58078` joins the
  branch through merge `54ba3d9b0` at 04:43:38 UTC; the named base is the fresh-main sync base,
  not the first commit's parent.
- **WebView2 workflow location (not counted as a break).** The two cited Windows workflows are
  now thin callers of the shared reusable workflow that holds the pin; both still use the pinned
  official URL and SHA-256 check, so the row 5 claim holds.

**What could not be checked.**

- The historical red-first failures and the `verify:bundle-budget` PASS at landing cannot be
  replayed from the repo. Focused tests pass 11 files / 188 tests at the tip, and the scanner
  commits changed no budget, gate, ceiling or master-prompt file.
- The external `AskKim/staging` manifest and scanner report that staged the orders are not in this
  repo and were not fetched; the "staged by manifest" source claim could not be checked.
- Real Windows/WebView2 print dialog and workflow run, Android device OAuth round-trip,
  `rustc --test`, and the full 437 MB archive download and digest check were not run. Only the
  URL `Content-Length` (437,491,712 bytes), the workflow pin and source checks, and the focused
  tests were checked.
- Local-only housekeeping in lines 62–67 — the `/tmp` staging clone and scratch logs, remote queue
  branch cleanup, and the kept local branch `freebuff/a598081882abded4577ebf76` — cannot be
  verified from a fresh clone; that branch is not on `origin`, while all named landing commits are
  on `main`. The live repo was not fetched; "no change" was checked against the scanner commits.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `8896a585f012375ed7aaf83661df1e9cad885158`, fetched on 2026-12-18.
Target page `docs/agent/state/scanner-pretag-1-2026-12-18.md`: 68 lines, 57 non-blank, 3,956 bytes;
latest history entry `ea885b4aac41c35afe5ec2b42279ec1a25f6f9ee` (2026-12-18 21:21:57 UTC). Line
references are at this tip.

**Checks run.** Read all 68 target lines with `nl -ba`; `git show --stat`, `git ls-tree`,
`git merge-base --is-ancestor`, `git log --full-history`, and `git blame` on the named commits and
files; `git show 51603f424` for the installer repo switch; `git show f54f1cbd9:docs/agent/findings/SCANNER_PRETAG_1_2026-12-18.md`
for the pre-retirement findings; `curl -sIL` for the WebView2 archive headers; focused Vitest run
of the 10 listed test files plus `src/domain/__tests__/desktopPrintScript.test.ts` (11 files, 188
tests, pass). `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates` and `git diff --check` pass after this docs-only change. No target page,
workflow, code or README row was edited.

**Break count.** 3: the keeper/root installer repo identity is `AskKim/A3-5` not `AskKim/Pedigree`
(lines 23–24); the findings page holding the details and failing checks was retired (lines 33–34);
and the findings page with its README row was not kept (lines 64–65).
