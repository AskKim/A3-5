SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the welcome-back door on Getting Started

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Author:** Casey. **Branch:** `fix/welcome-back-door-2026-12-15`, cut from fresh
`origin/main` `da2251dd4`, merged with fresh `origin/main` `c05eef42c` in `2ae371917`.
**Code commit:** `c49f0b36e`. **Status:** branch work and proof done; landing is recorded on
`docs/agent/team/LANDED.md` by the merge train. No ceiling, budget, gate or deploy file changed.

### The request

Kim asked for this door at **13:28–13:30 CST on 2026-12-15**, straight after the clear test. The
keeper landing on the first Getting Started screen after a clear may be panicking. They need a way
back that is not `start over`.

### The button

On the first Getting Started screen, in the header after the intro paragraph and before the clear
notice and wizard card, there is one small, quiet, underlined button:

> `Been here before?`

It is not a second title and not a warning banner. It sits near the top like a helper. A keeper who
ignores it can carry on with setup exactly as before; the button does not block or change the
wizard.

Measured on the built preview at both widths in headless Chromium:

- **390 × 844:** box `x 12`, `y 212.5`, `width 106.5`, `height 44`; bottom at `256.5`, well above
  the `844` fold.
- **1280 × 900:** box `x 251`, `y 168.5`, `width 106.5`, `height 44`; bottom at `212.5`, well above
  the `900` fold.

### The calm step

Pressing `Been here before?` replaces the wizard card with one calm panel headed `Welcome back`. It
asks `What happened?` and offers exactly three answers:

1. `I cleared or reset my data by accident` → opens `Your browser's backups`.
   - It reads the backups this browser still holds: named OPFS vault files, non-empty rolling
     IndexedDB snapshots, and OPFS cold-store bundles.
   - When copies exist it says `This browser still holds these backups.` and lists the label and
     counts for each.
   - When none exist it says `This browser has no backup to list.` It does not invent a list. A
     failed read is also shown as an empty list, never a guessed backup.
   - It always offers the app's backup-file loader through `Open backup file`, plus the honest line
     `If you saved a backup file outside this browser, open it below.`
2. `I have a backup file` → opens `Load a backup file`.
   - Copy: `Open the backup file you saved. It can be a .ZIP, .JSON or .SQLITE file.`
   - The `Open backup file` button completes setup in import mode and opens the existing Import /
     Export Hub backup loader at `/import-export/`.
3. `I moved to a new phone` → opens `Move to a new phone`.
   - Copy: `A new phone can bring your records across with a backup file. Save the file on the new
     phone, then open it here.`
   - The `Open backup file` button opens the same existing loader at `/import-export/`.

One honest line sits up front on the question step:

> If the browser cleared this site's data, the only copy left is a backup you saved outside the
> browser.

It does not promise recovery, name a backup that is not there, or blame the keeper.

### The way back

Every view of the panel — the question and all three answer views — carries the same plain button:

> `I'm new — set me up`

Pressing it returns to the first Getting Started screen. It resets the panel's own view and closes
it without saving, wiping, importing or completing setup. A keeper who pressed the door just to see
what it did loses nothing and is not trapped.

### Browser proof

Method: keeper build from this branch, base `/`, served locally and opened through the chat preview
hostname in headless Chromium (Freebuff Preview Playwright). One fresh browser context per width at
**390 × 844** and **1280 × 900**, with the signed-in preview cookies copied in and no existing site
data. This is a fresh first-run workspace, not a clear of a populated workshop and **not a real
phone**.

At both widths:

- First screen showed the `Been here before?` button above the fold at the boxes above.
- Typed `Copper Creek` in the `Name` field, pressed `Been here before?`, saw `Welcome back` with the
  honest line and exactly the three answers.
- Pressed `I'm new — set me up`; the first screen returned and the `Name` field still read
  `Copper Creek`. Setup did not complete.
- Reopened the panel, pressed `I cleared or reset my data by accident`, saw `Your browser's backups`
  and `This browser has no backup to list.` No backup was invented.
