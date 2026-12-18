SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the factory reset, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

**Branch:** `freebuff/b3e8d40e8eb690ad93302099`. Started from `main` at `09c10c17c`.

## PART 1 — FOR HUMANS

Kim asked for a button that is a factory reset for the app, on the Settings page and on the Storage
Stress page, because her A16 has been through the storage stress runs and is unstable. The point is a
genuinely clean app in this browser, not a tidy reset of preferences.

### What the button does

One shared action, two buttons. Both say the same thing in the same words: it deletes everything this
app keeps in this browser, and it cannot be undone. The confirm step offers **Download a backup
first**, then needs the exact typed phrase **ERASE EVERYTHING**. When it finishes it says plainly
**The app is reset.** and opens the first-run screen.

It deletes:

| Store | How |
| --- | --- |
| The workspace database and its IndexedDB fallback | every IndexedDB database on this origin is deleted |
| Photos | they live in the database, so the same delete covers them |
| The cold store, vault backups, rolling backups, internal backups, `/tmp` scratch | every entry in the browser file system root is removed whole |
| Logs and diagnostics | their database, their `localStorage` ring buffer and the session trace |
| Settings, the last-screen memory, the run record and every other `localStorage` / `sessionStorage` key | both areas are emptied |
| The browser caches and the service worker's cached build | every worker is unregistered, then every cache is deleted |

It works on a database that is slow, unstable or refuses to open: it never calls the app's storage
code. It closes the app's own connections first and then deletes the raw stores.

This is **not** the Development screen's factory restore (`restoreFactoryDefaults`), which reloads the
nine starter sample herds and keeps every store. That action is unchanged.

### Where the buttons are

- Settings → the panel at the bottom of Settings, below every section (moved there by `SETTINGS-ERASE-ALL-POSITION-1`; it was under **Device Storage, Photos & Memory**).
- Admin → **Storage Stress** → the panel just under the page title.
- A later placement renders the same component (`FactoryResetPanel`) and gets the same action.

## PART 2 — FOR AI / DEVELOPERS

### Files

| File | Role |
| --- | --- |
| `src/storage/factoryWipe.ts` | The wipe: releases tracked IndexedDB connections and broadcast channels, deletes every database on the origin (`indexedDB.databases()` plus the five known app names, each delete bounded at 10 s and retried once), unregisters workers, deletes all Cache Storage, empties `localStorage` and `sessionStorage` key by key then `clear()`, removes every OPFS root entry (recursive, with a manual fallback). Returns one report; a store that survives lands in `failures`. |
| `src/app/ports/factoryWipe.ts` | The door the screens use, plus `reloadToFirstRun()`: navigates to `import.meta.env.BASE_URL` with no query and no hash, which is the landing path where the first-run wizard lives. |
| `src/components/FactoryResetPanel.tsx` | The shared UI. Wording, the typed phrase from `@domain/developmentGuardrails`, the backup download in the confirm step, the reset sentence, the 1.5 s hold before reload, and a refusal message when the report names a survivor. |
| `src/domain/developmentGuardrails.ts` | One new phrase, `erase_everything: 'ERASE EVERYTHING'`, in the existing list. |
| `src/components/SettingsAndSyncScreen.tsx` | Renders the panel at the bottom of Settings, after the two-column grid and the form. |
| `src/components/StorageStressPage.tsx` | Renders the same panel under the page header. |

### What is proved

- **The wipe test** — `npx vitest run src/storage/__tests__/factoryWipe.test.ts`. It seeds two
  IndexedDB databases, three `localStorage` keys, one `sessionStorage` key and four OPFS folders, runs
  `wipeAppOriginStorage()`, then reads the stores back from outside the report: both databases are
  gone (a fresh open has to upgrade from version 0), storage lengths are 0, the OPFS root is empty.
  The next load is asserted as a real boot: `detectReturningUserWipedStorage()` answers "fresh
  install", `readPriorUseSentinel()` is null, and `useWorkspaceStore` lands on the first-run wizard.
  A second case makes the factory refuse every delete and asserts the report names the survivor
  instead of claiming a reset.
- **The panel test** — `npx vitest run src/components/__tests__/factoryResetPanel.test.tsx`. The
  words, the disabled erase button until the exact phrase, the backup download and its file name, the
  reset sentence followed by exactly one reload, the refusal message with no reset sentence, and a
  placement guard that both screens render `<FactoryResetPanel`.
- **The Storage Stress page render test** — `src/components/__tests__/storageStressPage.render.test.tsx`
  now asserts the button and the heading are on the page.
- **Headless Chromium proof** — `npm run proof:factory-reset` (`scripts/proof-factory-reset-browser.ts`).
  Run on the built `dist/` on 2026-12-14, all seven lines PASS: the app finished setup on the empty
  workspace; a detonation was written (40 local keys, a 2,000-row IndexedDB database, a 2 MiB OPFS
  `/cold` file, one cache entry); it survived a reload; the Settings page's own button and typed phrase
  unlocked; the panel said "The app is reset." and reloaded; the app opened on the first-run heading;
  no detonated marker survived. Service workers are blocked in that context because the harness serves
  `dist/` from a stripped base path; the worker branch is covered by the code and its unit test.

### Budget and gates

`FactoryResetPanel` is imported by two route chunks (Settings and Admin), so Vite puts it in its own
shared chunk and the all-modules audit build counts 138 chunks instead of 137. That is the one cost
of one shared component for two entry points, so `scripts/chunk-budget.json` was re-recorded in the
same commit with `npx tsx scripts/verify-audit-budget.ts --build --write-audit-budget` (138 chunks,
total JavaScript 5164 KiB, well under the 5659 KiB ceiling). `npm run verify:gates` is green on the
tip that carries it.

### What is not proved

- The wipe of the **service worker and its cached build** was not exercised in the browser proof (see
  above). It is the same `clearWorkerAndCaches()` code path the unit test reaches only in jsdom, where
  the APIs do not exist. Kim's own A16 is the real test of that branch.
- The Storage Stress button was not looked at in a browser: Admin is a hidden module, so it needs an
  audit build. The render test proves it is on the page; nobody has seen it drawn.

### Files a reviewer should read first

1. `src/storage/factoryWipe.ts` — the delete order and the report.
2. `src/components/FactoryResetPanel.tsx` — the words and the two-step confirm.
3. `src/storage/__tests__/factoryWipe.test.ts` — what "the stores are empty" means here.

### What is left

- Land through the merge train.
- Kim to run it on the A16 after a stress run, and say whether the reset sentence and the first-run
  screen are what she wants on the phone.
