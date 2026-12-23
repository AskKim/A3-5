SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — new-keeper copy walk and restore-hint pin (NEW-KEEPER-COPY-WALK-1), 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `NEW-KEEPER-COPY-WALK-1`, from shape 19; work order `AskKim/staging` `plans/workorder-new-keeper-copy-walk.yaml` at `687ce6efcf`.
**Source page:** `docs/agent/state/V4-SHAPE-19-CLOSED-WITHOUT-CHECK-2026-12-22.md`.
**Base:** fresh `origin/main` `AskKim/A3-5` `a0c8166c2141808b4ae26bdc95bbe45e75ec881c`.
**Build walked:** keeper build, base `/`, `npm run build` in this chat: entry `assets/index-CzIPmyMx.js`, appVersion `0.1.0-alpha.4`, commit `a0c8166c`, PWA precache 125 entries (4638.49 KiB). The walk ran on commit `a0c8166c` before merge `75370b43c`. No gate, cap, ceiling, chunk budget, boot lock or deploy file changed.
**Chat / branch:** Freebuff chat `25c530b98598e5b1f69350ce`, branch `freebuff/25c530b98598e5b1f69350ce`.

## PART 1 — FOR HUMANS

### Row verdicts

| Row | Verdict | Proof or what still stands |
| --- | --- | --- |
| `NEW-KEEPER-WALK-12-17-1` | **Proof now present.** | Walked the changed copy at 390 × 844 and 1280 × 900 on the keeper build: Add Animal, Edit Animal, the Herd care journal, the breeding form, the kindling form, and the Import / Export hub. No clipped or cut label was found; no old importer name or `Turn on the Economics module` sentence was found. Screenshots: [390](../../screenshots/new-keeper-copy-walk-390.png) and [1280](../../screenshots/new-keeper-copy-walk-1280.png). Two cosmetic wraps at 390 are recorded below; no copy was shortened. |
| `MAIN-RED-AFTER-HUB-1` item 4 | **Proof now present.** | One test in `src/domain/__tests__/keeperSettingsSectionNames.test.ts` pins all six restore hints to the exact words `Settings -> Backup, Install & Shortcuts`: `pins all six restore hints to the exact words Settings -> Backup, Install & Shortcuts`. It failed on the old copy (`Backup, Sync, Install & Shortcuts`) and passes on this base. The six places are still `src/app/pedigreeAppWiring.ts` (1), `src/domain/backupArchive.ts` (4), `src/domain/encryptedExport.ts` (1). |
| `TEN_MINUTES R4` / `KEEPER 7` | **Fixed, marked one way only.** | The sentence `Turn on the Economics module to record a stud / service fee.` is absent from `src/` on this base and from the breeding form at both widths. The fix commit is `5467b1eb8` (`fix(breeding): drop the Economics sentence a keeper cannot act on`). Economics stays hidden in this build. No test pins its absence; that limit is stated in `WALK_FINDINGS.md`. The open `KEEPER 7` row is removed from the open-findings table, so the defect is listed fixed only. |

### What I saw, per screen

One fresh context per width; sample Rabbit workspace loaded from Getting Started. No sideways scroll at either width (`scrollWidth` equalled `innerWidth` on every screen). Console errors: 0 at 390 and 0 at 1280.