- Pressed `I'm new — set me up`, reopened the panel, pressed `I have a backup file`, then
  `Open backup file`; the app moved to `/import-export/` and the main area read
  `Workspace ready. Choose a file or platform to import your records.`
- The same path was not repeated in a populated browser for the phone answer; the render test covers
  that answer and the shared `Open backup file` path.

Screenshots under `docs/agent/state/welcome-back-2026-12-15/`:

- [`390x844-first-screen.png`](./welcome-back-2026-12-15/390x844-first-screen.png) — quiet button
  above the wizard card.
- [`390x844-welcome-back.png`](./welcome-back-2026-12-15/390x844-welcome-back.png) — the calm question
  with the three answers and the way back.
- [`390x844-accident-no-backup.png`](./welcome-back-2026-12-15/390x844-accident-no-backup.png) — the
  honest empty backup state with the backup-file loader and the way back.
- [`1280x900-first-screen.png`](./welcome-back-2026-12-15/1280x900-first-screen.png) — the same first
  screen at desktop width.
- [`1280x900-welcome-back.png`](./welcome-back-2026-12-15/1280x900-welcome-back.png) — the question at
  desktop width.
- [`1280x900-accident-no-backup.png`](./welcome-back-2026-12-15/1280x900-accident-no-backup.png) — the
  empty backup state at desktop width.

### Tests and checks

- **Red-first:** before the implementation, the new focus/order, way-back and loader expectations
  failed **3 of 14** across the two focused files (11 passed). After the fix, the focused run passed
  **20 of 20** tests:
  - `src/components/__tests__/welcomeBack.render.test.tsx` (6): the exact question and honest line,
    a real backup list, an honest empty list, the file answer, the phone answer, and the way back on
    every step.
  - `src/components/__tests__/gettingStarted.render.test.tsx` (14): the existing Getting Started
    behavior plus the button's place above the card, the way back preserving typed input without
    completing setup, and the file answer reaching the import loader.
- Wider focused run for this change: **5 files, 70 tests passed**, adding
  `firstRunDeepLinks.render.test.tsx` (21), `startupHydration.test.ts` (10), and
  `sqliteRestoreAndBootRouting.test.tsx` (19).
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS — 108 chunks, 629 static edges, 0 cycles, largest code chunk 371 KiB
  (`index-CbQ_t9S1.js`), precache 128 entries / 4,368 KiB, boot 25 chunks / 1,212 KiB.
- `npm run verify:bundle-budget`: PASS — both the keeper (base `/`) and dev preview (base `/A3-5/`)
  directions stay under every ceiling; the dev preview static-edge count is under 674.
- `npm run verify:gates`: PASS.
- `npm run verify:audit-budget -- --build`: PASS — all-modules build 137 chunks, 5,307 KiB against
  the derived 5,648 KiB ceiling (340.6 KiB spare). No new chunk was added to the release build; the
  panel rides in the existing Getting Started route chunk.
- `npm run audit:docs -- --check`: PASS.
- `npm run verify:wire` and `npm run verify:wire-index`: run after the wire entry (see landing
  record).

### Room

Keeper build, base `/`, on the merged tree. The entry chunk is `dist/assets/index-CbQ_t9S1.js` at
**379,833 B** (**370.93 KiB**), with **1,095 B room** under the unchanged **380,928 B (372 KiB)**
ceiling. That is the same size as merged `main`'s entry (`379,833 B`).

Cost of this door:

- The panel itself is **0 B** in the entry chunk. It ships in the existing
  `GettingStartedScreen` route chunk, which grew from **14,295 B to 21,382 B** (**+7,087 B**) and
  loads only when the Getting Started screen is already loading.
- Precache stays at **128 entries**; its size grows from **4,361 KiB to 4,368 KiB** (**+7 KiB**).
- Static edges go from **628 to 629** (**+1**), chunk count stays **108**, and the boot closure stays
  **25 chunks / 1,212 KiB**. No ceiling or budget file was changed; both keeper and dev preview pass
  `verify:bundle-budget`.
