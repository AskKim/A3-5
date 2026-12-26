SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 30 — close the tab during a save, an import and a backup (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** shape 30 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Close the tab during a save, an import and a backup, then reopen. Done when each opens in either the old state or the new one, and the file says which." Look job with a manual browser walk: five hard tab closes (animal save, CSV import, Complete Backup export, breeding save, care log save), each reopened in a new tab in the same browser context. No app code, test, gate, budget, ceiling, workflow, `AGENTS.md`, prompt or deploy file changed. Both defects found are left as rows.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at **`b569f97d0`**. Keeper build from `npm run build` (`dist/` served by `vite preview` on `127.0.0.1:3008`): entry **`assets/index-DVXU4VXm.js`**, `builtAt` **`2026-12-26T15:11:40.096Z`**, `appVersion` `0.1.0-alpha.4`, `commit` `b569f97d`, `dev: false`. Walked in headless **Chromium 159.0.8154.6** with Playwright at **390 × 844, device scale factor 1**, with the browser console open. The page's booted entry was checked as `index-DVXU4VXm.js`.

**How the tab was caught mid-write.** Saves, imports and restores write to local OPFS (`/db/pedigree_master.sqlite`), not to the network, so network throttling in dev tools does not slow them. For the four save/import cases a Playwright init script held the first `pedigree_master.sqlite` OPFS write for 4 s and marked `walk.writeStartedAt`; the tab was hard-closed (`page.close()`, no reload, no unload wait) as soon as that mark appeared. For the backup export the archive worker's reply was held for 5 s and the tab was closed while the reply was held and no download had started. Each case ran in its own fresh browser context seeded with the sample herd (11 active animals, 293 animals and 3 breedings in All Records).

## PART 1 — FOR HUMANS

### Result

**All five cases reopened in the old state. No duplicate row appeared. No partial import landed and no partial backup file was handed to the keeper. No case showed the interrupted-action notice the app has for it.** Two new defects: `TAB-CLOSE-NOTICE-HIDDEN-1` (a closed tab's pending mark is mistaken for another live tab's action, so the save, import and backup notices are suppressed and the mark stays) and `TAB-CLOSE-FORM-NO-MARK-1` (breeding and care log saves never write a pending mark or show a notice; only breeding restores a draft and says so).

| # | Case | Action | When the tab closed | What the app showed on reopen | State | Defect id |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Animal save | `Add Rabbit` (Herd), `Keep both`, name `Mid Write Save`, `Save Rabbit` | After the `pedigree_master.sqlite` write began and before it committed | Herd `Active (11)`; `Mid Write Save` absent; no status or alert line. The pending mark is still in localStorage with the old tab's id. | **Old** (animal gone; no duplicate) | `TAB-CLOSE-NOTICE-HIDDEN-1` |
| 2 | CSV import | `Import from a file` (2B), `walk-import.csv` (3 animals: Import Alpha, Import Beta, Import Gamma), `Merge 3 Animals Into This App` | After the import's `pedigree_master.sqlite` write began and before it committed | All Records `293 animals · 3 breedings`; Herd `Active (11)`; none of Import Alpha / Beta / Gamma present; no status or alert line. The import pending mark is still in localStorage with the old tab's id. | **Old** (no half import; 0 of 3 added; no duplicate) | `TAB-CLOSE-NOTICE-HIDDEN-1` |
| 3 | Backup export | `Complete Backup (.ZIP)` on Import/Export, 01 · System Backup | While the archive worker's reply was held, before any download started | All Records `293 animals · 3 breedings`; `Last backup: No copy saved off this device yet`; 0 downloads before close and 0 after reopen; no status or alert line. The backup pending mark is still in localStorage with the old tab's id. | **Old** (app intact; no new backup recorded; no partial file handed) | `TAB-CLOSE-NOTICE-HIDDEN-1` |
| 4 | Breeding save | Breeding screen, Sire `Copper Creek Firestorm (NZR-201)`, Dam `Copper Creek Crimson Clover (NZR-202)`, `Log Rabbit Breeding` | After the breeding save's `pedigree_master.sqlite` write began and before it committed | `Rabbit Breeding & Kindling Ledger (3)` (no new record); `Draft restored — your half-typed pairing is back.` and the sample data's pre-existing `1 kit is not accounted for. What happened to the missing kit? Record the death, record the foster-out, or set Weaned to 0 if still nursing.` No save-interrupted line. No pending mark was written at all. | **Old** (pairing not saved; no duplicate; draft restored) | `TAB-CLOSE-FORM-NO-MARK-1` |
| 5 | Care log save | Animal profile `Copper Creek Firestorm`, `Log weight or care`, Weight Check `10#6` with note `Mid-write care note`, `Save Entry` | After the care save's `pedigree_master.sqlite` write began and before it committed | `Weights & Care Journal (1 entry)` (no new entry); `Mid-write care note` absent; no status or alert line. No pending mark was written at all. | **Old** (entry gone; no duplicate) | `TAB-CLOSE-FORM-NO-MARK-1` |

### Could a keeper lose work without being told?

- **Animal save — yes.** The animal the keeper typed is not in the herd, and the app shows no line at all. The intended sentence exists in code — `Your last save did not finish. Nothing was changed. Open Herd and save again.` — but it was not shown.
- **Import — yes.** The 3 imported animals did not arrive and the counts still read `293 animals · 3 breedings`; the app shows no line at all. The intended sentence — `Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.` — was not shown.
- **Backup — yes.** No backup was recorded and the screen still says `Last backup: No copy saved off this device yet`; the app shows no line at all. The intended sentence — `Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.` — was not shown. No partial file reached the keeper (0 downloads).
- **Breeding — partly told.** The pairing record was not saved (ledger stayed 3), but the screen restores the half-typed pairing and says `Draft restored — your half-typed pairing is back.` It does not say the save did not finish. The sample data's `1 kit is not accounted for...` line is present on a clean `/breeding/` load too, so it is not about this walk.
- **Care log — yes.** The weight and note were not saved, and the app shows no line and no draft.

### Defects (both left open as rows)

- **`TAB-CLOSE-NOTICE-HIDDEN-1` (worst).** A pending mark records `tabId` from the old tab's `sessionStorage`. A real tab close discards that session, and the reopened tab gets a new `tabId` (seen: mark `tabId` `7beff57a-2a64-4c7d-a75b-ac796fcb8219`, new session id `63e7bf9e-2517-4b4f-833a-396de68f1df1`, age 3,588 ms). `isOwnOrStaleMark` in `src/hooks/workspaceStore/pendingKeeperAction.ts` treats a mark younger than 15 minutes from another `tabId` as a live tab's in-flight action, so `readInterruptedActionNotice` returns null and leaves the mark in place. A save, import or backup cut off by a real tab close therefore shows no notice for 15 minutes, while the existing tests boot in the same session and pass.
- **`TAB-CLOSE-FORM-NO-MARK-1`.** Only the animal save path (`src/hooks/workspaceStore/useAnimalsCrud.ts`) calls `beginPendingKeeperAction('save', ...)`. The breeding save (`useBreeding.ts` / `logBreedingActionLazy.ts`) and care log save (`useCareLogActions.ts`) write no pending mark, so a tab close mid-save cannot show the save-interrupted line at all. Breeding only has its form draft restore; care log has neither draft nor notice.

### Checks

- `npm run build` — PASS (entry `assets/index-DVXU4VXm.js`, `builtAt` `2026-12-26T15:11:40.096Z`, `commit` `b569f97d`, `dev: false`).
- Browser walk above — PASS as a walk; 5 of 5 old state; 2 defects recorded.
- No app code, test, gate, budget, ceiling, workflow, `AGENTS.md`, prompt or deploy file changed. Docs only: this page plus its rows in `docs/README.md` and `docs/agent/LIVE_DOCS.txt`.

### Next job this revealed

Fix `TAB-CLOSE-NOTICE-HIDDEN-1` first — make a closed tab's pending mark count as interrupted and prove it with a real close-and-reopen test (open row `TAB-CLOSE-SAVE-TEST-GAP-1`), then add the pending save mark to the breeding and care log saves.

## PART 2 — FOR AI / DEVELOPERS

**Walk instrumentation (browser only, no source edit):** `context.addInitScript` wrapped `FileSystemFileHandle.prototype.createWritable` and held the first write named `pedigree_master.sqlite` for 4 s, writing `walk.writeStartedAt` to localStorage; for backup it wrapped `Worker` `onmessage` and held the reply for 5 s, writing `walk.workerHeldAt`. Each case used a new context (fresh OPFS/IndexedDB), seeded the sample herd through Getting Started, then closed the page with `page.close()` mid-write and checked a new page in the same context. No screenshots were saved.

**Exact after-reopen readings (from the walk JSON):**

- Animal save: `before Active (11)` → `after Active (11)`, `hasRecord false`, `statuses []`, `alerts []`, no `did not finish` line in the body, `pedigree.pendingKeeperAction.v1` still present with `action:"save"`.
- Import: `before 293 animals · 3 breedings` → `after 293 animals · 3 breedings`, Herd `Active (11)`, `Import Alpha/Beta/Gamma` all false, `statuses []`, `alerts []`, no `did not finish` line, import mark still present.
- Backup: `before 293 animals · 3 breedings` → `after 293 animals · 3 breedings`, `Last backup: No copy saved off this device yet`, `downloadsBeforeClose []`, `downloadsAfter []`, `statuses []`, `alerts []`, no `did not finish` line, backup mark still present with `beforeBackupSignature:"|"`.
- Breeding: `before Rabbit Breeding & Kindling Ledger (3)` → `after Rabbit Breeding & Kindling Ledger (3)`, mark keys before click `[]` and mid-write `[]`, statuses `["Draft restored — your half-typed pairing is back.", "1 kit is not accounted for. What happened to the missing kit? Record the death, record the foster-out, or set Weaned to 0 if still nursing."]`, no `did not finish` line. A clean fresh `/breeding/` load shows only the `1 kit is not accounted for...` status, so that line is existing sample data, not caused by the walk.
- Care log: `before Weights & Care Journal (1 entry)` → `after Weights & Care Journal (1 entry)`, `Mid-write care note false`, mark keys before click `[]` and mid-write `[]`, `statuses []`, `alerts []`, no `did not finish` line.

**Root-cause pointers:** `src/hooks/workspaceStore/pendingKeeperAction.ts` (`isOwnOrStaleMark`, `STALE_OTHER_TAB_MARK_MS = 15 * 60_000`, `readInterruptedActionNotice`), `TAB_ID_STORAGE_KEY` in `sessionStorage`; `src/domain/interruptedActionNotice.ts` holds the three exact sentences; mark call sites are `useAnimalsCrud.ts` (save), `useExternalImporterBindings.tsx` and `useBackupFileTransfers.ts` (import), `hubBackupArchiveActions.ts` and `useOpfsVaultActions.ts` (backup); no mark in `useBreeding.ts`, `logBreedingActionLazy.ts` or `useCareLogActions.ts`. Existing `src/hooks/__tests__/interruptedActionStartup.test.tsx` and `interruptedActionNotice.test.ts` run in one session so they do not see the cross-tab tabId mismatch. Open row `TAB-CLOSE-SAVE-TEST-GAP-1` in `docs/agent/state/REMAINING_WORK.md` already asks for the real close-and-reopen test.

**Files changed:** this page, one bullet row in `docs/README.md` under `state/`, one line in `docs/agent/LIVE_DOCS.txt`.

## FOLLOW-UP — both defects fixed (2026-12-26)

**Fix commit and build stamp:** code commit **`ab741ec53`** on `AskKim/A3-5`, built with `npm run build`: entry **`assets/index-c-95QrCC.js`**, `builtAt` **`2026-12-26T15:44:53.210Z`**, `appVersion` `0.1.0-alpha.4`, `commit` `ab741ec5`, `dev: false`. Walked on the dev preview (`vite preview` serving `dist/` on `0.0.0.0:3009`, opened through the chat preview host) in the cloud browser at **390 × 844, device scale factor 1**.

### What changed

- **`TAB-CLOSE-NOTICE-HIDDEN-1`.** `pendingKeeperAction.ts` now holds an exclusive Web Lock named for the writing tab id for the life of the tab, and `readInterruptedActionNotice` is async: when a fresh mark names another tab, it checks that tab's lock. A free lock means the writer tab closed, so the mark is read as interrupted and the exact notice shows and the mark is removed. A held lock means a genuinely live second tab, so the notice stays quiet and the mark stays, as before. Without Web Locks the old fresh-other-tab rule remains. The pending mark still records the writer's `tabId` from `sessionStorage`, and `currentTabId` re-reads `sessionStorage` so a reopened tab gets its own id.
- **`TAB-CLOSE-FORM-NO-MARK-1`.** `logBreedingActionLazy.ts` (log pairing) and `useCareLogActions.ts` (`addCareLogAction`, `updateCareLogAction`) now call `beginPendingKeeperAction('save', snapshot)` before the write and clear it in `finally`, the same mark the animal save already writes.

### Failing tests and results

- `src/hooks/__tests__/tabCloseInterruptedActionNotice.test.ts`: holds the animal save write, closes the tab (clears `sessionStorage` and releases its Web Locks), reloads the module as the reopened tab and reads the notice. **Failed on main** (`expected null to be` the save sentence); passes after the fix. The second case keeps the writing tab's lock held and asserts the notice stays `null` and the mark stays.
- `src/hooks/__tests__/breeding.test.ts` and `src/hooks/__tests__/careLogActions.test.ts`: one case each holds the save write, asserts the pending `save` mark with a `tabId` is present mid-write, then completes the write and asserts the mark is cleared. **Both failed on main** (mark `null`); pass after the fix.
- `interruptedActionNotice.test.ts` and `opfsVaultActions.test.ts` await the now-async read; `useStartupHydration.ts` awaits it at boot.

### Re-walk of the three hard-close cases

Each case ran in its own fresh browser context seeded with the sample herd, with the same hold instrumentation as Part 2; the tab was hard-closed (`page.close()`) as soon as the write hold or worker hold mark appeared, then reopened in a new page of the same context.

| Case | Closed mid-write | After reopen | Notice shown |
| --- | --- | --- | --- |
| Animal save (`Mid Write Save`, `Save Rabbit`) | `pedigree_master.sqlite` write held | Herd still old state (no duplicate); mark `save` with old tab id at close | **Yes** — `Your last save did not finish. Nothing was changed. Open Herd and save again.` Mark cleared. |
| CSV import (`walk-import.csv`, 3 animals, `Merge 3 Animals Into This App`) | `pedigree_master.sqlite` write held | Counts still `293 animals · 3 breedings`; mark `import` with old tab id at close | **Yes** — `Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.` Mark cleared. |
| Complete Backup export (`Complete Backup (.ZIP)`) | Archive worker reply held | `293 animals · 3 breedings`; 0 downloads before and after; mark `backup` (`beforeBackupSignature: "|"`) at close | **Yes** — `Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.` Mark cleared. |

**Checks:** `npx tsc --noEmit` PASS; the focused test files PASS; `npm run verify:test-baseline` PASS; `npm run verify:gates` PASS. No `AGENTS.md`, workflow, deploy, `package.json` gate or budget file changed, and no keeper wording changed.

## FOLLOW-UP — pairing edit and Bench batch saves marked (2026-12-26)

The last two save paths that wrote without a pending mark now write one and clear it in `finally`:

- **Breeding pairing edit** — `src/hooks/workspaceStore/logBreedingActionLazy.ts` wraps the `editBreeding` branch (`editPairing` in `src/domain/breedingPairingEdit.ts`) with `beginPendingKeeperAction('save', snapshot)` and clears it in `finally`. The domain file stays free of hook imports.
- **Bench batch save** — `commitBenchEntryAction` in `src/hooks/workspaceStore/useCareLogActions.ts` writes the mark after the plan has changes and clears it in `finally`.
- No other save path uses the same code path as an already-tested case, so each path has one held-write test: `src/hooks/__tests__/breeding.test.ts` (edit branch) and `src/hooks/__tests__/careLogActions.test.ts` (`commitBenchEntryAction`). **Both failed on main** with the mark `null`; both pass after the fix.

### Re-walk of the two hard-close cases

Build: entry `assets/index-nIGhqZt5.js`, `builtAt` `2026-12-26T16:45:20.845Z`, `commit` `4d34f40c`, `dev: false`. Each case ran in a fresh browser context, seeded the sample herd through Getting Started, set `walk.hold=1`, and wrapped `FileSystemFileHandle.prototype.createWritable` to hold the first `pedigree_master.sqlite` write for 5 s. The tab was hard-closed (`page.close()`) as soon as `walk.writeStartedAt` appeared, then reopened in a new page of the same context. No screenshots were saved.

| Case | Closed mid-write | Mark at close | After reopen | Notice shown |
| --- | --- | --- | --- | --- |
| Pairing edit (`Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm in the pairing logger`, notes `Walk edit note`, `Save Pairing Changes`) | `pedigree_master.sqlite` `createWritable` held | `save`, old tab id | Ledger still `Rabbit Breeding & Kindling Ledger (3)`; `Walk edit note` absent; mark cleared | **Yes** — `Your last save did not finish. Nothing was changed. Open Herd and save again.` |
| Bench batch (`Bench · Rabbit`, `Cinnamon Hollow Ember`, Weight `10#11`, `Save & Next Animal`) | `pedigree_master.sqlite` `createWritable` held | `save`, old tab id | `0 / 11 logged this session (0%)`; weight still `Current: 10 lb 9 oz`; mark cleared | **Yes** — `Your last save did not finish. Nothing was changed. Open Herd and save again.` |

**Finding kept (row 3):** on both screens the save-interrupted sentence says `Open Herd and save again.`, but the save was made on Breeding Record or Bench. The sentence is existing keeper wording and was not changed.

**Checks on the final tree:** `npx tsc --noEmit` PASS; touched tests PASS; `npm run verify:test-baseline` PASS; `npm run verify:gates` PASS. No `AGENTS.md`, workflow, deploy, `package.json` gate or budget file changed, and no keeper wording changed.

**Next job this revealed:** decide the save-interrupted sentence for non-Herd saves (pairing edit and Bench), because it still names Herd on both screens.

## FOLLOW-UP — one generic save-interrupted sentence (2026-12-26)

The pending mark stores only `action`, `startedAtIso`, `beforeFingerprint` (or `beforeBackupSignature`) and `tabId`. It does not store the route or screen, so one generic save sentence is used for every save screen.

- **Save notice** (`src/domain/interruptedActionNotice.ts`): `Your last save was cut off. Go back to the screen you were on and save again.` The import and backup notices are unchanged because their screens are correct.
- **Dismiss-only guard** (`src/hooks/workspaceStore/useWorkspaceShellEffects.ts`): the five-second auto-clear guard now keeps a status line that includes `did not finish.` or `was cut off.`; the first covers the import and backup notices, and the second covers the new save sentence. Without this, the new save sentence would auto-clear after five seconds. Importing `isInterruptedActionNotice` into this prompt hook split the audit build into 141 chunks and crossed the 139 chunk ceiling, so the guard uses the plain sentence checks; the audit build stays at 138 chunks.
- **Test updated:** `src/hooks/__tests__/interruptedActionNotice.test.ts` was the only test that asserted the old save sentence; its exact-sentence assertion now uses the new one. No new test was added. The existing `workspaceShellEffects.test.tsx` case that keeps every interrupted notice past five seconds covers the new sentence.
- **Checks:** `npx tsc --noEmit` PASS; touched tests PASS; `npm run verify:test-baseline` PASS; `npm run verify:gates` PASS. No `AGENTS.md`, workflow, deploy, `package.json` gate or budget file changed. No new page or index row was added.

## CLEANUP — exact Dismiss-only guard (2026-12-26)

- `src/hooks/workspaceStore/useWorkspaceShellEffects.ts` now calls the shared `isInterruptedActionNotice(statusMessage)` from `src/domain/interruptedActionNotice.ts`, so the sentence and the guard cannot drift apart.
- `vite.config.ts`: `domain/interruptedActionNotice.ts` moved from the `speciesMigration` manual chunk to the existing `domain-foundations` boot chunk. This lets the prompt hook import the exact check without adding a chunk or edge. The audit build stays at 138 chunks (ceiling 139); `verify:chunks` passes at 18 boot chunks / 1212 KiB (budget 1216 KiB).
- No test changed: the existing `workspaceShellEffects.test.tsx` loop over every `INTERRUPTED_ACTION_NOTICES` value already covers the exact guard.
- No new page or index row was added.

**Next job:** none from this cleanup; the Dismiss-only guard now matches the shared notice sentences exactly.