- **Add Animal (390 and 1280).** `Add Rabbit` dialog, over the herd after `Keep both`. Read `Animal Name *`, `Ear Number`, `Sex` (`Buck` / `Doe` / `Unknown`), `Herd Status`, `More details (optional) — owner, cost and sale`, weight unit choices `lb + oz (10.5)`, `lb + oz (7#6)`, `lb`, `kg`, `g`, `Parents (Rabbit only)`, `+ Choose photos`, `More details (optional) — genetics, registry numbers and notes`, `Cancel`, `Save Rabbit`. All labels fit whole. At 390 the subtitle `Species: Rabbit · Parents can only be Rabbits in this herd` wraps to two lines and the `More below` cue shows the dialog scrolls; `Cancel` and `Save Rabbit` stay visible.
- **Edit Animal (390 and 1280).** `Edit Cinnamon Hollow Ember`, weight `10.09` with unit select `lb + oz (10.5)`, `More details (optional) — owner, cost and sale`, `Parents`, `Sire (Buck)`, `Dam (Doe)`, `Delete Animal`, `Cancel`, `Save Rabbit`. At 1280 the form fits one screen. At 390 `Weights & Care Journal (0 entries)` and the `Log weight or care` button on the page behind each wrap to two lines but stay whole; nothing is clipped or cut.
- **Herd care journal (390 and 1280).** `Log weight or care` opens the inline form: `Care or weight log entry type`, `Entry date`, `Weight`, placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)`, unit select `lb + oz (10.5)`, `Short note (optional)`, `More details (optional)`, `Cancel`, `Save Entry`. The form is one column at 390 and three columns at 1280; labels stay whole, no clipping.
- **Breeding form (390 and 1280).** `Rabbit Breeding Record`, helper `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.`, `Or type a new name` beside Sire and Dam, `Initial Status` choices `Bred`, `Planned pairing`, `Pregnancy check / confirmed pregnant`, `Schedule tasks`, `Log Rabbit Breeding`. No `Turn on the Economics module` sentence sits under `Initial Status` at either width. The ledger shows `Record births / counts` and `Breeding Certificate`; rows wrap whole at 390 and sit in one row at 1280. No clipped label.
- **Kindling form (390 and 1280).** `Record births / counts` opens `Update Kindling: Copper Creek Crimson Clover × Copper Creek Firestorm`: `Status`, `Kindling date`, `Weaning Date`, `Born (kits)`, `Stillborn (kits)`, `Fostered kits (use + for in, − for out)`, `Weaned (kits)`, `Pregnancy scan confirmed (optional)`, `Add these kits to the herd`, `0 kit records will be added to your herd.`, `Breeding Certificate`, `Cancel`, `Save kindling outcome`. At 1280 everything fits in the dialog. At 390 the fostered-kits label wraps to three lines and its box drops below the other three boxes (no text is clipped or overlapped); the dialog scrolls with the `More below` cue, so the `Breeding Certificate`, `Cancel` and `Save kindling outcome` row sits below the fold until scrolled. No label is cut.
- **Import and Export hub (390 and 1280).** `Import/Export`, `01 · System Backup`, `02 · Imports`, `03 · Exporters`, `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Merge (.JSON / .ZIP)`, `Restore / Replace (.JSON / .ZIP)`, `Import from a file`, `Spreadsheet or backup file`, `Choose files to import`. The old names `External Platform Importer` and `Spreadsheet & JSON Pedigree Importer` are gone. Cards stack to one column at 390 and wrap whole; no clipped or cut label. The keeper Settings screen shows the section `Backup, Install & Shortcuts` (not `Backup, Sync, Install & Shortcuts`), which matches the six restore hints.

### Screenshots

- 390 × 844: [new-keeper-copy-walk-390.png](../../screenshots/new-keeper-copy-walk-390.png)
- 1280 × 900: [new-keeper-copy-walk-1280.png](../../screenshots/new-keeper-copy-walk-1280.png)

## PART 2 — FOR AI / DEVELOPERS

**Walk method.** `npm run build` on fresh `origin/main` `a0c8166c2`; `dist/` copied to `/tmp/serve`; served on `127.0.0.1:3008`; headless Chromium through Playwright 1.65 with the private browser libs. Widths 390 × 844 (touch, `isMobile`) and 1280 × 900, one fresh context per width, sample Rabbit workspace seeded through Getting Started. An overflow scan over rendered text elements found 0 clipped non-`sr-only` elements at both widths; every screen had `scrollWidth === innerWidth`. Both screenshots are the full Import / Export hub at each width; the other screens were audited and viewed in scratch screenshots under `/tmp` (removed after the run).

**Test added.** `src/domain/__tests__/keeperSettingsSectionNames.test.ts` — `pins all six restore hints to the exact words Settings -> Backup, Install & Shortcuts`. It reads the three source files and requires 1 / 4 / 1 occurrences of `Settings -> Backup, Install & Shortcuts` (six total) and no `Backup, Sync, Install & Shortcuts` in them. Old `main` before `MAIN-RED-AFTER-HUB-1` had `Backup, Sync, Install & Shortcuts`, so this test fails on that copy; it passes on this base. No other test was changed.

**Contradiction removed.** `docs/agent/reports/WALK_FINDINGS.md`: removed the `KEEPER 7` row from the open-findings table; the fixed `TEN_MINUTES R4` row now says the sentence is absent from `src/` and the walked breeding form on fresh `main` `a0c8166c2`, names commit `5467b1eb8`, and states that no test pins its absence. Every other row's words are unchanged.

**Checks.** `npm run verify:gates` PASS; `npm run build` PASS (keeper build, base `/`, entry `assets/index-CzIPmyMx.js`, precache 125 entries / 4638.49 KiB); focused test PASS; `npm run verify:landing-tree` PASS. No gate, cap, ceiling, chunk budget, boot lock or deploy file changed. No keeper-facing text was shortened.