- The all-modules audit build is **137 chunks** (5,307 KiB against the 5,648 KiB derived ceiling,
  340.6 KiB spare), so the audit-build chunk ceiling is not crossed.

### What waits, and next exact step

- **Phone check OPEN:** real Chrome on Android was not reproduced; the screenshots are headless
  Chromium at 390 × 844 and 1280 × 900 and are not phone proof.
- **Import receipt follow-up OPEN:** not taken in this job, as instructed.
- **Pages deploy:** still red on unrelated screen tests owned by another chat; a new build will not
  reach the deployed preview until that is fixed. No deploy file was touched.
- Next exact step: the merge train lands `fix/welcome-back-door-2026-12-15`; record the landed merge
  on `docs/agent/team/LANDED.md`.

### Files touched

- `src/components/WelcomeBackPanel.tsx`
- `src/components/GettingStartedScreen.tsx`
- `src/app/ports/welcomeBackBackups.ts`, `src/app/ports/README.md`
- `src/components/__tests__/welcomeBack.render.test.tsx`
- `src/components/__tests__/gettingStarted.render.test.tsx`
- `src/components/README.md`
- `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` (generated)
- `docs/agent/state/welcome-back-2026-12-15.md` (this page)
- `docs/agent/state/welcome-back-2026-12-15/*.png` (6 screenshots)
- `docs/agent/findings/STORAGE_CLEARED_DIALOG.md`
- `docs/README.md`
- `docs/agent/team/wire/casey.md`, `docs/agent/team/wire/INDEX.md`

## PART 2 — FOR AI / DEVELOPERS

- **Entry rule kept.** `src/App.tsx` was not edited. The trigger lives in
  `src/components/GettingStartedScreen.tsx` between the intro paragraph and `FIRST_RUN_CLEAR_NOTICE`.
  When open, `welcomeBackOpen` replaces the wizard card with `WelcomeBackPanel`; the first-run state
  and `finish('import')` path are unchanged.
- **Panel.** `src/components/WelcomeBackPanel.tsx` exports `WelcomeBackPanel` and re-exports
  `BrowserBackupSummary`. Its backup summary lives in the new `@app` port
  `src/app/ports/welcomeBackBackups.ts`, which reads the OPFS vault and cold-store indexes directly
  and calls `listRollingSnapshotBackups()` through `./storageProtection`. It never imports a storage
  singleton, never creates a new OPFS chunk, and catches every read to an empty list. A missing or
  unreadable index falls back to naming the `.vault.zip` / `.cold.zip` files without inventing
  counts.
- **Loader path.** `onOpenBackupLoader` is `() => void finish('import')` in
  `GettingStartedScreen`, which calls `onComplete({mode: 'import'})` and `onOpenImport()`. That is
  the existing Import / Export Hub loader at `/import-export/`, not a new import screen.
- **Reversibility.** `WayBack` calls `setView('question')` and `onBackToSetup()`; the parent's
  `closeWelcomeBack` closes the panel and returns focus to the trigger. No store action, no reset
  and no completion runs.
- **Chunking.** The panel is a static import of `GettingStartedScreen`, which is already a lazy
  route chunk. The new port deliberately avoids importing `src/storage/opfsStorage` (which would
  split a new `opfsStorage` chunk and add boot/precache bytes); it reads the two small index JSON
  files instead. Entry size is unchanged at 379,833 B, chunk count stays 108, and the all-modules
  audit build is 137 chunks under its ceiling.
- **Test shape.** `welcomeBack.render.test.tsx` injects `loadBackups` so the list is deterministic
  and no storage is read; `gettingStarted.render.test.tsx` proves DOM order above the card, typed
  name preservation and `onComplete` not called on way back, and `onComplete({mode:'import'})` plus
  `onOpenImport` from the file answer.
- **Open items.** Real Chrome-on-Android is still open; the import receipt follow-up remains open;
  Pages deploy is red on unrelated tests and no deploy file was touched.
