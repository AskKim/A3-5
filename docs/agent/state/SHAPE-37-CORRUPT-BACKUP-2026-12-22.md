SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — shape 37: a deliberately corrupted backup is refused cleanly (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-37-CORRUPT-BACKUP-1`, idle shape 37 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A deliberately corrupted backup: one byte cut, then the tail cut. Done when both are refused cleanly and nothing is half imported." Look-only job: no app code, test or ceiling changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `da219dd7868413633512977b8aa503d1724105b9`.
**Keeper build walked:** local `npm run build` (base `/`), entry `assets/index-B7wzlKmp.js`, `builtAt` `2026-12-22T17:21:24.095Z`, `commit` `da219dd7`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4637.60 KiB, served on loopback `http://127.0.0.1:3001/`. The walk ran on commit `da219dd7` before merge `c0fc5f7ba`.
**Browser:** Playwright 1.65.2, headless Chromium 159. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport. Fresh persistent profile per width, seeded through Getting Started with the default sample herd: **293 animals (11 active, 282 archived), 3 breedings, 8 tasks, 1 photo**.
**Backups taken:** real app downloads from the seeded 390 herd: `Timestamped Full Backup (.JSON)` → `pedigree-full-backup-2026-12-22-172525.json` (595,168 B), status `Saved pedigree-full-backup-2026-12-22-172525.json to your browser's Downloads folder (293 animals, 1 embedded photo).`; `Complete Backup (.ZIP)` → `pedigree-archive-2026-12-22-172527.zip` (30,146 B), status `Saved pedigree-archive-2026-12-22-172527.zip to your browser's Downloads folder (293 animals · 1 photo file · 29.4 KB).`
**Screenshots:** `docs/agent/state/SHAPE-37-CORRUPT-BACKUP-2026-12-22/` (11 files).
**Result:** **MET.** All four broken files were refused at once in front of the used 293-animal workspace at both widths. The app showed a plain refusal sentence, opened no Backup check preview, offered no confirm button, wrote nothing to storage, and the counts and existing records stayed as they were.

## PART 1 — FOR HUMANS

### What was cut, and what the app said

Each broken file was picked with `Restore / Replace (.JSON / .ZIP)` in Import / Export → 2A. Full exact alert words are in the table.

| Broken file | What was cut | Exact words shown (same at 390 × 844 and 1280 × 900) | Refused before writing anything? | Anything half written? |
| --- | --- | --- | --- | --- |
| `broken-zip-mid-byte.zip` (30,145 B) | 1 byte cut at the middle (offset 15,073, byte `0x66`) from the real 30,146 B ZIP | `"broken-zip-mid-byte.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` | **Yes.** No Backup check preview, no confirm button. | **No.** |
| `broken-zip-tail.zip` (30,046 B) | Last 100 bytes cut from the real 30,146 B ZIP tail | `"broken-zip-tail.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records were changed.` | **Yes.** No Backup check preview, no confirm button. | **No.** |
| `broken-json-mid-byte.json` (595,167 B) | 1 byte cut at the middle (offset 297,585, the opening `"` of `"breederName"`'s value `"Copper Creek Rabbitry"`) from the real 595,168 B JSON | `"broken-json-mid-byte.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` | **Yes.** No Backup check preview, no confirm button. | **No.** |
| `broken-json-tail.json` (595,068 B) | Last 100 bytes cut from the real 595,168 B JSON tail | `"broken-json-tail.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.` | **Yes.** No Backup check preview, no confirm button. | **No.** |

**A note on the JSON middle cut.** The exact middle byte of the pretty-printed JSON backup (offset 297,584) was a space (`0x20`) between `"breederName":` and its value. Deleting a space leaves valid JSON with the same records, so that is not a corrupted backup. The cut moved to the next non-whitespace byte at offset 297,585, the opening quote of the value, which makes the JSON stop partway and tests the corruption the shape asks for.

### Counts before and after, and the existing records

Before every attempt and after every attempt, at both widths:

- **Import / Export header:** `All Records` `293 animals · 3 breedings`, `1 species · 8 tasks`; `Stored Photos` `1 photo · 313 B`.
- **Herd screen:** `Active (11)`, `Archived (282)` — 293 animals in all. These counts stayed `293 animals · 3 breedings` / `1 species · 8 tasks` / `1 photo · 313 B` and `Active (11)` / `Archived (282)` after each of the eight attempts.
- **Existing records:** the rendered Active and Archived Herd rows had the same SHA-256 before and after every attempt at both widths; the whole workspace on disk was byte-identical too. The three OPFS files (`db/pedigree_master.sqlite`, `backups/vault-index.json`, `backups/monthly-2026-12-…vault.zip`) had the same sizes and SHA-256 hashes before and after every attempt (3 files hashed each time).
- **No console or page errors** appeared in either walk.

### Screenshots

All files are in `docs/agent/state/SHAPE-37-CORRUPT-BACKUP-2026-12-22/`; each broken file has a `-390.webp` and a `-1280.webp`.

| File(s) | Shows |
| --- | --- |
| `baseline-header-390.webp`, `baseline-header-1280.webp` | Used workspace before the attempts: `All Records 293 animals · 3 breedings`, `1 species · 8 tasks`, `Stored Photos 1 photo · 313 B`. |
| `backups-saved-390.webp` | Real Complete Backup (.ZIP) saved confirmation from the seeded herd. |
| `zip-mid-byte-390.webp`, `zip-mid-byte-1280.webp` | Refusal for `broken-zip-mid-byte.zip`. |
| `zip-tail-390.webp`, `zip-tail-1280.webp` | Refusal for `broken-zip-tail.zip`. |
| `json-mid-byte-390.webp`, `json-mid-byte-1280.webp` | Refusal for `broken-json-mid-byte.json`. |
| `json-tail-390.webp`, `json-tail-1280.webp` | Refusal for `broken-json-tail.json`. |

![390 × 844: refused ZIP with one middle byte cut](./SHAPE-37-CORRUPT-BACKUP-2026-12-22/zip-mid-byte-390.webp)

![1280 × 900: refused ZIP with the tail cut](./SHAPE-37-CORRUPT-BACKUP-2026-12-22/zip-tail-1280.webp)

![390 × 844: refused JSON with one middle byte cut](./SHAPE-37-CORRUPT-BACKUP-2026-12-22/json-mid-byte-390.webp)

![1280 × 900: refused JSON with the tail cut](./SHAPE-37-CORRUPT-BACKUP-2026-12-22/json-tail-1280.webp)

### Plain words for the owner

- **A damaged ZIP is stopped before the preview.** Both the one-byte cut and the tail cut show `could not be opened as a backup archive` and say nothing in your records was changed.
- **A damaged JSON is stopped before the preview.** Both cuts show `is only half a backup` and say nothing in your records was changed, with a way out: try that file again or pick another backup.
- **The used workspace did not move.** Counts, rows and the database file stayed exactly the same after all four files at both widths.
- **Only the Restore / Replace door was walked.** The Merge door and the storage-cleared recovery door were not walked in this pass.

## PART 2 — FOR AI / DEVELOPERS

### Method and evidence anchors

- **Build:** `npm run build` on `HEAD` `da219dd7` (fresh `origin/main`), `dist/build.json` entry `assets/index-B7wzlKmp.js`, `builtAt` `2026-12-22T17:21:24.095Z`, `commit` `da219dd7`, `dev: false`.
- **Seeding:** fresh persistent Chromium profile per width; Getting Started default `Explore with a sample herd` → `Finish setup`; waited for the Import/Export hub showing `All Records 293 animals · 3 breedings`, `1 species · 8 tasks`, `1 photo · 313 B`.
- **Backups:** clicked `Timestamped Full Backup (.JSON)` and `Complete Backup (.ZIP)` on the 390 profile; both saved through the browser download event. The 29.4 KB ZIP holds the compressed workspace plus 1 photo file; the JSON is 595,168 B pretty-printed text with 293 animals, 3 breedings, 8 tasks, 1 photo.
- **Broken files (all written to `/tmp/shape37-files/`, none committed):**
  - `broken-zip-mid-byte.zip`: removed `zip[15073]` (`0x66`) from 30,146 B → 30,145 B.
  - `broken-zip-tail.zip`: kept `zip[0..30045]` (removed last 100 B) → 30,046 B.
  - `broken-json-mid-byte.json`: removed `json[297585]` (`0x22`, opening quote of `"breederName"`'s value) from 595,168 B → 595,167 B. The exact midpoint `json[297584]` is `0x20` (a space); a scaffold skipped whitespace so the file is actually corrupted.
  - `broken-json-tail.json`: kept `json[0..595067]` (removed last 100 B) → 595,068 B; removed tail starts `": [],\n  "journalEntries": [], …`.
- **Door and result:** for each file at each width, loaded `/import-export/`, clicked `Restore / Replace (.JSON / .ZIP)`, set the broken file in the file chooser, waited for `#hub-section-imports [role="alert"]`. Every run: `state: "alert"`, `confirmButtons: []`, `feedback: []`, `inspecting: false`, no `[aria-label="Backup check"]` region.
- **Refusal source anchors:** ZIP damaged message `describeDamagedArchiveRefusal` in `src/components/hub/backupSentences.ts:120-127` (`could not open zip archive|corrupted photos/manifest.json|is cut short`); JSON parse failure message `describeUnreadableBackup` in the same file `:154-185` (`stoppedPartway` when text starts with `{` and the cause is a `SyntaxError`); both reach the keeper through `setImportError(describeUnreadableBackup(...))` in `src/components/hub/useHubBackupActions.ts:638`. The inspection never sets `pendingRestoreInspection` on throw, so no preview and no confirm button appear.
- **Before/after proof:** Import/Export header counts parsed from the page at both widths; Herd status options (`Active (11)`, `Archived (282)`) and rendered row-button text SHA-256 compared before and after: 390 active `23b8eb4d…`, archived `8af8c0b9…`; 1280 active `84456a7c…`, archived `8500d8c3…`. OPFS recursive SHA-256 over `db/pedigree_master.sqlite`, `backups/vault-index.json` and the monthly vault ZIP matched before and after every attempt in both profiles. No app console errors or page errors after seeding.
- **Not checked:** the `Merge (.JSON / .ZIP)` door; the Browser Storage Cleared recovery door; encrypted backups; SQLite restores; a one-byte cut inside a JSON string value that leaves JSON syntactically valid; other herd sizes or species. The literal midpoint space deletion of this pretty-printed JSON was noted above and skipped on purpose.
- **Not touched:** no app source, no test, no ceiling, no `prompts/master_system_prompt.md`, no `AskKim/Pedigree` change. Only this state page, its 11 screenshots, the `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt` rows and the `chats` wire entry.

### Checks on the final branch tip

- `npm run rules:load` PASS (receipt written).
- `npm run build` PASS (keeper build walked: entry `assets/index-B7wzlKmp.js`, precache 125 entries / 4637.60 KiB).
- Markdown-only gates: `npm run verify:gates` PASS; `npm run preflight:lint` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS; `npm run verify:landing-tree` PASS; `npm run verify:wire` PASS; `npm run verify:wire-index` PASS; `npm run verify:agent-doc-links` PASS; `npm run audit:docs -- --check` PASS; `git diff --check` PASS.
- Browser walks: 4 broken files × 2 widths = 8/8 refusal checks passed; 0 console/page errors after seeding.
- Full test suite and `verify:coverage`: not run (docs-only change, CI-owned outer gate).

**Next job:** repeat these four broken files through `Merge (.JSON / .ZIP)` and the wiped-storage recovery door, and add a case that cuts one byte inside a JSON string value, to check a structurally valid but altered backup.
