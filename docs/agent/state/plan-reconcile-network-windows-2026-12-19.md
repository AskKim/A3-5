SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — plan reconcile: network-gain-loss-1 and windows-installer, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Doc-check/bookkeeping pass on fresh `origin/main` `a5f4dbfb2`. The 04:18 plan check named two
edited but unclaimed plans; nobody had reconciled them since. This pass changed only plainly stale
count and status lines; no app code was touched and no open work was started.

**Claims:** both plans are correctly unclaimed. Neither file has a `claimed_by:` marker and neither
has a claim file in `docs/plans/claims/`; an unclaimed edited plan is allowed. No claim row was
added and no claim file was created.

**`workorder-network-gain-loss-1.yaml`:** one row is open, the physical Chrome-on-Android recheck
(row 55). No code, test or state page shows that recheck done; the walk used headless Chromium at
390 x 844, so the row stays `[TODO]` blocked on a physical Android device. The 51 done rows stand:
rows for the S/T fixes cite `fbc92790c` and `network-gain-loss-1-s-t-2026-12-19.md`; N/X cite
`6951816db`; W/Y cite `3a6a60c32`; U/V cite `218732366`/`b3b144e0c`; R cites `cd08b83a5`; H, I,
J, K cite their commits and state pages; O, P, Q cite their fixes and red-first checks; the early
walk-case rows record the observed results and are carried by this plan and
`docs/agent/state/network-gain-loss-1-2026-12-17.md` after the findings page retirement. Only the
`verified:` S/T count was stale: it said 49 tests on the merged tree; the focused three S/T files
are 51 tests on the 2026-12-19 tree (48 at fix commit `fbc92790c`). Corrected with the date.

**`workorder-windows-installer.yaml`:** one owner row (row 15, `account-sign-in-redirect-uris`,
still open in `npm run owner:queue`) and six `[TODO]` rows remain. Row 14 (real Windows run) is
still open: `windows-installer-empty-tauri-config-2026-12-19.md` records run `50442297392` failing
before the build on an empty `TAURI_CONFIG` (fixed in `38fb9c204`), and no successful real-Windows
shell run or measurement exists. Its bridge count was stale: it said four commands and the Back
event; the contract and `windows-shell-phase-1-2026-12-17.md` have five Phase 1 commands and both
events (`app://back-press`, `app://oauth-callback`), fixed without changing the `[TODO]` status.
Row 20 (shell updater) is still open for the real-Windows update proof, but its Linux test count
was stale: `adminBuildStamp.render.test.tsx` is 17 tests on 2026-12-19, so the row and `verified:`
line now say 17 and 37 total instead of 16 and 36. Row 5's stale `pwaUpdateManager.ts:414` line
reference is now `:601`. Rows 16–19 (Phase 2/3 extras) are still `[TODO]`: code search found no
implementation and the plan waits on Kim's word. The Phase 1 state page
`windows-installer-phase-1-2026-12-15.md` had stale "built/unrun" and "four commands" lines; those
are updated to the build run, the later empty-`TAURI_CONFIG` failure and fix, five commands and both
events, and the correct owner row.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and branch:** `freebuff/a598081882abded4577ebf76`; docs-only bookkeeping pass.
- **Base:** fresh `origin/main` `a5f4dbfb2` (fetched before edits).
- **Changed rows/lines and proof:**
  - `docs/plans/workorder-windows-installer.yaml:5` — `pwaUpdateManager.ts:414` to
    `pwaUpdateManager.ts:601 on 2026-12-19`; `initPwaUpdater` now returns at `isDesktopTauriShell()`
    in `src/storage/pwaUpdateManager.ts:601`.
  - `docs/plans/workorder-windows-installer.yaml:14` — bridge measurement changed to the five
    Phase 1 commands and both events, recounted 2026-12-19; proof
    `desktop-wrapper/BRIDGE_CONTRACT.md` §2 (16 commands total, two events) and
    `docs/agent/state/windows-shell-phase-1-2026-12-17.md` "What remains". Status stays `[TODO]`;
    proof it is still open is `docs/agent/state/windows-installer-empty-tauri-config-2026-12-19.md`.
  - `docs/plans/workorder-windows-installer.yaml:20` and `:34` — test counts 16 to 17 and 36 to 37
    on 2026-12-19; focused Vitest run of `adminBuildStamp.render.test.tsx` = 17 tests and
    `windowsShellUpdater.test.ts` = 20 tests.
  - `docs/plans/workorder-network-gain-loss-1.yaml:73` — S/T focused count 49 to 51 on the
    2026-12-19 tree, noting 48 at fix commit `fbc92790c`; focused Vitest run of the three S/T files
    = 51 tests; state page `docs/agent/state/network-gain-loss-1-s-t-2026-12-19.md` records 48 at
    the fix.
  - `docs/agent/state/windows-installer-phase-1-2026-12-15.md` — dated 2026-12-19; scaffold and
    workflow status now name the successful run `49501968556` and the later failed keeper dispatch
    `50442297392` fixed in `38fb9c204`; bridge line names the five Phase 1 commands and both
    events; open-rows list now matches plan rows 14 and 15.
- **Left alone and why:**
  - Network row 55 `[TODO]` physical Chrome-on-Android recheck: only headless Chromium 159 at
    390 x 844 was used; no physical-device proof exists.
  - Network walk-case `[DONE]` rows: they record the observed strings/counts from the walks and
    are carried by the plan and `network-gain-loss-1-2026-12-17.md` after the findings retirement.
  - Windows row 15 `[OWNER]`: `owner: account-sign-in-redirect-uris` exists in
    `src/domain/humanAttentionRegister.ts:995` and is still in `npm run owner:queue`.
  - Windows rows 16–19 `[TODO]` (Phase 2/3 extras): no implementation found in the shell or
    workflows; they wait on Kim's word.
  - Windows row 20 `[TODO]`: code/tests are done, but the real-Windows update proof in
    `desktop-wrapper/UPDATER_RELEASE.md` is still open.
  - Windows rows 4–13 `[DONE]`: commits, tests and state pages named in each row are present
    (`windows-installer-build-2026-12-15.md`, `windows-shell-phase-1-2026-12-17.md`,
    `windows-installer-code-defects-2026-12-18.md`, `windows-shell-updater-1-2026-12-18.md`, and
    the focused test files).
- **Checks:** `npm run verify:plans`, `npm run verify:plan-freshness`,
  `npm run verify:remaining-work`, `npm run audit:docs -- --check`, `npm run verify:landing-tree`;
  results recorded in the landing report.
- **Files touched:** `docs/plans/workorder-network-gain-loss-1.yaml`,
  `docs/plans/workorder-windows-installer.yaml`,
  `docs/agent/state/windows-installer-phase-1-2026-12-15.md`, this page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`.
- **Not touched:** app code, tests, workflows, `release.yml`, live deploy, gates, ceilings, budget,
  master prompt, `AskKim/Pedigree`. No claim file or `claimed_by:` marker changed.
- **Next exact step:** land this docs commit through the Merge Train; no further bookkeeping on
  these two plans is pending.
