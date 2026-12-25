SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# STORAGE-FULL-BANNER-STALE-1 — fix and both-direction walk (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** fix `STORAGE-FULL-BANNER-STALE-1` (work order `AskKim/staging` `plans/workorder-storage-full-banner-stale-1.yaml`), the item left out of scope by `STORAGE-FULL-OUTCOME-WIRE-1`. After storage is freed and a save succeeds, the full-storage banner goes away with no reload, and a reload does not bring it back. A full quota still shows the banner. One failing-first test, both-direction browser walk at 390 × 844, one dated state page. No engine, npm, prompt, `AGENTS.md`, gate, cap, ceiling or deploy file changed. Banner sentence and the five keeper terms unchanged.

**Code commit:** `c83531eb2` on branch `freebuff/ddd1f9de86a4b646068f0abc`, landed by Merge Train as `LANDED 58850fb59 on main (421s)` (queue `queue-1798194850823-c83531e`, queue merge `a61179bc1`, train head `58850fb59`; `c83531eb2` is an ancestor of `origin/main`). This state page is docs-only and lands in a later commit.

## PART 1 — FOR HUMANS

**Short answer: the flag is found, the gap is closed, and both walk directions pass.** Under a capped quota, `Finish setup` shows the full-storage banner in **67 ms** and stores the `sf` marker (`sf=1`). After the quota is freed, `Finish setup` saves in **166 ms**, the banner is gone with no reload, the marker is `null`, and a reload after **770 ms** stays on `My Workspace — All Species` with no banner. In the reverse pass, a fresh full quota shows the banner again in **67 ms**, a second rejected write keeps it, and a reload keeps it from the marker.

### The flag, named

| Part | Where |
| --- | --- |
| Flag (stored marker) | `localStorage` key from `scopeStorageKey('sf')` — `sf` on base `/` (`sf=1`; prefixed like `a3-5__sf` on a subpath). Constant `STORAGE_FULL_MARKER_KEY`, `src/storage/storageProtection.ts:61`. |
| Read / write / clear helpers | `readStorageFullKnown` `:64-66` (`=== '1'`), `writeStorageFullKnown` `:69-71` (`'1'`), `clearStorageFullKnown` `:74-76` (remove item). Never throws; blocked storage reads false. |
| Written on a full-quota failure | `src/hooks/useWorkspaceStore.ts:405` in `reportPersistenceFailure`, when `isQuotaExceededError(err)` is true; it also sets `errorMessage` to `STORAGE_FULL_BANNER_MESSAGE`. Other quota failure sites (hub backup actions, backlog, backup transfers) also call `writeStorageFullKnown()`. |
| Read at boot | `src/hooks/useWorkspaceStore.ts:283-285` — `useState(() => readStorageFullKnown() ? STORAGE_FULL_BANNER_MESSAGE : null)` seeds `errorMessage`. Also read by `src/components/settings-sync/useSettingsViewDerived.tsx:170` for the Settings storage summary. |
| Component that shows the banner sentence | `src/App.tsx:899-931`, the top `role="alert"` banner rendered from `store.errorMessage` with `Open Recovery & Backups` and `Dismiss`. The sentence is `STORAGE_FULL_BANNER_MESSAGE` (`src/storage/storageProtection.ts:58-59`): `This app's storage in this browser is full. Free some space, or export a backup first.` (`src/components/StorageWarningBanner.tsx` is a different strip over `@engine/storage/storageWatch`, with different words; it is not the sentence this row names.) |
| Cleared on success | `src/app/localSaveNotice.ts:44-47` calls `clearStorageFullKnown()` on every successful save notice; `useWorkspaceStore.notify` (`:352-357`) sets `errorMessage` to `null`. Backup and restore success paths call `clearStorageFullKnown()` directly. |

**Why it was stale:** the first-run setup write (`completeGettingStartedAction`) and the two species-data write helpers sent their success notice through plain `deps.notify(message)`, which clears `errorMessage` in memory but not the stored `sf` marker. The marker stayed `1`, so the next reload read it at `useWorkspaceStore.ts:284` and put the banner back. A rejected write only calls `reportPersistenceFailure`, so it never clears the marker or the banner.

### What changed (files and lines)

| File | Lines | Change |
| --- | --- | --- |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 40 | Imports `localSaveNotice` from `../../app/localSaveNotice`. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 124 | `writePurgedSnapshot` success notice: `deps.notify(localSaveNotice(message))`. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 244 | `writeSampleLoad` success notice: `deps.notify(localSaveNotice(message))`. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 606-616 | `completeGettingStartedAction` success notice wrapped in `localSaveNotice(...)`; online words unchanged. |
| `src/hooks/__tests__/storageFullBannerClearsOnWrite.test.tsx` | 1-121 (new) | One `it` (line 41) covering set, rejected write keeps, success clears, reload clear, fresh failure sets. |

No change to `notify` itself: clearing the marker there would false-clear on non-write notices (for example "Copied link") while the quota is still full. Clearing stays on each write's own success notice, the codebase's existing pattern (`localSaveNotice`), now also used by the setup, sample-load and purge write paths.

### Red-then-green test (one `it`)

`src/hooks/__tests__/storageFullBannerClearsOnWrite.test.tsx` boots the real `useWorkspaceStore` with the in-memory adapter whose `replaceSnapshot` throws `QuotaExceededError`:

