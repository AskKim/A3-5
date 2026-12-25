SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# STORAGE-FULL-OUTCOME-WIRE-1 — fix and repeat walk (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** fix `STORAGE-FULL-OUTCOME-WIRE-1` (work order `AskKim/staging` `plans/workorder-storage-full-outcome-wire-1.yaml`), the top keeper risk named by `SHAPE-19-DONE-WITHOUT-CHECK-2026-12-25.md`. Under a full browser quota, `Finish setup` on Getting Started step 3 now shows the storage-full alert with its own `Open Recovery & Backups` button, and that button opens the Recovery & Backups screen (Import/Export hub). One real-wire test, boot lock re-pinned, repeat browser walk, one dated state page. No engine, npm, prompt, `AGENTS.md`, gate, cap, ceiling or deploy file changed. Five keeper terms unchanged (`Backup Copy`, `Animal`, `Restore to Active`, `Archived`, `Breeding Certificate`).

**Code commit:** `8fa687981` on branch `freebuff/ddd1f9de86a4b646068f0abc`, landed by Merge Train as reported `LANDED 112741534 on main (235s)` (queue `queue-1798193285404-8fa6879`, merge `aa43a441e`, train head `112741534`; `8fa687981` is an ancestor of `origin/main`). This state page is docs-only and lands in a later commit.

## PART 1 — FOR HUMANS

**Short answer: both gaps are fixed and the walk now passes items 2, 3a, 3c and 4.** Under the capped quota, `Finish setup` shows the alert sentence in **60 ms**, the alert's own container carries its own `Open Recovery & Backups` button, and tapping that button opens the Import/Export hub (`Imports` section) in **53 ms** at `/import-export/`. The keeper stays on step 3 with nothing saved while the quota is full, and a reload returns to Getting Started step 1.

### What changed (files and lines)

| File | Lines | Change |
| --- | --- | --- |
| `src/App.tsx` | 147 | `const [firstRunRecoveryOpen, setFirstRunRecoveryOpen] = useState(false);` |
| `src/App.tsx` | 655-661 | `showGettingStarted` passes `firstRunRecoveryOpen` to `shouldShowFirstRunWizard`; `showEmptyWorkspaceNotice` is also suppressed while the recovery flag is on, so the hub does not show the empty-workspace notice. |
| `src/App.tsx` | 942 | `onComplete={(choice) => store.completeGettingStarted(choice)}` — the wrapper that dropped the outcome is gone; the outcome is returned unchanged. |
| `src/App.tsx` | 943-946 | `onOpenImport` sets `firstRunRecoveryOpen` to `true` before `openImportExportHub("imports")`. |
| `src/components/GettingStartedScreen.tsx` | 60-62 | `GettingStartedScreenProps.onComplete` now returns `GettingStartedSaveOutcome \| Promise<GettingStartedSaveOutcome>` — no `void`, so a value-dropping wrapper fails `tsc`. |
| `src/hooks/workspaceStore/workspaceRoutes.ts` | 112-125 | `shouldShowFirstRunWizard(route, needsGettingStarted, recoveryOpen = false)` returns `needsGettingStarted && !(recoveryOpen && route === 'importExport')`. Default behaviour is unchanged: the wizard still holds every route, and every route other than `importExport` even when recovery is open. |
| `src/domain/bootEntryLocks.ts` | 44 | `src/App.tsx` pin re-pinned `f5ab88e04491bb25ff0b69b37616f959d83574f4de3a8437b6b55a29617b0a75` → `8cad3a7651e61b27d18613dac54c24d7d2c65c043e498a084d66c709d98f0a0a`. |
| `EXTRACTION_INVENTORY.md` | 17 | §0.2 `src/App.tsx` SHA-256 follows the pin. |
| `KNOWLEDGE_BASE.md` | generated INVENTORY block | Rewritten by `npm run knowledge:write` (gate `verify:knowledge-base`). |
| `src/components/__tests__/storageFullFirstRunWire.render.test.tsx` | 1-189 (new) | One `it` covering the real wire from `App.tsx`. |
| `src/components/__tests__/gettingStarted.render.test.tsx` | type only | `CompleteFn` loses `void`; default mock returns `'saved' as const`; delayed mock resolves `'saved'`. |
| `src/components/__tests__/componentsScreenResiduals.test.tsx` | type only | `onComplete` mock returns `'saved' as const`. |

**Boot lock rule read first:** `src/domain/__tests__/modularLayerArchitecture.test.ts:192-205` (`enforces immutable boot-entry SHA-256 lock checksums...`) does not forbid an `App.tsx` edit; it pins checksums in `BOOT_ENTRY_LOCK_CHECKSUMS`. The sanctioned path is `npm run relock:boot -- --write` (also rewrites the `EXTRACTION_INVENTORY.md` §0.2 line), done in the same commit so the lock test passes. `npx vitest run src/domain/__tests__/modularLayerArchitecture.test.ts`: 15 passed; `npm run check:boot-entry-lock`: 1 passed.

### Red-then-green test (one `it`, real wire)

`src/components/__tests__/storageFullFirstRunWire.render.test.tsx` renders the real `App` with the real `GettingStartedScreen` and calls the real `completeGettingStartedAction`; the only fault injected is the storage adapter, whose `replaceSnapshot` throws `new DOMException('The quota has been exceeded.', 'QuotaExceededError')`. The screen never receives a mock `'storage-full'` return.

