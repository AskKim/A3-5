SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# One record end to end — Copper Creek Firestorm (NZR-201), 2026-12-18

**Last-Edited Timestamp:** 2026-12-18
**Job:** idle look, shape 11 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` (one record followed end
to end across every screen that shows it)
**Build walked:** `npm run build -- --base=/` on fresh `origin/main` tip `8a644844e`; production
keeper build, entry `assets/index-BOtNzbAy.js` (sha256 prefix `79e87639cbf7`), served from a fresh
copy of `dist/` and walked in the cloud browser at 390 × 844.

## PART 1 — FOR HUMANS

I picked one seeded sample rabbit — **Copper Creek Firestorm, NZR-201**, a New Zealand Red buck — and
followed it from Herd to its animal record, Edit Animal, the weight form, Bench, breeding records,
Tasks, Memo, Pedigree, and the print/export previews. The stored record was read from the app's own
persisted rolling snapshot (293 animals, 3 breedings, 7 chores, saved by the app when the sample
workspace was seeded) and checked against the build's seed source.

**The nine requested fields agree wherever they are shown:** name, sex, ear ID, birth date, weight,
status, breed, sire and dam all match the stored record on every screen that shows them. The five
seams below are other fields that disagree between screens and the stored record; the worst first.

| Rank | Severity | Screen(s) | Field | What the screen shows | What the record holds | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **High** | Animal record, Pedigree page, Breeding ledger | Kits / Firestorm's breeding records | Animal record: `Recorded Kits (3): Copper Creek Blaze (NZR-302) · Copper Creek Rabbitry Ember Cross (NZR-405) · Copper Creek Ruby Rose (NZR-301)`. Pedigree page: `Kit (3): ♂ Copper Creek Blaze (NZR-302) ♀ Copper Creek Rabbitry Ember Cross (NZR-405) ♀ Copper Creek Ruby Rose (NZR-301)`. Breeding page: `Rabbit Breeding & Kindling Ledger (3)` lists only two pairings with Firestorm, both with `Copper Creek Crimson Clover`; the completed litter says `2 kits in the herd` and `2 kit records already in the herd`. No `Firestorm × Tansy` pairing is listed. | `seed-rabbit-sire` is the sire of three animals: `NZR-301` Ruby Rose and `NZR-302` Blaze (dam `NZR-202` Crimson Clover), and `NZR-405` Ember Cross (dam `seed-rabbit-alt-dam` = `Copper Creek Rabbitry Tansy`, `NZR-404`). The workspace has 3 breeding records: two with Firestorm as sire (both with Crimson Clover) and one with Ember Cross as dam. There is no breeding record for Ember Cross's parents. | deterministic |
| 2 | **Medium** | Animal record → Show Honors, GC Progress & E-Leg Certificates; Pedigree preview | Show legs / GC progress | `Show Legs / GC`: `3 legs`, `GC-NZR-201`; `Grand Champion GC-NZR-201 (3 legs)`; `Shows: 2 · Awards: BOB · BOV`; `100% toward 3-leg GC`. The only judged show row shows `1st`, `BOB`, `BOV`, `+1 leg`; the other listed show (`Jan 5, 2027`) has no result. The pedigree preview prints `Legs / GC: GC-NZR-201 · 3 legs` and `Show Wins: BOB · BOV`. | `legsCount: 3`, `grandChampionNumber: GC-NZR-201`. Stored shows: `2026-11-27` has one Firestorm result with `legsEarned: 1`; `2027-01-05` has `results: []`. Firestorm's care log has `showLegEarned: false`. The recorded show results sum to 1 leg, not 3. | deterministic |
| 3 | **Medium** | Breeding → `Breeding Cert` preview; animal record; Edit Animal | Owner | Sire card on the Breeding Certificate: `Owner: The Free Pedigree Project` (the dam card prints the same). Animal record: `Owner: My Workspace`; Edit Animal's Owner field: `My Workspace`. | Firestorm's `ownerName` is `My Workspace` (dam Crimson Clover's too). `cleanCertificateName` in `src/domain/alternativeCertificates.ts:46,54,295,299` treats `My Workspace` as the onboarding placeholder and substitutes `The Free Pedigree Project`, so the certificate prints a different owner than the stored record. | deterministic |
| 4 | **Low** | Pedigree page → subject/ancestor card | Breed | Card line: `NZR-201 · Red · 10 lb 4 oz`; the breed name does not appear on the card. Herd, animal record, Edit Animal and Bench show `New Zealand Red` or `New Zealand · Red`. | `breed: New Zealand`, `variety: Red` (the card shows only the variety `Red`, omitting the breed). | single |
| 5 | **Low** | Breeding → `Breeding Cert` preview | Record ID | Certificate header: `Record ID: Sample record`. | The stored pairing ID is `seed-rabbit-breeding-active` (a seeded sample ID); the certificate replaces the real record ID with the sample label. | single |

**Severity rule used:** the walk convention in `docs/agent/reports/WALK_FINDINGS.md` — **High**: a
keeper is misled about records, or a live screen is a dead end; **Medium**: extra taps, or a sentence
or a layout that reads wrong; **Low**: cosmetic or wordy. The three requested fields that are not in
the nine-field list (kits/litters, show legs/GC, owner) are included because the shape says every
seam where two screens disagree about a field must be named.

### Fields that agree (no seam)

| Field | Stored record | Screens that show it |
| --- | --- | --- |
| Name | `Copper Creek Firestorm` | Herd row; animal record (`Copper Creek Firestorm`); Edit Animal name field; Bench queue and working panel; Breeding sire picker and ledger rows; Tasks titles; Pedigree subject and card; `.HTM / PDF` and Birth Cert previews. |
| Sex | `Male` (rendered as `Buck`) | Herd row `Buck`; animal record `Buck`; Edit Animal selected `Buck`; Bench `Buck`; Pedigree `Buck`; pedigree preview `Sex: Buck`; Birth Cert `Sex: Buck`. |
| ID / ear number | `NZR-201` | Herd row `NZR-201`; animal record header `NZR-201`; Edit Animal `NZR-201`; Bench `NZR-201`; Breeding sire picker and ledger note `NZR-201 × NZR-202`; Pedigree `Copper Creek Firestorm (NZR-201)` and card; previews `Tattoo / ID: NZR-201` / `Identification / Ear ID: NZR-201`. Tasks name Firestorm without an ID. |
| Birth date | `2025-07-26` | Animal record `DOB Jul 26, 2025`; Edit Animal `07` / `26` / `2025`; pedigree preview `DOB: Jul 26, 2025`; Birth Cert `Jul 26, 2025`. Herd and Bench do not show a birth date. |
| Weight | `weightGrams: 4650` (care log also `4650`) | Herd row `10 lb 4 oz`; animal record `10 lb 4 oz`; Edit Animal `10.04` with unit `Pounds & Oz`; Bench queue and working panel `10 lb 4 oz`; Pedigree card `10 lb 4 oz`; pedigree preview `Weight: 10 lb 4 oz`; Birth Cert `Recorded Weight 10 lb 4 oz`. |
| Status | `status: Active`, `archived: false` | Herd row `Active`; animal record header `NZR-201 · Rabbit · Active`; Edit Animal `Active`; Bench `Active`. |
| Breed | `breed: New Zealand`, `variety: Red` | Herd row `New Zealand Red`; animal record `Buck · New Zealand Red`; Edit Animal shows `Breed: New Zealand` and `Variety / Color: Red`; Bench `New Zealand · Red`; pedigree preview and Birth Cert `Breed & Variety: New Zealand Red` / `Breed & Coat Variety: New Zealand · Red`; Birth Cert prose says `a Red New Zealand (Buck)` (word order only). Pedigree card is finding 4. |
| Sire | `sireId: seed-rabbit-pgs` = `Copper Creek Red Baron`, `NZR-101`, `Retired`, archived | Animal record `Sire (Buck) Copper Creek Red Baron (NZR-101) [Archived]`; Edit Animal parent `Copper Creek Red Baron (NZR-101) Archived`; pedigree preview Gen 1 sire `Copper Creek Red Baron` / `ID: NZR-101`; Birth Cert `Father (Buck) Copper Creek Red Baron (Red)`. |
| Dam | `damId: seed-rabbit-pgd` = `Autumn Briar Scarlet`, `NZR-102`, `Retired`, archived | Animal record `Dam (Doe) Autumn Briar Scarlet (NZR-102) [Archived]`; Edit Animal parent `Autumn Briar Scarlet (NZR-102) Archived`; pedigree preview Gen 1 dam `Autumn Briar Scarlet` / `ID: NZR-102`; Birth Cert `Mother (Doe) Autumn Briar Scarlet (Red)`. |

### Other screens walked

- **Weight:** the animal record's `Log Weight / Care` button opens an inline `Weight Check` form
  (entry date defaults to `2026-12-18`, weight field empty, no existing value shown); the existing
  care entry reads `Pre-Show Weight Check` / `10 lb 4 oz` / `Nov 29, 2026`, matching the stored care
  log. There is no separate `/weight/` route in this keeper build.
- **Bench:** Firestorm is `#4 of 11` in the queue; the working panel shows `Copper Creek Firestorm`,
  `NZR-201`, `Buck`, `Active`, `New Zealand · Red`, `Current: 10 lb 4 oz`, `Body Condition Score
  Latest: None`, `Last: Never logged` for nail trim. Counts match the stored record and no weight
  value is edited.
