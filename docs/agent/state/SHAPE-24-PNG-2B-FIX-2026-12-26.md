SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 24 follow-up — unreadable file refused in 2B Import (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** fix the secondary row from the 2026-12-26 shape 24 walk (`docs/agent/findings/SHAPE-24-OLD-BACKUPS-2026-12-26.md`): `SHAPE-24-PNG-2B-NO-SENTENCE-1`. A PNG photo given to `Import from a file` (2B) reached the preview as a silent zero-row file and showed only `Merge 0 Animals Into This App`. Now the 2B preview refuses any file that reaches the end with no importable records and no existing warning, shows one plain sentence, shows no merge button, and writes nothing. Small code change plus its test and this page.

**Base and build stamps:** clean `main` on `AskKim/A3-5` at **`7dd8782498e9abb9e6e4684548d8503549aad156`**. Build (`npm run build` with the fix in the working tree): keeper build at **`builtAt` `2026-12-26T11:36:26.517Z`**, entry **`assets/index-CXUmdTcI.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `7dd87824`, `dev: false`.

## PART 1 — FOR HUMANS

### Before and after

| Place | Before (`main` `7dd87824`) | After (`assets/index-CXUmdTcI.js`, `builtAt` `2026-12-26T11:36:26.517Z`) |
| --- | --- | --- |
| `Import from a file` (2B), `shape24-not-a-backup.png` | No alert and no sentence. `Photos matched 0` · `View file details and column names (0 tables)` · `Merge 0 Animals Into This App` | `"shape24-not-a-backup.png" is not a table, JSON pedigree or CSV, so Import from a file cannot import it. Nothing in your records were changed. Pick a CSV, TSV, JSON or ZIP file instead.` No `Merge` button. |

The refusal uses the same parse-error path as the newer-version backup refusal: the parser throws before a preview is returned, the panel shows no preview and no merge button, and `describeExternalImportFailure` turns the refusal into the plain sentence above. The guard is not tied to PNG: it fires for every file that ends with zero importable animals, photos, or side records and no warning (all standalone images and empty archives).

### The test

Named test: `SHAPE-24-PNG-2B-NO-SENTENCE-1: a PNG given to the 2B preview refuses with a plain sentence and leaves the herd unchanged` in `src/components/__tests__/externalImporterPanel.render.test.tsx`.

- **Before the fix:** the test failed because the preview accepted the PNG: `UniversalPedigreeImporter.parse` resolved a zero-animal preview instead of throwing (`expect(result?.value).rejects.toThrow(/Not a table, JSON pedigree or CSV/)` failed).
- **After the fix:** the test passes. It asserts the exact sentence above, no `Merge` button, no `onCommitImport` call, and the herd count unchanged.

### Checks

- `npx tsc --noEmit` — PASS.
- Touched test file `src/components/__tests__/externalImporterPanel.render.test.tsx` (17 tests, including the named test) — PASS.
- `npm run build` — PASS (`assets/index-CXUmdTcI.js`, `builtAt` `2026-12-26T11:36:26.517Z`, `commit` `7dd87824`, `dev: false`).
- `verify:audit-budget -- --build` and `verify:bundle-budget -- --reuse-keeper-dist` — PASS (keeper 107 chunks / boot 1216 KiB; dev preview 115 chunks / boot 1219 KiB).
- Other existing 2B reader tests checked: 12 files / 149 tests — PASS, including the existing specific warnings for PDF, Excel, empty files, header-only files, broken rows, and the newer-version backup refusal. No gate, budget, ceiling, workflow, `AGENTS.md`, deploy file or engine pin changed. `npm run verify:live-docs` was not run.

### Next job this revealed

None. Files that already carry a specific skip warning (PDF, Excel, empty or header-only CSV, broken row, and similar) keep that existing warning and preview unchanged.

## PART 2 — FOR AI / DEVELOPERS

**Code changes (2 files):**

- `src/domain/importers/csvPedigreeImporter.ts`: after `buildPedigreeImportPreview` and optional `stagedPhotos` attachment, `parseTablePedigreeFiles` now builds `finalPreview` and throws `new Error('Not a table, JSON pedigree or CSV file')` when it has no animals, staged photos, breedings, care logs, cages, tasks, and no warnings. Files that already produce an actionable warning keep their existing preview explanation, so the PDF/Excel/scanner and malformed-CSV sentences are unchanged.
- `src/components/external-importer/externalImporterMessages.ts`: `describeExternalImportFailure` recognizes that parse-stage error and returns `"<file>" is not a table, JSON pedigree or CSV, so Import from a file cannot import it. Nothing in your records were changed. Pick a CSV, TSV, JSON or ZIP file instead.`

**Test change (1 file):** `src/components/__tests__/externalImporterPanel.render.test.tsx` adds the named test with PNG magic bytes and real `UniversalPedigreeImporter.parse` through the panel's parse mock. Before the fix it failed with the resolved zero-animal preview; after the fix it passed. The whole file passed 17 of 17.

**Files not changed:** no other importer, backup door, copy, gate, budget, ceiling, workflow, `AGENTS.md`, deploy file or engine pin; the test files from the shape 24 walk remain untracked in `shape24-files/` and are not in this commit.