- **Red on the unfixed tree (`450f5f6a2`):** 1 failed / 1 (`~9 s`) — at line 168 `findByText` could not find the alert sentence `Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.`; the real action returned `'storage-full'` but the `App.tsx` `async` wrapper dropped it.
- **Green after the fix:** the same test passes, and it asserts `reportPersistenceFailure('finish workspace setup', expect.any(DOMException))`, no `setRoute` before the click, then a click on the button inside the alert's own container (`within(alertBox.parentElement)`) yields `setRoute('importExport')`, the `Import/Export` route stub, and no `Choose how to start`.
- Focused suite run with it: 6 files, 119 tests passed (`storageFullFirstRunWire.render.test.tsx`, `gettingStarted.render.test.tsx`, `componentsScreenResiduals.test.tsx`, `firstRunWizard.test.ts`, `firstRunDeepLinks.render.test.tsx`, `modularLayerArchitecture.test.ts`). `npx tsc --noEmit` exit 0. Existing pins kept: `shouldShowFirstRunWizard('importExport', true) === true` and deep-link first-run expectations, because the new third argument defaults to `false`.

## PART 2 — FOR AI / DEVELOPERS

**Keeper build walked:** branch commit `8fa687981` (before the train merge), `npm run build` exit 0, base `/`. `dist/build.json`: entry `assets/index-DOK0-Bnr.js`, 377,724 B, sha256 `243a53d5d04c31a8f759b844d9ebabae1c674a5b8b76ee228da51c094ae9eb66`; `appVersion 0.1.0-alpha.4`; `builtAt 2026-12-25T10:03:30.328Z`; `commit 8fa68798`; `dev false`. `dist/sw.js` 40,392 B, sha256 `a91a9cae1800bdcdb199ba3f84ae080900144fc520e34d21a1ab71b338aad9d1`; PWA precache 123 entries / 4,658.89 KiB. `verify:chunks` PASS (largest code chunk 369 KiB, boot 18 chunks / 1207 KiB, 106 chunks, 0 cycles).

**Browser and server:** Playwright headless Chromium (build 1255, `channel: 'chromium'`), one fresh persistent profile, viewport 390 × 844, DPR 2, mobile/touch, service workers allowed, loopback Node static server over `dist/` (with `application/wasm` for `sql-wasm-*.wasm`). Same rig as `STORAGE-FULL-FIRST-RUN-WALK-2026-12-25.md`: CDP `Storage.overrideQuotaForOrigin` with `quotaSize` = usage + 10,000 B. Not a real phone, installed PWA, Firefox, Safari or Android WebView.

### Repeat walk — items 2, 3a, 3c, 4 (build `8fa68798`)

| Item | What was asked | Verdict | Evidence |
| --- | --- | --- | --- |
| 2 | Walk first run under a full quota; measure tap to alert in ms | **PASS** | Load 653 ms, heading `Welcome to The Free Pedigree Project` (`GETTING STARTED · STEP 1 OF 3`). Advanced to step 3 (`Choose how to start`, `Finish setup`), selected the empty workspace. `navigator.storage.estimate()` usage 5,879,672 B; CDP `quotaSize` = 5,879,672 + 10,000 = **5,889,672 B**; `Storage.getUsageAndQuota` confirmed quota 5,889,672 B, usage 5,879,672 B, `overrideActive: true`. Tap `Finish setup` → storage-full alert sentence present in **60 ms**. |
| 3a | Alert shows `Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.` | **PASS** | That exact sentence is the text of its own `role="alert"` box (300 ms after tap). Other `role="alert"` boxes present: top banner `This app's storage in this browser is full. Free some space, or export a backup first.` with `Open Recovery & Backups` and `Dismiss`, and `Not saved. Open the warning`. Step 3 intact: `GETTING STARTED · STEP 3 OF 3`, `Choose how to start`, `Finish setup` enabled, no `Workspace ready`. |
| 3c | `Open Recovery & Backups` button is there (the alert's button) | **PASS** | Under the alert sentence's container: **1 button**, `Open Recovery & Backups` (the alert's own). A second `Open Recovery & Backups` exists on the top banner. |
| 4 | Click `Open Recovery & Backups`; say where the app goes and name the screen | **PASS** | Clicked the alert's own button (`clickedOwn: true`, not the banner's). URL `/` → **`/import-export/`** in **53 ms**; title `Import/Export — The Free Pedigree Project`; headings `Import/Export`, `Imports`, `2A · Native Restore & Herd CSV`, `Import from a file`; text has `System Backup`, `01 · System Backup`, `Local Backups` and `0 Backup Copies`; no `GETTING STARTED`, no `Choose how to start`, no `This workspace is empty`. Screen opened: the **Import/Export hub (Recovery & Backups)**, `Imports` section active. |

**Nothing saved while quota full:** after the refusal, step 3 stayed on screen with no `Workspace ready`. After opening the hub, a reload of `/` returned to `GETTING STARTED · STEP 1 OF 3` with no `Workspace ready` (setup unsaved).

**Errors:** 0 console errors, 0 page errors, 0 failed requests, 0 HTTP 4xx/5xx responses across the whole walk. (An earlier rig attempt without `application/wasm` failed SQLite WASM init; adding the MIME type fixed it, and the numbers above are from the clean run.)

**Out-of-scope note:** the full-storage top banner stays on screen while the quota is full, including on the Import/Export hub (where it shows `Dismiss` only). The stale banner after storage is freed was not walked and not fixed here.

### Checks and landing

- `npm run verify:gates -- --skip-build`: PASS (51 gates).
- `npm run verify:landing-tree`: PASS.
- Boot lock test + `check:boot-entry-lock`: PASS.
- Merge Train: `[land] LANDED 112741534 on main (235s)`; code commit `8fa687981`; queue merge `aa43a441e`; `git merge-base --is-ancestor 112741534 origin/main` exit 0 after `git fetch origin main`. Train wait **235 s**.
- This docs page, its index rows, the `LIVE_DOCS.txt` line and the wire entry land in a follow-up docs-only commit; its merge commit and train wait are reported in the chat reply.