- **Breeding records:** 3 pairings shown; two name Firestorm, both with Crimson Clover (one `Bred`,
  one `Weaned` with `2 kits in the herd`); the third has Ember Cross as dam, not Firestorm as sire.
  Finding 1 is the missing Firestorm × Tansy pairing for Ember Cross.
- **Tasks:** `Tasks — Rabbit` shows `5 open · 2 done`. The open list has three titles containing
  `(× Copper Creek Firestorm)` and the Done tab has two completed titles containing
  `(× Copper Creek Firestorm)`; all match the stored task titles. Firestorm is named in the title,
  not as the linked animal (the chores link to Crimson Clover).
- **Memo:** `Rabbit Memo Pad` holds only the species-level sample note (`Sample Rabbit notes.` plus
  three bullets); it shows no Firestorm field and is not a record screen for this animal.
- **Print/export previews:** `Formal Pedigree (.HTM / PDF)` (`Formal Certificate`, `Classic Full
  Tree`, `36%`), `Pet Birth Certificate`, and `Breeding Certificate` were opened and read from
  their preview iframes. The Import / Export Hub summary reads `293 animals · 3 breedings`,
  `1 species · 7 chores`, matching the stored snapshot. The Herd Records Spreadsheet download
  started as `pedigree-rabbit-export-2026-12-18.csv`, but its file contents were not read here.