1. Full-quota `completeGettingStarted` returns `'storage-full'`, `readStorageFullKnown()` is `true`, `sf` is `'1'`, `errorMessage` is the banner sentence.
2. Another rejected write while still full keeps both the banner and the marker.
3. After the adapter is restored, the next `completeGettingStarted` returns `'saved'`, `errorMessage` is `null`, `readStorageFullKnown()` is `false`, `sf` is `null` (no reload).
4. A fresh store on the same adapter (reload) has no banner and no marker.
5. A fresh full-quota failure sets the banner and marker again.

- **Red on the unfixed tree (`5492d014d`):** 1 failed / 1 (`~2.65 s`) — line 80 `expect(readStorageFullKnown()).toBe(false)` got `true`: the marker stayed after the successful setup write.
- **Green after the fix:** the same test passes. Focused run with it: 5 files / 59 tests passed (`storageFullBannerClearsOnWrite.test.tsx`, `speciesDataActions.test.ts`, `speciesDataActionsResiduals.test.ts`, `storageEstimateTruth.render.test.tsx`, `storageFullFirstRunWire.render.test.tsx`). `npx tsc --noEmit` exit 0. `npm run verify:gates -- --skip-build` PASS (51 gates); `npm run verify:landing-tree` PASS.

## PART 2 — FOR AI / DEVELOPERS

**Keeper build walked:** branch commit `c83531eb2`, `npm run build` exit 0, base `/`. `dist/build.json`: entry `assets/index-DDlQOo8h.js`, 377,733 B, sha256 `3475527397b1bca5f0e8b79997f0eba2c00478e5b15aed2c0aceddf9e459efaf`; `appVersion 0.1.0-alpha.4`; `builtAt 2026-12-25T10:32:22.027Z`; `commit c83531eb`; `dev false`. `dist/sw.js` 40,392 B, sha256 `e91c0afd0621f7d16cd2ce5185cb3aef6f0d302bec448d045ad627cc410d77cd`; PWA precache 123 entries / 4,658.89 KiB.

**Browser and server:** Playwright headless Chromium (build 1255, `channel: 'chromium'`), fresh persistent profile per pass, viewport 390 × 844, DPR 2, mobile/touch, service workers allowed, loopback Node static server over `dist/` (with `application/wasm`). Same quota rig as the earlier walks: CDP `Storage.overrideQuotaForOrigin` with `quotaSize` = usage + 10,000 B; freed with `Storage.overrideQuotaForOrigin` (no size) and confirmed by `Storage.getUsageAndQuota`. Not a real phone, installed PWA, Firefox, Safari or Android WebView.

### Pass A — full, fail, free, succeed, reload (fresh profile)

| Step | Result |
| --- | --- |
| Cap quota | `navigator.storage.estimate()` usage 5,879,674 B; `quotaSize` = 5,879,674 + 10,000 = **5,889,674 B**; `Storage.getUsageAndQuota` quota 5,889,674 B, usage 5,879,674 B, `overrideActive: true`. |
| Fail a write | Tapped `Finish setup` on step 3 (empty workspace choice). Full-storage banner sentence present in **67 ms** with `Open Recovery & Backups` and `Dismiss` (and the step-3 alert sentence below it). `localStorage.getItem('sf')` = **`'1'`**; step 3 stays, no `Workspace ready`. |
| Free the quota | Override cleared: `Storage.getUsageAndQuota` quota 6,278,413,516 B, usage 5,888,925 B, `overrideActive: false`. |
| Succeed, no reload | Tapped `Finish setup` → **166 ms** → title `All Species — The Free Pedigree Project`, heading `My Workspace — All Species`, status `Workspace ready. Register your first animal when you are.`; **no banner** (`role="alert"` storage texts `[]`), `sf` marker **`null`** (no `sf` key). |
| Reload | **770 ms** → stays `My Workspace — All Species`; **no banner**, `sf` marker **`null`**. |
| Errors | 0 console errors, 0 page errors, 0 failed requests, 0 HTTP 4xx/5xx. |

### Pass B — reverse: a full quota still shows the banner (fresh profile)

| Step | Result |
| --- | --- |
| Cap quota | usage 5,879,674 B; `quotaSize` **5,889,674 B**; `Storage.getUsageAndQuota` quota 5,889,674 B, `overrideActive: true`. |
| Fail a write | `Finish setup` → banner sentence in **67 ms**, `sf` = **`'1'`**, step 3 stays, no `Workspace ready`. |
| Second rejected write | Tapped `Finish setup` again while still full (1,200 ms wait): banner still present, `sf` still **`'1'`**, step 3 stays. |
| Reload | **653 ms** → banner still present from the stored marker (on Getting Started step 1), `sf` = `'1'`. |
| Errors | 0 console errors, 0 page errors, 0 failed requests, 0 HTTP 4xx/5xx. |

### Landing

- Merge Train: `[land] LANDED 58850fb59 on main (421s)`; code commit `c83531eb2`; queue merge `a61179bc1`; train head `58850fb59`. Train wait **421 s**. `git merge-base --is-ancestor c83531eb2 origin/main` and `git merge-base --is-ancestor 58850fb59 origin/main` exit 0 after `git fetch origin main`.
- This docs page, its index rows, the `LIVE_DOCS.txt` line and the wire entry land in a docs-only follow-up commit; its merge commit and train wait are reported in the chat reply.
