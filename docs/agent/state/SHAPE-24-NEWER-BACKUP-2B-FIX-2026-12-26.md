SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 24 follow-up — newer-schema backup ZIP refused in 2B Import (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** fix the one real gap from the 2026-12-26 shape 24 walk (`docs/agent/findings/SHAPE-24-OLD-BACKUPS-2026-12-26.md`): `SHAPE-24-NEWER-BACKUP-2B-UNREFUSED-1`. `Import from a file` (2B) accepted a backup ZIP written by a newer app version as a generic ZIP bundle and offered `Merge 1 Animal Into This App`. Now it refuses the preview with one plain sentence, shows no merge button for that file, and writes nothing. Small code change plus its test and this page. The PNG case in 2B is left alone for the next job.

**Base and build stamps:** clean `main` on `AskKim/A3-5` at **`71924dd028593fed3960d16b85c53b82b7289f75`**. After build (`npm run build` with the fix in the working tree): keeper build at **`builtAt` `2026-12-26T10:48:53.778Z`**, entry **`assets/index-CR1ZipKj.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `71924dd0`, `dev: false`. Rebuild after the silent-catch reason comment: **`builtAt` `2026-12-26T10:58:35.176Z`**, entry **`assets/index-DcvKW8s7.js`**, `commit` `26e5f8aa`, `dev: false`. Final rebuild after the bundle-budget tag cleanup: **`builtAt` `2026-12-26T11:24:21.372Z`**, entry **`assets/index-KVrRFxGa.js`**, `commit` `3b9b4b2b`, `dev: false`. Walked in headless Chromium 159.0.8154.6 with Playwright at 390 × 844, touch on, mobile on.

## PART 1 — FOR HUMANS

### Before and after

| Place | Before (`assets/index-DptR6SdC.js`, shape 24 walk) | After (`assets/index-CR1ZipKj.js`, `builtAt` `2026-12-26T10:48:53.778Z`) |
| --- | --- | --- |
| `Import from a file` (2B), `shape24-newer-schema.zip` (`_schemaVersion: 7`, this build reads up to v6) | No alert and no schema word. `We matched 38 of 42 columns — map the remaining 1` · `No Name or ID column in README.txt.` · `No new animals will be added: all 1 animals in this file already match animals in this workspace.` · `Merge 1 Animal Into This App` | `"shape24-newer-schema.zip" was written by a newer version of the app (schema v7; this build reads up to v6). Update the app, then open the file again. Nothing in your records were changed.` No `Merge 1 Animal` button. The staged file stays in `Files to import (1)` with the sentence beside it. |

The sentence is the same family as the Backup and Restore doors, which already refused the same file with it. The version ceiling is still `CURRENT_BACKUP_SCHEMA_VERSION` (6); no second constant was added.

### What the keeper now sees in the built app

On build `assets/index-CR1ZipKj.js` (`builtAt` `2026-12-26T10:48:53.778Z`, `commit` `71924dd0`, `dev: false`), a fresh workspace with `Keeper Original` loaded `shape24-files/shape24-newer-schema.zip` into `Import from a file` (2B) at 390 × 844:

- Visible `role="alert"` text: `"shape24-newer-schema.zip" was written by a newer version of the app (schema v7; this build reads up to v6). Update the app, then open the file again. Nothing in your records were changed.`
- `Files to import (1): File #1: shape24-newer-schema.zip (3.4 KB)` followed by that same sentence.
- No `Merge ... Into This App` button; no page button matches `Merge 1 Animal`.
- Herd after the attempt: `1 animal`, `Keeper Original` present. Nothing was written; no console errors.
- The older-schema ZIP `shape24-older-schema.zip` (`_schemaVersion: 2`) still opens the 2B preview as before with no alert and `Merge 1 Animal Into This App`, because the backup refusal itself sends an animal list to `Import from a file in 2B`. That path is unchanged.

### The test

Named test: `SHAPE-24-NEWER-BACKUP-2B-UNREFUSED-1: a newer-schema backup ZIP refuses in the 2B preview and leaves the herd unchanged` in `src/components/__tests__/externalImporterPanel.render.test.tsx`.

- **Before the fix:** the test failed because the preview accepted the newer-schema ZIP: `UniversalPedigreeImporter.parse` returned a preview with `1` animal from `records/animals.csv` instead of throwing (`expect(result?.value).rejects.toThrow(/newer version of the app/)` failed).
- **After the fix:** the test passes. It asserts the exact sentence above, no `Merge 1 Animal` button, no `onCommitImport` call, and the herd count unchanged.

### Checks

- `npx tsc --noEmit` — PASS.
- Touched test file `src/components/__tests__/externalImporterPanel.render.test.tsx` (16 tests, including the named test) — PASS.
- `npm run build` — PASS (final rebuild after the bundle-budget tag cleanup: `assets/index-KVrRFxGa.js`, `builtAt` `2026-12-26T11:24:21.372Z`, `commit` `3b9b4b2b`, `dev: false`).
- `MERGE_INTEGRITY_SINCE=origin/main npm run verify:gates -- --skip-build --skip-extraction` — PASS (28 gates, including `verify:silent-catches`).
- No gate, budget, ceiling, workflow, `AGENTS.md`, deploy file or engine pin changed. `npm run verify:live-docs` was not run.

### Next job this revealed (left alone)

`SHAPE-24-PNG-2B-NO-SENTENCE-1`: a photo (`shape24-not-a-backup.png`) given to `Import from a file` (2B) still shows no alert and no refusal sentence; it shows only `Photos matched 0 No photos in this file`, `View file details and column names (0 tables)`, and `Merge 0 Animals Into This App`. It imports nothing, but it should give a plain sentence. This is a separate row and was not changed here.

## PART 2 — FOR AI / DEVELOPERS

**Code changes (2 files):**

- `src/domain/importers/csvPedigreeImporter.ts`: added `assertNoNewerBackupEntry(entries)` and called it in `parseTablePedigreeFiles` right after `extractVirtualEntries`, before import state or rows are built. For each text entry that starts with `{` and parses to an object, it checks the backup format tag (exact `pedigree-backup` or `pedigree-vault-backup`), reads the stamp with `readDeclaredSchemaVersion` (legacy `version` only when the root is not an envelope), and calls `assertSchemaNotFromFuture(declared, 'backup file')`, which uses the existing `CURRENT_BACKUP_SCHEMA_VERSION` ceiling. A newer stamp throws before any row is read or preview returned; an older stamp (`v2`) passes as before.
- `src/components/external-importer/externalImporterMessages.ts`: `describeExternalImportFailure` now recognizes the thrown `written by a newer version of the app (schema vX; this build reads up to vY)` message at the `parse` stage and returns `"<file>" was written by a newer version of the app (schema vX; this build reads up to vY). Update the app, then open the file again. Nothing in your records were changed.` Other failures keep their existing sentences.

- First preflight failed on `verify:silent-catches` because the new `JSON.parse` catch had no reason comment. Fix: one line inside that catch, `// Absence is the answer: a non-JSON entry is read as text/CSV by the loop below.` No behaviour change; final rebuild is the `assets/index-DcvKW8s7.js` stamp above.
- A Merge Train preflight attempt was quarantined on `verify:bundle-budget`: importing `formatTagMatches` from `src/domain/formatTags.ts` split a new shared chunk, making keeper boot 1217 KiB against 1216 and dev chunks 116 against 115. Fix: keep the same exact tag check inline in `assertNoNewerBackupEntry`, removing that import. Both keeper and dev preview budget checks then passed (keeper 107 chunks / boot 1216 KiB; dev 115 chunks / boot 1219 KiB); no ceiling or budget was changed.

**Test change (1 file):** `src/components/__tests__/externalImporterPanel.render.test.tsx` imports `CURRENT_BACKUP_SCHEMA_VERSION` and `fflate` `zipSync`/`strToU8`, builds a ZIP with `pedigree-backup.json` stamped `CURRENT_BACKUP_SCHEMA_VERSION + 1` and `records/animals.csv`, feeds it to the 2B file input through the real `UniversalPedigreeImporter.parse`, and asserts the exact alert sentence, no merge button, no commit callback, and unchanged herd count. Run before the fix: 1 failed (`Expected promise to reject` but it resolved with a preview). Run after: 1 passed; the whole file passed 16 of 16.

**Verification method.** Focused test run with `npx vitest run src/components/__tests__/externalImporterPanel.render.test.tsx -t "SHAPE-24-NEWER-BACKUP-2B-UNREFUSED-1"` before and after the code changes; then the full test file, `npx tsc --noEmit`, and `npm run build`. For the built check, `dist/` was served with `npx vite preview --host 0.0.0.0 --port 3026`, and a headless Playwright script at 390 × 844 onboarded empty, added `Keeper Original`, fed `shape24-files/shape24-newer-schema.zip` and `shape24-files/shape24-older-schema.zip` to `input[accept=".csv,.tsv,.txt,.json,.zip"]`, and read visible `[role="alert"]`, button labels, and the Herd count. Build stamp from `dist/build.json`: `entry` `assets/index-CR1ZipKj.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-26T10:48:53.778Z`, `commit` `71924dd0`, `dev` false.

**Files not changed:** no other importer, backup door, copy, PNG path, gate, budget, ceiling, workflow, `AGENTS.md`, deploy file or engine pin; the test files from the shape 24 walk remain untracked in `shape24-files/` and are not in this commit.