## PART 2 — FOR AI / DEVELOPERS

- **Build and method:** `npm run build -- --base=/` exit 0 on `8a644844e`; `dist/` copied to
  `/tmp/serve`; `python3 -m http.server 3023 --directory /tmp/serve --bind 0.0.0.0`; chat preview
  hostname answered 200; cloud browser tab at 390 × 844 (`innerWidth` 390). Fresh Getting Started
  seeded the Rabbit sample once (no second seed). Service-worker and worker-cache checks were not
  triggered after seeding; the page entry chunk was compared with
  `node scripts/check-bundle-hash.mjs /tmp/serve`: `entry assets/index-BOtNzbAy.js sha256
  79e87639cbf7`.
- **Stored record source:** read-only `indexedDB.open('pedigree_rolling_backups')` →
  `snapshots` → latest snapshot `savedAtIso: 2026-12-19T03:43:50.925Z`, 293 animals, 3 breedings,
  7 tasks; the Firestorm record has `id: seed-rabbit-sire`, `name: Copper Creek Firestorm`,
  `tattoo: NZR-201`, `breed: New Zealand`, `variety: Red`, `sex: Male`, `status: Active`,
  `archived: false`, `birthDateIso: 2025-07-26`, `weightGrams: 4650`, `sireId: seed-rabbit-pgs`,
  `damId: seed-rabbit-pgd`, `registrationNumber: REG-NZR-9201`,
  `grandChampionNumber: GC-NZR-201`, `legsCount: 3`, `breederName: Copper Creek Rabbitry`,
  `ownerName: My Workspace`, `notes: Primary herd buck with rich coat and balanced shoulders.`
  Sire is `Copper Creek Red Baron` (`NZR-101`, `Retired`, `archived: true`); dam is
  `Autumn Briar Scarlet` (`NZR-102`, `Retired`, `archived: true`). Offspring with
  `sireId: seed-rabbit-sire`: `Ruby Rose` (`NZR-301`), `Blaze` (`NZR-302`), `Ember Cross`
  (`NZR-405`, dam `seed-rabbit-alt-dam` = `Copper Creek Rabbitry Tansy`, `NZR-404`). Stored
  breedings: `seed-rabbit-breeding-active` and `seed-rabbit-litter-completed` (both Firestorm ×
  Crimson Clover), plus `seed-rabbit-litter-born` (Regent × Ember Cross). Stored Firestorm care log:
  `seed-rabbit-care-8` (`2026-11-29`, `Weight Check`, `Pre-Show Weight Check`, `weightGrams: 4650`,
  `showLegEarned: false`). Stored shows: `2026-11-27` result `legsEarned: 1`, `2027-01-05`
  `results: []`. The seed source `src/domain/sampleData.ts` matches these values and the missing
  breeding row (`crossFemale` uses `sireId` but no pairing is appended).
- **Check marks:** `deterministic` = value follows from the stored snapshot plus the build source
  and was re-read from the stored record; `second-run` = re-observed after a full reload in the
  same seeded workspace; `single` = seen once in this walk. A second 390 × 844 pass after a full
  reload re-read Herd, the animal record, Edit Animal and the Breeding page and repeated findings
  1 and 2 and the agreeing field rows; findings 4 and 5 were read once.
- **Counts:** 5 seams (1 High, 2 Medium, 2 Low); the nine requested fields have 0 disagreements.
- **Source anchors:** `src/domain/alternativeCertificates.ts:46,54,295,299` (owner placeholder
  fallback); `src/domain/sampleData.ts` (Firestorm, Ember Cross and breeding seed rows);
  `src/components/herd/AnimalProfileView.tsx:923` (Recorded Kits strip);
  `src/components/pedigree/PedigreeOffspringStrip.tsx:45` (Kit strip).

### Checks

- `node scripts/check-bundle-hash.mjs /tmp/serve` — `entry assets/index-BOtNzbAy.js sha256 79e87639cbf7`;
  browser script element matched the same `assets/index-BOtNzbAy.js`.
- Local server `http://127.0.0.1:3023/herd/` — `200`.
- Docs checks after writing this page, README rows and wire entry: `npm run audit:docs -- --check`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:agent-doc-links`,
  `npm run verify:landing-tree`, `npm run verify:gates`, `git diff --check`.

### Limits

- One seeded Rabbit sample workspace in the cloud browser, one animal followed; other animals,
  other species and the hidden modules were not walked.
- The stored record was read from the app's persisted rolling snapshot mirror, not by opening the
  SQLite OPFS file directly; the UI and seed source agree with it.
- The Herd Records Spreadsheet download started but its CSV contents were not read.
- A real phone, screen reader, offline state and pixel-level print layout were not checked.

## Housekeeping

- **Removed:** `/tmp/serve` (temporary copy of `dist/`); `/tmp/walk-server.log`; the local static
  server process started for the walk; the temporary browser tab/session data stayed in the cloud
  browser profile only; no scratch or test data was written to the repo.
- **Kept:** the chat branch, this state page, its rows in `docs/README.md` and
  `docs/agent/README.md`, and the wire entry; the `dist/` build remains as normal ignored build
  output, not a tracked file.
- **Why:** only the durable docs record stays tracked; the seeded workspace was a throwaway browser
  sample and was not exported or copied into the repo. No plan claim was taken, no temp branch or
  worktree was created, and no kept file, live repo, workflow, gate, ceiling, budget or prompt was
  touched.
