SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Module seams, 2026-12-16: one rabbit followed end to end

**Last-Edited Timestamp:** 2026-12-16

**Job:** idle-work job 11 (Tier A, look and record only; no code, copy or data changed).

**Follow-up 2026-12-16:** `SEAM-11-1` and `SEAM-11-2` are **fixed** in commit `e711e53bc`
(branch `walk/module-seams-2026-12-16`), with `45f438012` grouping `grandChampionLabel` in
`domain-foundations` so the one GC helper adds no static edge or boot chunk; the other seven
seams stay as recorded here.

## PART 1 — FOR HUMANS

### The short answer

I picked one record on the Rabbit sample herd, **Copper Creek Firestorm (NZR-201)**, and followed
every field it carries through Herd → the record and its Edit form → Breeding → Weights and care
journal → Tasks → Shows and E-Legs → Reports → Export/CSV → Pedigree. Firestorm has parents, is the
sire of a Bred pairing and a Weaned litter, has a weight check, is entered in two shows with one
placed result, and has three recorded kits.

**Eight seams disagree** about a field on this one animal (plus one label-only seam for the
tattoo/tag name). The worst three:

1. **Legs and the Grand Championship disagree by module (`SEAM-11-1`).** The Shows screen shows
   only `+1 Leg` for Firestorm under its Nov 25, 2026 result (`1st`, `BOB`, `BOV`) and badges that
   show card `2 Legs` (both animals' result legs added together). The animal record, E-Legs, Edit
   and CSV all say `3`: record `Show Legs / GC` `3`, pill `Grand Champion #GC-NZR-201 (3 legs)`,
   `100% toward 3-leg GC`; E-Legs `3/3 legs`; Edit `Show Legs Won` `3`; CSV `Show_Legs` `3`. The
   Pedigree says `Show Honors: GC #NZR-201 · BOB · BOV` with no leg count at all. One rabbit, three
   numbers a keeper can read as “legs”: `+1`, `2`, `3`. This is the same rule already open in the
   owner register (`Settle the leg count rule and the double count between Show Results and
   E-Legs`, `src/domain/humanAttentionRegister.ts:440`).
2. **The Grand Champion number prints two ways on the same card (`SEAM-11-2`).** The record card
   `Registration / GC` prints the stored `REG-NZR-9201 · GC-NZR-201`, and the very next card,
   `Show Legs / GC`, prints `GC #NZR-201`. The Show Honors pill and E-Legs print
   `Grand Champion #GC-NZR-201 (3 legs)`; Edit, Reports ID Cross-Reference, Reports ID Tags and
   CSV print `GC-NZR-201`; Pedigree prints `Show Honors: GC #NZR-201` in the banner and
   `GC: NZR-201` in the chart header. Two values for one field on one screen (`GC-NZR-201` and
   `GC #NZR-201`); the short label drops the `GC-` prefix and uses the tattoo, so it would drift
   further if the stored number were not `GC-` + tattoo.
3. **Breed and variety are one string on Herd and the record header and two fields everywhere else
   (`SEAM-11-3`).** Herd row and record header print `New Zealand Red`; Edit has `Breed` =
   `New Zealand` and `Variety / Color` = `Red`; the Reports roster has `Breed` = `New Zealand` and
   `Variety` = `Red`; ID Cross-Reference and ID Tags print `Breed & Variety` = `New Zealand · Red`;
   CSV has `Breed` = `New Zealand` and `Variety` = `Red`; Pedigree cards show only `Red` and drop
   the breed. On the same Herd list, the crossbred `Copper Creek Rabbitry Ember Cross` row prints
   `New Zealand × Californian Red`, which can be read as a breed called “New Zealand × Californian
   Red” instead of breed `New Zealand × Californian` plus variety `Red`.

The other seams, lower down: Edit weight is `10.25` beside unit `lbs / oz` while every read-only
screen prints `10 lb 4 oz` (`SEAM-11-4`); a breeding row names the pair `Dam × Sire` in its title
and `Sire × Dam` in the note under it (`SEAM-11-5`); the record marks Firestorm's sire and dam
`[Archived]` while Reports and CSV call them `Status Retired` (`SEAM-11-6`); the cage field has
six labels and is hidden on the record in the keeper build while CSV still exports
`Cage_Location` (`SEAM-11-7`); dates show three formats (`SEAM-11-8`); and the ear tattoo is named
`Ear Tattoo / Tag ID`, `Ear Tattoo / ID` and `Tattoo_ID` (`SEAM-11-9`).

### Build stamp beside the table

| Item | Value |
| --- | --- |
| Fresh `origin/main` | `d4e760e19` (short `d4e760e1`) |
| Walk build (audit) | `dist/build.json`: entry `assets/index-CEBDjok1.js`, `appVersion 0.1.0-alpha.3`, `builtAt 2026-12-16T10:37:32.382Z`, `commit d4e760e1`, `dev: false`; `dist/hidden-omitted.json` `auditBuild: true`, `omitted: []`, `stubs: []` |
| Build command | `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 PEDIGREE_HIDDEN_AUDIT=1 npx vite build` (exit 0) |
| Live preview checked first | `https://askkim.github.io/A3-5/` served `build.json` entry `assets/index-BIkf6OoB.js`, commit `17cf3c13`, `builtAt 2026-12-16T09:41:51.499Z`, `dev: false`. I ran first-run setup there (Farm → Rabbit → **Use sample herd** → `Finish setup`), which loaded `Workspace ready — sample herds loaded for Rabbit.` / `Sample data: 327 records across 1 species` / `293 sample animals`. The keeper build hides Shows, E-Legs, Reports and Cages (`MODULE_STATUS` in `src/app/moduleHiderIds.ts`), so the seam walk uses the audit build of fresh `d4e760e19` with browser-local overrides `shows`, `e-legs`, `reports`, `economics`, `admin`, `cages`, `calendar`, `growth`, `feed`, `genetics`, `journal`, `wool` = `active` |
| Browser / widths | Chat Cloud browser tab, Playwright Chromium, fresh profile, service worker blocked; 390 × 844 and 1280 × 900 |
| Workspace / animal | Fresh empty `My Workspace`, Rabbit only, **Use sample herd** → `293 animals · 3 breedings · 1 species · 7 chores`, `329 records` sample / `327 saved records`; record walked: **Copper Creek Firestorm**, tattoo **NZR-201**, Rabbit, Buck, Active, New Zealand / Red, DOB `Jul 24, 2025`, `10 lb 4 oz`, `REG-NZR-9201`, `GC-NZR-201`, `Hutch R-05`, 3 legs, 2 shows, 1 weight check, 3 recorded kits |
| Screenshots | 34 PNGs in [`docs/agent/state/module-seams-2026-12-16/`](../state/module-seams-2026-12-16/) |

### Field table — every screen that shows the field

“Agree” means the value agrees across screens. A different label with the same value is written
out and called a label difference; a seam with a different value or a different parser-readable
format is called out by id. Widths are shown in brackets where a screen was captured at one width
only.

| Field | Screen → value shown (label used) | Verdict |
| --- | --- | --- |
| **Name** | Herd row: `Copper Creek Firestorm` (no label); Record: `Copper Creek Firestorm` (heading); Edit: `Copper Creek Firestorm` (`Animal Name *`); Reports Roster: `Copper Creek Firestorm` (`Name`); Reports ID Cross-Reference: `Copper Creek Firestorm` (`Name`); Reports ID Tags & Housing Labels: `Copper Creek Firestorm` (`Name`); Reports Weight Gain: `Copper Creek Firestorm` (`Name`); Reports Breeding History: `Copper Creek Firestorm (NZR-201)` inside `Male`; Shows: `Copper Creek Firestorm (NZR-201)`; E-Legs: `Copper Creek Firestorm`; Pedigree selector: `Copper Creek Firestorm (NZR-201) — Buck`; Pedigree card: `Copper Creek Firestorm`; CSV: `Name` = `Copper Creek Firestorm`; Tasks: `Copper Creek Firestorm` inside `(× Copper Creek Firestorm)` | Agree on value |
| **Tag / tattoo / ear ID** | Herd row: `NZR-201`; Record header: `NZR-201 · Rabbit · Active · Hutch R-05`; Edit: `NZR-201` (`Ear Tattoo / Tag ID`); Reports Roster: `NZR-201` (`Ear Tattoo / ID`); Reports ID Cross-Reference: `NZR-201` (`Ear Tattoo / ID`); Reports ID Tags & Housing Labels: `NZR-201` (`Ear Tattoo / ID`); Reports Weight Gain: `NZR-201` (`Ear Tattoo / ID`); Reports Breeding History: `(NZR-201)` after the name; Shows: `(NZR-201)` after the name; E-Legs: `NZR-201`; Pedigree selector: `(NZR-201)`; Pedigree card: `NZR-201`; Pedigree chart header: `GC: NZR-201`; CSV: `Tattoo_ID` = `NZR-201`; Breeding ledger note: `NZR-201 × NZR-202`; Task titles: `(× Copper Creek Firestorm)` (name only) | Agree on value; **label seam `SEAM-11-9`** |
| **Breed** | Herd row: `New Zealand Red` (merged with variety); Record header: `New Zealand Red` (merged); Edit: `New Zealand` (`Breed`); Reports Roster: `New Zealand` (`Breed`); Reports ID Cross-Reference: `New Zealand · Red` (`Breed & Variety`); Reports ID Tags: `New Zealand · Red` (`Breed & Variety`); Pairing Comparison: `NZR-201 · New Zealand` (`Red` on next line; `Same breed (New Zealand)`); Pedigree card: omitted (shows `Red` only); CSV: `Breed` = `New Zealand`; Breeding History: not shown | **Disagree — `SEAM-11-3`** |
| **Variety / colour** | Herd row: `New Zealand Red` (merged with breed); Record header: `New Zealand Red` (merged); Edit: `Red` (`Variety / Color`); Reports Roster: `Red` (`Variety`); Reports ID Cross-Reference: `New Zealand · Red` (`Breed & Variety`); Reports ID Tags: `New Zealand · Red` (`Breed & Variety`); Pairing Comparison: `Red`; Pedigree card: `Red`; CSV: `Variety` = `Red` | **Disagree — `SEAM-11-3`** (format/merge; value is Red) |
| **ARBA registration number** | Record: `REG-NZR-9201` inside `Registration / GC` = `REG-NZR-9201 · GC-NZR-201`; Edit: `REG-NZR-9201` (`Registration #`); Reports Roster: `REG-NZR-9201` (`Reg #`); Reports ID Cross-Reference: `REG-NZR-9201` (`Reg #`); Reports ID Tags: `REG-NZR-9201` (`Reg #`); CSV: `Registration_No` = `REG-NZR-9201`; Shows/E-Legs/Pedigree screen: not shown | Agree on value; label differs; record combines it with the GC number |
| **Sex** | Herd row: `Buck`; Record header: `Buck`; Edit: `Buck` selected (choices `Buck` / `Doe` / `Unknown`); Reports Roster: `Buck` (`Sex`); Reports ID Cross-Reference: `Buck` (`Sex`); Reports ID Tags: `Buck` (`Sex`); Pedigree card: `Buck` (parents `Doe`); CSV: `Sex` = `Buck`; E-Legs: not shown; Shows: not shown; Reports filter labels use `Male` / `Female` but the row value is `Buck` | Agree on value |
| **Weight** | Herd row: `10 lb 4 oz`; Record: `10 lb 4 oz` (`Weight`); Edit: `10.25` (`Weight (decimal lbs)`) beside unit select `lbs / oz`; Reports Roster: `10 lb 4 oz` (`Weight`); Reports Weight Gain: `10 lb 4 oz (Nov 27, 2026)` (`Start Weight` and `Latest Weight`), `1 weigh-in` (`Weigh-Ins`); Reports ID Tags: `10 lb 4 oz` (`Weight`); Record journal: `10 lb 4 oz` (`Pre-Show Weight Check`); Pedigree card: `10 lb 4 oz`; CSV: `Weight` = `10 lb 4 oz`, `Weight_Grams` = `4650` | Agree on physical weight; **format/label seam `SEAM-11-4`** |
| **Date of birth** | Record header: `DOB Jul 24, 2025`; Edit: displayed `07/24/2025` (`Birth Date`, input value `2025-07-24`); Reports Roster: `Jul 24, 2025` (`DOB`); Reports ID Cross-Reference: `Jul 24, 2025` (`DOB`); Reports ID Tags: `Jul 24, 2025` (`DOB`); CSV: `Birth_Date` = `2025-07-24`; Pedigree: not shown | **Disagree in format — `SEAM-11-8`** (same day) |
| **Sire** | Record `Direct Lineage`: `Copper Creek Red Baron (NZR-101) [Archived]` (`Sire (Buck)`); Edit: chip `Copper Creek Red Baron (NZR-...)` + `Archived` badge (`Sire (Buck)`); Reports ID Tags: `Copper Creek Red Baron (NZR-101)` (`Sire`); CSV: `Sire` = `Copper Creek Red Baron (NZR-101)`, `Sire_Tattoo_ID` = `NZR-101`; Pedigree card: `Copper Creek Red Baron` / `NZR-101 · Red · 10 lb 7 oz` / `Buck` | Agree on identity; **status word disagrees `SEAM-11-6`** |
| **Dam** | Record `Direct Lineage`: `Autumn Briar Scarlet (NZR-102) [Archived]` (`Dam (Doe)`); Edit: chip `Autumn Briar Scarlet (NZR-102)` + `Archived` badge (`Dam (Doe)`); Reports ID Tags: `Autumn Briar Scarlet (NZR-102)` (`Dam`); CSV: `Dam` = `Autumn Briar Scarlet (NZR-102)`, `Dam_Tattoo_ID` = `NZR-102`; Pedigree card: `Autumn Briar Scarlet` / `NZR-102 · Red · 10 lb 11 oz` / `Doe` | Agree on identity; **status word disagrees `SEAM-11-6`** |
| **Status (Firestorm)** | Herd row: `Active`; Record header: `Active`; Edit: `Active` (`Herd Status`); Reports Roster: `Active` (`Status`); Reports ID Cross-Reference: `Active` (`Status`); Reports ID Tags: `Active` (`Status`); CSV: `Status` = `Active`, `Archived` = `No`; CSV `Ownership` = `Owned` | Agree on value |
| **Archived / Retired (parents shown on the record)** | Record lineage: `[Archived]` after each parent; Edit parent chips: `Archived`; Reports ID Cross-Reference: `Status` = `Retired` for `NZR-101` and `NZR-102`; CSV for `NZR-101` / `NZR-102`: `Status` = `Retired`, `Archived` = `Yes`; Herd filter sentence: `Active hides 282 retired.` | **Disagree in field name — `SEAM-11-6`** |
| **Cage / housing** | Record header meta: `Hutch R-05` (no label); Herd row: `Hutch R-05` (no label); Edit: `Hutch R-05` (`Cage / Pen Location`, helper `Hutch R-05: 1/1 full`); Reports Roster: `Hutch R-05` (`Housing`); Reports ID Cross-Reference: `Hutch R-05` (`Housing`); Reports ID Tags: `Hutch R-05` (`Housing / Cage`); CSV: `Cage_Location` = `Hutch R-05`; Pedigree: not shown | Agree on value; **label/visibility seam `SEAM-11-7`** |
| **Shows (entries and results)** | Record `Show Honors`: `Shows: 2 · Awards: BOB · BOV`; Shows screen: 2 cards that contain `Copper Creek Firestorm (NZR-201)` — Nov 25, 2026 result `1st` `BOB` `BOV` `+1 Leg` `Judge: Sample ARBA Judge — Best of breed on type and shoulder.` and Jan 3, 2027 entry (no result); Pedigree: `Show Honors: GC #NZR-201 · BOB · BOV` (no show count); E-Legs: `Judges: Sample ARBA Judge`; CSV: no show count column (`Show_Legs` and `Grand_Champion_No` only) | Agree on count (2) and awards (BOB, BOV) between Record and Shows; Pedigree drops count and leg count (`SEAM-11-1`, `SEAM-11-2`) |
| **Legs / Grand Champion** | Record `Show Legs / GC`: `3`, sub-label `GC #NZR-201`; Record `Registration / GC`: `REG-NZR-9201 · GC-NZR-201`; Record `Show Honors`: pill `Grand Champion #GC-NZR-201 (3 legs)` and `100% toward 3-leg GC`, result `+1 Leg`; Edit: `3` (`Show Legs Won`); E-Legs: `3/3 legs`, `Grand Champion #GC-NZR-201 (3 legs)`; Shows: show card badge `2 Legs` and Firestorm result `+1 Leg`; Pedigree: `Show Honors: GC #NZR-201 · BOB · BOV`, chart header `GC: NZR-201`; CSV: `Show_Legs` = `3`, `Grand_Champion_No` = `GC-NZR-201`; Reports ID Cross-Reference / ID Tags: `GC #` = `GC-NZR-201` | **Disagree — `SEAM-11-1` and `SEAM-11-2`** |
| **Notes** | Record: `Notes: Primary herd buck with rich coat and balanced shoulders.`; Edit: textarea `Primary herd buck with rich coat and balanced shoulders.`; CSV: `Notes` = `Primary herd buck with rich coat and balanced shoulders.` | Agree |
| **Breeder / owner** | Record: `Breeder: Copper Creek Rabbitry · Owner: My Workspace`; Edit: `Copper Creek Rabbitry` (breeder input), `My Workspace` (owner input); CSV: `Breeder` = `Copper Creek Rabbitry`, `Owner` = `My Workspace`, `Ownership` = `Owned`; Reports Roster / ID Cross-Reference: `Ownership` = `Owned` (derived label) | Agree on stored values |
| **Genotype** | Record: `AA Bb CC DD ee ww` (under Genetics); Edit: `AA Bb CC DD ee ww`; Pedigree card: `AA Bb CC DD ee ww`; CSV: `Genotype` = `AA Bb CC DD ee ww`; Breeding sandbox seed: `Copper Creek Firestorm (NZR-201) · AA Bb CC DD ee ww` | Agree |
| **Photos** | Record: `Animal Photos (0)`; CSV: `Photo_Count` = `0`, `Primary_Photo_File` empty | Agree |
| **Recorded kits** | Record: `Recorded Kits (3): Copper Creek Blaze (NZR-302) · Copper Creek Rabbitry Ember Cross (NZR-405) · Copper Creek Ruby Rose (NZR-301)`; Pedigree: `Kit (3): ♂ Copper Creek Blaze (NZR-302) ♀ Copper Creek Rabbitry Ember Cross (NZR-405) ♀ Copper Creek Ruby Rose (NZR-301)`; Breeding ledger completed-litter row (that pairing only): `2 kit records already in the herd.` | Agree on the record's 3; the ledger's `2` is one pairing's kits (different scope, not a seam) |
| **Breeding / pairing** | Breeding ledger Bred row: `Copper Creek Crimson Clover × Copper Creek Firestorm · Bred · COI 12.50%`, `Bred Nov 17, 2026 · Due Dec 18, 2026`, note `Repeat pairing of NZR-201 × NZR-202 following strong prior kit litter.`; Weaned row: same title `× · Weaned · COI 12.50%`, `Bred Aug 12, 2026 · Due Sep 12, 2026 · Kindling: Sep 12, 2026 · 6 live / 0 stillborn / 5 weaned · 2 kits in the herd`; Reports Breeding History: `Female` `Copper Creek Crimson Clover (NZR-202)`, `Male` `Copper Creek Firestorm (NZR-201)`, `Outcome` `Bred` / `Weaned`, `COI %` `12.50%`; Tasks: `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)` (linked chip `Copper Creek Crimson Clover`) | **Disagree in pair order — `SEAM-11-5`**; COI `0.00%` on the record is Firestorm's own inbreeding and `12.50%` on the pairing is the projected offspring COI (different measures, not a seam) |
| **Show dates / entries** | Record Show Honors: `Pacific Northwest ARBA All-Breed Show · ARBA · Jan 3, 2027 · County Fairgrounds Pavilion` and `Pacific Northwest ARBA All-Breed Show · ARBA · Nov 25, 2026 · County Fairgrounds Pavilion`; Shows screen: `Pacific Northwest ARBA All-Breed Show` `ARBA · Nov 25, 2026 · County Fairgrounds Pavilion · Deadline Nov 11, 2026` and `ARBA · Jan 3, 2027 · County Fairgrounds Pavilion · Deadline Dec 26, 2026` | Agree |

### The disagreeing seams, worst first

Each defect gets an id here. `SEAM-11-1` and `SEAM-11-2` were fixed in `e711e53bc`; the other
seven seams remain recorded only.

#### `SEAM-11-1` — one rabbit, three “legs” numbers (worst)

- **Screens and exact words:**
  - **Shows** (`/shows/`, 390 and 1280): show card badge `2 Legs`; under Firestorm's result
    `Copper Creek Firestorm (NZR-201)` → `1st` `BOB` `BOV` `+1 Leg` →
    `Judge: Sample ARBA Judge — Best of breed on type and shoulder.`
  - **Animal record** (`/herd/`, 390 and 1280): `Show Legs / GC` → `3`; `Show Honors` pill
    `Grand Champion #GC-NZR-201 (3 legs)`; `100% toward 3-leg GC`; journal entry
    `Pre-Show Weight Check 10 lb 4 oz · Nov 27, 2026 · Weight Check`.
  - **E-Legs** (`/e-legs/`, 390 and 1280): card `NZR-201 · Grand Champion #GC-NZR-201 (3 legs)`,
    `3/3 legs`, `Judges: Sample ARBA Judge`, `Certificates: none yet`. Screen header:
    `Legs are the highest of the imported count, show legs and logged legs.`
  - **Edit** (`Edit Copper Creek Firestorm`, 390 and 1280): `Show Legs Won` → `3`.
  - **Pedigree** (`/pedigree/`, 390 and 1280): `Show Honors: GC #NZR-201 · BOB · BOV` — no leg
    count and no leg target.
  - **CSV export** (`Herd Records Spreadsheet (.CSV)`): `Show_Legs` = `3`,
    `Grand_Champion_No` = `GC-NZR-201`; no show-result leg column.
- **Why it disagrees:** Shows records only the result leg it owns (`+1 Leg` for Firestorm, and the
  show card adds both animals' result legs to `2 Legs`), while the record, E-Legs, Edit and CSV
  show the stored `Animal.legsCount` 3. The record uses
  `activeAnimalShowSummary?.effectiveLegs ?? activeAnimal.legsCount`
  (`src/components/herd/AnimalProfileView.tsx:823-825`), and E-Legs says it is the highest of the
  imported, show and logged legs (`src/components/ELegsScreen.tsx`). A keeper moving from Shows to
  the record reads `+1 Leg` then `3` then the show badge `2 Legs`, with no sentence saying which
  count is “legs earned” and which is the animal's imported total.
- **Evidence:** [`09-shows-390.png`](../state/module-seams-2026-12-16/09-shows-390.png),
  [`09-shows-1280.png`](../state/module-seams-2026-12-16/09-shows-1280.png),
  [`02-record-1280-top.png`](../state/module-seams-2026-12-16/02-record-1280-top.png),
  [`04-record-390-showhonors.png`](../state/module-seams-2026-12-16/04-record-390-showhonors.png),
  [`10-elegs-390.png`](../state/module-seams-2026-12-16/10-elegs-390.png),
  [`10-elegs-1280.png`](../state/module-seams-2026-12-16/10-elegs-1280.png),
  [`17-pedigree-390.png`](../state/module-seams-2026-12-16/17-pedigree-390.png),
  [`05-record-390-journal.png`](../state/module-seams-2026-12-16/05-record-390-journal.png).
- **Existing record:** owner register row at `src/domain/humanAttentionRegister.ts:440`
  (`Settle the leg count rule and the double count between Show Results and E-Legs`). This animal
  is the concrete screen proof.
- **Fixed in `e711e53bc` — one owner, one form.** No stored value or count changed. All show-leg
  displays read `formatLegCount(computeAnimalShowSummary(animal, shows, careLogs).effectiveLegs)`
  from `src/domain/showResults.ts`; the display-owner decision is
  `2026-12-16-show-legs-and-gc-display-owner` in `docs/decisions/decisions.json`.

  | Surface (390 and 1280) | Old words | New words |
  | --- | --- | --- |
  | Shows card | `2 Legs` | `Show total: 2 legs` |
  | Shows animal badge (new) | (none) | `3 legs` |
  | Shows result delta | `+1 Leg` | `+1 leg` |
  | Record `Show Legs / GC` | `3` | `3 legs` |
  | Record Show Honors pill | `Grand Champion #GC-NZR-201 (3 legs)` | `Grand Champion GC-NZR-201 (3 legs)` |
  | Record result delta | `+1 Leg` | `+1 leg` |
  | E-Legs row badge | `3/3 legs` | `3 legs` |
  | E-Legs progress | `2/3 legs to GC` | `2 legs to GC` |
  | Pedigree Show Honors | `GC #NZR-201 · BOB · BOV` | `GC-NZR-201 · 3 legs · BOB · BOV` |
  | Reports GC Progress | `2/3 legs` | `2 legs` |
  | Reports Show Legs | `2` / `3` | `2 legs` / `3 legs` |
  | CSV `Show_Legs` | `3` | `3` (numeric column unchanged) |

  - **Red-first test:** `SEAM-11-1` in `src/components/__tests__/moduleSeams.render.test.tsx`
    failed on the old tree (`Tests 3 failed (3)` with the `SEAM-11-1` record/Shows and E-Legs/
    Pedigree cases failing).
  - **Passing output:** `npx vitest run src/components/__tests__/moduleSeams.render.test.tsx`
    → `Test Files 1 passed (1)`, `Tests 3 passed (3)`.
  - **Browser check:** record `Show Legs / GC` `3 legs`; Shows `Show total: 2 legs` and Firestorm
    badge `3 legs`; E-Legs `Grand Champion GC-NZR-201 (3 legs)` and row badge `3 legs`; Pedigree
    `Show Honors: GC-NZR-201 · 3 legs · BOB · BOV`; no `x/3 legs`, `2 Legs` or `+1 Leg` remains on
    the checked screens.
  - **New screenshots:** [`19-fixed-record-390.png`](../state/module-seams-2026-12-16/19-fixed-record-390.png),
    [`19-fixed-record-1280.png`](../state/module-seams-2026-12-16/19-fixed-record-1280.png),
    [`20-fixed-record-showhonors-390.png`](../state/module-seams-2026-12-16/20-fixed-record-showhonors-390.png),
    [`20-fixed-record-showhonors-1280.png`](../state/module-seams-2026-12-16/20-fixed-record-showhonors-1280.png),
    [`21-fixed-shows-390.png`](../state/module-seams-2026-12-16/21-fixed-shows-390.png),
    [`21-fixed-shows-1280.png`](../state/module-seams-2026-12-16/21-fixed-shows-1280.png),
    [`22-fixed-elegs-390.png`](../state/module-seams-2026-12-16/22-fixed-elegs-390.png),
    [`22-fixed-elegs-1280.png`](../state/module-seams-2026-12-16/22-fixed-elegs-1280.png),
    [`23-fixed-pedigree-390.png`](../state/module-seams-2026-12-16/23-fixed-pedigree-390.png),
    [`23-fixed-pedigree-1280.png`](../state/module-seams-2026-12-16/23-fixed-pedigree-1280.png),
    [`24-fixed-reports-roster-390.png`](../state/module-seams-2026-12-16/24-fixed-reports-roster-390.png),
    [`24-fixed-reports-roster-1280.png`](../state/module-seams-2026-12-16/24-fixed-reports-roster-1280.png),
    [`25-fixed-reports-idxref-390.png`](../state/module-seams-2026-12-16/25-fixed-reports-idxref-390.png),
    [`25-fixed-reports-idxref-1280.png`](../state/module-seams-2026-12-16/25-fixed-reports-idxref-1280.png),
    [`26-fixed-reports-male-390.png`](../state/module-seams-2026-12-16/26-fixed-reports-male-390.png),
    [`26-fixed-reports-male-1280.png`](../state/module-seams-2026-12-16/26-fixed-reports-male-1280.png).

#### `SEAM-11-2` — Grand Champion number has two forms on one card, four across screens

- **Screens and exact words:**
  - **Record** (`/herd/`, 1280 and 390): `Registration / GC` → `REG-NZR-9201 · GC-NZR-201`;
    same card's next cell `Show Legs / GC` → `3` and under it `GC #NZR-201`; `Show Honors` pill
    `Grand Champion #GC-NZR-201 (3 legs)`.
  - **E-Legs**: `Grand Champion #GC-NZR-201 (3 legs)`.
  - **Edit**: `Grand Champion #` → `GC-NZR-201`.
  - **Reports ID Cross-Reference**: column `GC #` → `GC-NZR-201`.
  - **Reports ID Tags & Housing Labels**: column `GC #` → `GC-NZR-201`.
  - **CSV**: `Grand_Champion_No` = `GC-NZR-201`.
  - **Pedigree**: banner `Show Honors: GC #NZR-201 · BOB · BOV`; chart header
    `Copper Creek Firestorm · 4-Gen GC: NZR-201`.
- **Why it disagrees:** the stored value is `GC-NZR-201`, and every data field prints it. The short
  label (`Show Legs / GC` and Pedigree banner) normalizes it to `GC #${number}` after stripping a
  leading `GC-` (`src/domain/showResults.ts:419,436`; comment at
  `src/components/herd/AnimalProfileView.tsx:829`), so the same card shows `GC-NZR-201` and
  `GC #NZR-201` — two different strings for the Grand Champion number. The chart header drops the
  `GC-` prefix altogether (`GC: NZR-201`). If a keeper's stored GC number were not `GC-` + the
  tattoo, the short label would not match the stored number at all.
- **Evidence:** [`02-record-1280-top.png`](../state/module-seams-2026-12-16/02-record-1280-top.png),
  [`02-record-390-top.png`](../state/module-seams-2026-12-16/02-record-390-top.png),
  [`04-record-390-showhonors.png`](../state/module-seams-2026-12-16/04-record-390-showhonors.png),
  [`10-elegs-390.png`](../state/module-seams-2026-12-16/10-elegs-390.png),
  [`17-pedigree-390.png`](../state/module-seams-2026-12-16/17-pedigree-390.png),
  [`18-pedigree-card-390.png`](../state/module-seams-2026-12-16/18-pedigree-card-390.png),
  [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`12-reports-idxref-1280.png`](../state/module-seams-2026-12-16/12-reports-idxref-1280.png),
  [`15-reports-idlabels-1280.png`](../state/module-seams-2026-12-16/15-reports-idlabels-1280.png).
- **Fixed in `e711e53bc` — stored form is the display form.** The owner is the one helper
  `formatGrandChampionNumber(Animal.grandChampionNumber)` in `src/domain/grandChampionLabel.ts`;
  the decision is `2026-12-16-show-legs-and-gc-display-owner` in `docs/decisions/decisions.json`.
  No stored value changed; `GC-NZR-201` stays `GC-NZR-201` everywhere.

  | Surface (390 and 1280) | Old words | New words |
  | --- | --- | --- |
  | Record `Registration / GC` | `REG-NZR-9201 · GC-NZR-201` | `REG-NZR-9201 · GC-NZR-201` |
  | Record `Show Legs / GC` | `GC #NZR-201` | `GC-NZR-201` |
  | Record Show Honors pill | `Grand Champion #GC-NZR-201 (3 legs)` | `Grand Champion GC-NZR-201 (3 legs)` |
  | E-Legs card | `Grand Champion #GC-NZR-201 (3 legs)` | `Grand Champion GC-NZR-201 (3 legs)` |
  | Pedigree banner | `Show Honors: GC #NZR-201 · BOB · BOV` | `Show Honors: GC-NZR-201 · 3 legs · BOB · BOV` |
  | Pedigree chart header | `GC: NZR-201` | `GC-NZR-201` |
  | Reports ID Cross-Reference `GC #` | `GC-NZR-201` | `GC-NZR-201` |
  | Reports GC Progress | `GC #GC-NZR-201` / `GC #G-901` | `GC-NZR-201` / `G-901` |
  | CSV `Grand_Champion_No` | `GC-NZR-201` | `GC-NZR-201` |

  - **Red-first test:** `SEAM-11-2` in `src/components/__tests__/moduleSeams.render.test.tsx`
    failed on the old tree (record cell text `Show Legs / GC3GC #NZR-201`, expected `GC-NZR-201`).
  - **Passing output:** `npx vitest run src/components/__tests__/moduleSeams.render.test.tsx`
    → `Test Files 1 passed (1)`, `Tests 3 passed (3)`.
  - **Browser check:** record `Registration / GC` `REG-NZR-9201 · GC-NZR-201` and `Show Legs / GC`
    `3 legs` / `GC-NZR-201`; E-Legs `Grand Champion GC-NZR-201 (3 legs)`; Pedigree banner
    `Show Honors: GC-NZR-201 · 3 legs · BOB · BOV` and chart `GC-NZR-201`; Reports ID Xref
    `GC-NZR-201`; no `GC #NZR-201`, `Grand Champion #GC-NZR-201` or `GC: NZR-201` remains on the
    checked screens. `verify:bundle-budget` passes in both directions after `45f438012` (115 chunks,
    673 static edges, boot 25 chunks / 1217 KiB; keeper 108 chunks, 630 static edges).
  - **New screenshots:** [`19-fixed-record-390.png`](../state/module-seams-2026-12-16/19-fixed-record-390.png),
    [`19-fixed-record-1280.png`](../state/module-seams-2026-12-16/19-fixed-record-1280.png),
    [`20-fixed-record-showhonors-390.png`](../state/module-seams-2026-12-16/20-fixed-record-showhonors-390.png),
    [`20-fixed-record-showhonors-1280.png`](../state/module-seams-2026-12-16/20-fixed-record-showhonors-1280.png),
    [`22-fixed-elegs-390.png`](../state/module-seams-2026-12-16/22-fixed-elegs-390.png),
    [`22-fixed-elegs-1280.png`](../state/module-seams-2026-12-16/22-fixed-elegs-1280.png),
    [`23-fixed-pedigree-390.png`](../state/module-seams-2026-12-16/23-fixed-pedigree-390.png),
    [`23-fixed-pedigree-1280.png`](../state/module-seams-2026-12-16/23-fixed-pedigree-1280.png),
    [`25-fixed-reports-idxref-390.png`](../state/module-seams-2026-12-16/25-fixed-reports-idxref-390.png),
    [`25-fixed-reports-idxref-1280.png`](../state/module-seams-2026-12-16/25-fixed-reports-idxref-1280.png).

#### `SEAM-11-3` — breed and variety merged on Herd and the record header, split elsewhere, breed dropped on Pedigree

- **Screens and exact words:**
  - **Herd list** (390 and 1280): row `Copper Creek Firestorm NZR-201 Sample` and
    `Buck · New Zealand Red · Active · Hutch R-05`; next crossbred row
    `Copper Creek Rabbitry Ember Cross NZR-405` / `Doe · New Zealand × Californian Red · Active · Hutch R-11`.
  - **Record header** (390 and 1280): `Buck · New Zealand Red · DOB Jul 24, 2025`.
  - **Edit**: `Breed` → `New Zealand`; `Variety / Color` → `Red`.
  - **Reports Roster**: separate columns `Breed` → `New Zealand`, `Variety` → `Red`.
  - **Reports ID Cross-Reference / ID Tags**: `Breed & Variety` → `New Zealand · Red`.
  - **CSV**: `Breed` = `New Zealand`, `Variety` = `Red`.
  - **Breeding Pairing Comparison**: `Copper Creek Firestorm` / `NZR-201 · New Zealand` then `Red`
    on the next line; table label `Same breed (New Zealand)`.
  - **Pedigree card**: `Copper Creek Firestorm` / `NZR-201 · Red · 10 lb 4 oz` — no breed.
- **Why it disagrees:** Herd and record print the two fields with a space and no separator
  (`{activeAnimal.breed} {activeAnimal.variety}` at
  `src/components/herd/AnimalProfileView.tsx:596`; `${a.breed} ${a.variety}` at
  `src/components/herd/HerdListCard.tsx:177,345`). Every other surface treats them as two fields,
  and Pedigree shows only the variety. A keeper reading the Herd row cannot tell where a multi-word
  breed ends and the variety begins, and `New Zealand Red` appears nowhere in Edit or CSV as one
  value.
- **Evidence:** [`01-herd-390.png`](../state/module-seams-2026-12-16/01-herd-390.png),
  [`01-herd-1280.png`](../state/module-seams-2026-12-16/01-herd-1280.png),
  [`02-record-390-top.png`](../state/module-seams-2026-12-16/02-record-390-top.png),
  [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`11-reports-roster-1280.png`](../state/module-seams-2026-12-16/11-reports-roster-1280.png),
  [`12-reports-idxref-1280.png`](../state/module-seams-2026-12-16/12-reports-idxref-1280.png),
  [`17-pedigree-390.png`](../state/module-seams-2026-12-16/17-pedigree-390.png),
  [`18-pedigree-card-1280.png`](../state/module-seams-2026-12-16/18-pedigree-card-1280.png),
  [`16-import-export-1280.png`](../state/module-seams-2026-12-16/16-import-export-1280.png).

#### `SEAM-11-4` — weight label and format disagree between Edit and every read-only screen

- **Screens and exact words:**
  - **Edit**: `Weight (decimal lbs)` → `10.25`; adjacent unit select shows `lbs / oz` (value
    `lbs_oz`).
  - **Record**: `Weight` → `10 lb 4 oz`; journal `Pre-Show Weight Check` → `10 lb 4 oz`.
  - **Herd row**: `10 lb 4 oz`.
  - **Reports Roster / ID Tags**: `Weight` → `10 lb 4 oz`.
  - **Reports Weight Gain**: `Start Weight` → `10 lb 4 oz (Nov 27, 2026)`; `Latest Weight` →
    `10 lb 4 oz (Nov 27, 2026)`.
  - **Pedigree card**: `NZR-201 · Red · 10 lb 4 oz`.
  - **CSV**: `Weight` = `10 lb 4 oz`; `Weight_Grams` = `4650`.
- **Why it disagrees:** the label says decimal pounds (`10.25`) while the picker beside it says
  `lbs / oz`; every display and the CSV print pounds-and-ounces. The conversion is correct (4650 g
  = 10 lb 4 oz); the words beside the input disagree with the value format. Same as open finding 4
  of [`KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`](./KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md)
  (`AnimalEditorModal.tsx:1264` prints `Weight ({weightMeta.unitLabel})` where the default
  `lbs_oz` branch label is `decimal lbs`, while the unit option is `lbs / oz`).
- **Evidence:** [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`06-edit-390.png`](../state/module-seams-2026-12-16/06-edit-390.png),
  [`02-record-390-top.png`](../state/module-seams-2026-12-16/02-record-390-top.png),
  [`13-reports-weightgain-1280.png`](../state/module-seams-2026-12-16/13-reports-weightgain-1280.png),
  [`13-reports-weightgain-390.png`](../state/module-seams-2026-12-16/13-reports-weightgain-390.png).

#### `SEAM-11-5` — the pairing order flips inside one breeding row and across Breeding screens

- **Screens and exact words:**
  - **Breeding ledger** (390 and 1280): row title
    `Copper Creek Crimson Clover × Copper Creek Firestorm · Bred · COI 12.50%` (dam first), then
    `Bred Nov 17, 2026 · Due Dec 18, 2026`, then the note
    `Repeat pairing of NZR-201 × NZR-202 following strong prior kit litter.` (sire first; NZR-201
    is Firestorm, NZR-202 is Crimson Clover). Same for the `Weaned` row.
  - **Breeding ledger source**: title uses `formatPairingLabel(b.damName, b.sireName)`
    (`src/components/breeding/BreedingLedgerSection.tsx:165`); the Breeding Certificate title is
    `Breeding Certificate — ${sireName} × ${damName}` (`src/components/BreedingScreen.tsx:414`)
    and the pairing notices say `Updated ${sireName} × ${damName}` /
    `Logged ${sireName} × ${damName}` (`src/components/breeding/PairingLoggerSection.tsx:162,168`).
  - **Tasks**: `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`
    (dam first), linked animal chip `Copper Creek Crimson Clover`.
  - **Reports Breeding History**: columns `Female` = `Copper Creek Crimson Clover (NZR-202)` and
    `Male` = `Copper Creek Firestorm (NZR-201)`, so the report is unambiguous.
- **Why it disagrees:** with no `Sire:` / `Dam:` labels, the ledger title means
  “Dam × Sire”, the note under it means “Sire × Dam” (tattoos instead of names), and the Breeding
  Certificate and toast say “Sire × Dam”. A keeper comparing the title to the note must work out
  that the first tattoo depends on which screen they are reading.
- **Evidence:** [`07-breeding-390-ledger.png`](../state/module-seams-2026-12-16/07-breeding-390-ledger.png),
  [`07-breeding-1280-ledger.png`](../state/module-seams-2026-12-16/07-breeding-1280-ledger.png),
  [`08-tasks-390.png`](../state/module-seams-2026-12-16/08-tasks-390.png),
  [`08-tasks-1280.png`](../state/module-seams-2026-12-16/08-tasks-1280.png),
  [`14-reports-breedinghistory-1280.png`](../state/module-seams-2026-12-16/14-reports-breedinghistory-1280.png),
  [`14-reports-breedinghistory-390.png`](../state/module-seams-2026-12-16/14-reports-breedinghistory-390.png).

#### `SEAM-11-6` — parents are `Archived` on the record and `Retired` in Reports and CSV

- **Screens and exact words:**
  - **Record lineage** (`/herd/`, 390 and 1280): `Sire (Buck)` →
    `Copper Creek Red Baron (NZR-101) [Archived]`; `Dam (Doe)` →
    `Autumn Briar Scarlet (NZR-102) [Archived]`.
  - **Edit**: parent chips show `Archived` badges: `Copper Creek Red Baron (NZR-...` `Archived`;
    `Autumn Briar Scarlet (NZR-102)` `Archived`.
  - **Reports ID Cross-Reference**: `Status` column for `NZR-101` and `NZR-102` → `Retired`;
    `Housing` → `Hutch R-01` / `Hutch R-02`.
  - **CSV**: rows `NZR-101` and `NZR-102` → `Status` = `Retired`, `Archived` = `Yes`.
  - **Herd list**: filter sentence `Active hides 282 retired.`; tab `Archived (282)`.
- **Why it disagrees:** the record prints `[Archived]` from `isAnimalArchived(parent)`
  (`src/components/herd/AnimalProfileView.tsx:897-898`; parent chips at
  `src/components/herd/AnimalEditorSections.tsx:1046,1094`), while the stored/displayed status in
  Reports and CSV is `Retired` plus a separate `Archived` Yes/No flag. `HELP_DOC_MEANINGS.md` also
  says `Archive is a cardboard box, not a status; Retired stays on the farm and out of the breeding
  pickers`. On the same record, Firestorm's own status is `Active` and agrees everywhere.
- **Evidence:** [`03-record-390-lineage.png`](../state/module-seams-2026-12-16/03-record-390-lineage.png),
  [`02-record-1280-top.png`](../state/module-seams-2026-12-16/02-record-1280-top.png),
  [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`12-reports-idxref-1280.png`](../state/module-seams-2026-12-16/12-reports-idxref-1280.png),
  [`12-reports-idxref-390.png`](../state/module-seams-2026-12-16/12-reports-idxref-390.png),
  [`01-herd-1280.png`](../state/module-seams-2026-12-16/01-herd-1280.png).

#### `SEAM-11-7` — six names for the cage field, and the keeper record hides it while CSV exports it

- **Screens and exact words:**
  - **Record header**: `Hutch R-05` (no label, in `NZR-201 · Rabbit · Active · Hutch R-05`).
  - **Herd row**: `Hutch R-05` (no label, in `… · Active · Hutch R-05`).
  - **Edit**: `Cage / Pen Location` → `Hutch R-05`; helper `Hutch R-05: 1/1 full`.
  - **Reports Roster** and **ID Cross-Reference**: column `Housing` → `Hutch R-05`.
  - **Reports ID Tags & Housing Labels**: column `Housing / Cage` → `Hutch R-05`.
  - **CSV**: column `Cage_Location` = `Hutch R-05`.
  - **Pedigree**: not shown.
- **Why it disagrees:** the value agrees wherever it appears. The labels do not (`Cage / Pen
  Location`, `Housing`, `Housing / Cage`, `Cage_Location`, bare header meta). Also, the keeper build
  turns the Cages module off (`cages: 'hidden'`), so the record header and Edit form drop the cage
  field (`MODULE_MOUNTED_PANELS.cages`), while the CSV exporter still writes `Cage_Location`
  (`src/domain/csvExport.ts:123`; `cagesHiddenModule.render.test.tsx:376`). This walk had `cages`
  overridden active so both sides could be seen at once.
- **Evidence:** [`02-record-390-top.png`](../state/module-seams-2026-12-16/02-record-390-top.png),
  [`01-herd-390.png`](../state/module-seams-2026-12-16/01-herd-390.png),
  [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`11-reports-roster-1280.png`](../state/module-seams-2026-12-16/11-reports-roster-1280.png),
  [`12-reports-idxref-1280.png`](../state/module-seams-2026-12-16/12-reports-idxref-1280.png),
  [`15-reports-idlabels-1280.png`](../state/module-seams-2026-12-16/15-reports-idlabels-1280.png).

#### `SEAM-11-8` — the birth date has three formats

- **Screens and exact words:**
  - **Edit** (`Birth Date`): displayed `07/24/2025`; underlying input value `2025-07-24`.
  - **CSV**: `Birth_Date` = `2025-07-24`.
  - **Record**: `DOB Jul 24, 2025`.
  - **Reports Roster / ID Cross-Reference / ID Tags**: column `DOB` → `Jul 24, 2025`.
  - **Reports Weight Gain**: `10 lb 4 oz (Nov 27, 2026)` (weight date, written style).
- **Why it disagrees:** `ISO 2025-07-24`, US numeric `07/24/2025`, and written
  `Jul 24, 2025` are all the same day. The CSV and Edit formats are expected machine/input formats;
  the seam is named because the task counts format, and a keeper copying between screens sees three
  spellings with no format line.
- **Evidence:** [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`11-reports-roster-1280.png`](../state/module-seams-2026-12-16/11-reports-roster-1280.png),
  [`13-reports-weightgain-1280.png`](../state/module-seams-2026-12-16/13-reports-weightgain-1280.png).

#### `SEAM-11-9` — ear tattoo, tag ID and tattoo ID are one field with three labels (label only)

- **Screens and exact words:** Edit: `Ear Tattoo / Tag ID` → `NZR-201`; Reports Roster, ID
  Cross-Reference, ID Tags & Housing Labels, Weight Gain: `Ear Tattoo / ID` → `NZR-201`; CSV:
  `Tattoo_ID` = `NZR-201`; Record header and Herd row: bare `NZR-201`.
- **Why it disagrees:** the value agrees everywhere; “Tag ID” suggests a separate tag that does
  not exist as a stored field. `src/domain/models/helpers.ts:676` names the field
  `Ear Tattoo / ID` for reports while the Edit form says `Ear Tattoo / Tag ID`.
- **Evidence:** [`06-edit-1280.png`](../state/module-seams-2026-12-16/06-edit-1280.png),
  [`02-record-1280-top.png`](../state/module-seams-2026-12-16/02-record-1280-top.png),
  [`11-reports-roster-1280.png`](../state/module-seams-2026-12-16/11-reports-roster-1280.png),
  [`15-reports-idlabels-1280.png`](../state/module-seams-2026-12-16/15-reports-idlabels-1280.png).

### What agrees

Name, tattoo value, registration number value, sex (`Buck`), Firestorm's own status (`Active`),
genotype, notes, breeder, owner, ownership (`Owned`), photo count (0), kit list (3), weight value
(10 lb 4 oz / 4650 g), DOB day, show count (2), show awards (`BOB`, `BOV`), judge name, show dates,
parent names and tattoos all agree across the screens that show them.

### What was not checked

- The `.HTM / PDF` print preview, Birth Cert, `.ZIP`/`.JSON` backups and QR handoff were not opened
  for this record; only the CSV export was downloaded and read.
- Only the Rabbit sample herd was walked. Other species, a real phone, another browser, offline
  mode and the keeper-build-only view of the hidden modules were not walked.
- No code, copy, gate, ceiling, budget, prompt, scorecard, deploy file, keep-off list or
  `AskKim/Pedigree` was touched.

### Screenshots

All 50 PNGs are in
[`docs/agent/state/module-seams-2026-12-16/`](../state/module-seams-2026-12-16/), 390 × 844 and
1280 × 900 unless noted. The original 34 walk captures stay; the 16 new `19-fixed` to `26-fixed`
PNGs show the fixed `SEAM-11-1`/`SEAM-11-2` screens at both widths.

- 390 × 844 set: [Herd list](../state/module-seams-2026-12-16/01-herd-390.png), [record top](../state/module-seams-2026-12-16/02-record-390-top.png), [record lineage](../state/module-seams-2026-12-16/03-record-390-lineage.png), [record Show Honors](../state/module-seams-2026-12-16/04-record-390-showhonors.png), [record journal](../state/module-seams-2026-12-16/05-record-390-journal.png), [Edit](../state/module-seams-2026-12-16/06-edit-390.png), [Breeding ledger](../state/module-seams-2026-12-16/07-breeding-390-ledger.png), [Tasks](../state/module-seams-2026-12-16/08-tasks-390.png), [Shows](../state/module-seams-2026-12-16/09-shows-390.png), [E-Legs](../state/module-seams-2026-12-16/10-elegs-390.png), [Roster report](../state/module-seams-2026-12-16/11-reports-roster-390.png), [ID Cross-Reference](../state/module-seams-2026-12-16/12-reports-idxref-390.png), [Weight Gain report](../state/module-seams-2026-12-16/13-reports-weightgain-390.png), [Breeding History report](../state/module-seams-2026-12-16/14-reports-breedinghistory-390.png), [ID Tags report](../state/module-seams-2026-12-16/15-reports-idlabels-390.png), [Import/Export CSV button](../state/module-seams-2026-12-16/16-import-export-390.png), [Pedigree](../state/module-seams-2026-12-16/17-pedigree-390.png), [Pedigree card](../state/module-seams-2026-12-16/18-pedigree-card-390.png).
- 1280 × 900 set: [Herd list](../state/module-seams-2026-12-16/01-herd-1280.png), [record top](../state/module-seams-2026-12-16/02-record-1280-top.png), [record Show Honors](../state/module-seams-2026-12-16/04-record-1280-showhonors.png), [Edit](../state/module-seams-2026-12-16/06-edit-1280.png), [Breeding ledger](../state/module-seams-2026-12-16/07-breeding-1280-ledger.png), [Tasks](../state/module-seams-2026-12-16/08-tasks-1280.png), [Shows](../state/module-seams-2026-12-16/09-shows-1280.png), [E-Legs](../state/module-seams-2026-12-16/10-elegs-1280.png), [Roster report](../state/module-seams-2026-12-16/11-reports-roster-1280.png), [ID Cross-Reference](../state/module-seams-2026-12-16/12-reports-idxref-1280.png), [Weight Gain report](../state/module-seams-2026-12-16/13-reports-weightgain-1280.png), [Breeding History report](../state/module-seams-2026-12-16/14-reports-breedinghistory-1280.png), [ID Tags report](../state/module-seams-2026-12-16/15-reports-idlabels-1280.png), [Import/Export CSV button](../state/module-seams-2026-12-16/16-import-export-1280.png), [Pedigree](../state/module-seams-2026-12-16/17-pedigree-1280.png), [Pedigree card](../state/module-seams-2026-12-16/18-pedigree-card-1280.png).

## PART 2 — FOR AI / DEVELOPERS

- **Branch:** `walk/module-seams-2026-12-16`, cut from fresh `origin/main` `d4e760e19`
  (`d4e760e191f56ca60aef54ca722d9971398fce69`).
- **Walk build:** audit build on `d4e760e19` (`GITHUB_REPOSITORY=AskKim/A3-5
  DEV_PAGES_REPO=AskKim/A3-5 PEDIGREE_HIDDEN_AUDIT=1 npx vite build`, exit 0);
  `dist/build.json` entry `assets/index-CEBDjok1.js`, `appVersion 0.1.0-alpha.3`,
  `builtAt 2026-12-16T10:37:32.382Z`, `commit d4e760e1`, `dev: false`.
- **Live preview read first:** `https://askkim.github.io/A3-5/build.json` = entry
  `assets/index-BIkf6OoB.js`, commit `17cf3c13`, `builtAt 2026-12-16T09:41:51.499Z`, `dev: false`;
  keeper build hides Shows/E-Legs/Reports/Cages per `MODULE_STATUS` in
  `src/app/moduleHiderIds.ts`, and the first-run setup + sample herd were walked there before
  moving to the audit build of fresh main.
- **Browser-local overrides used on the audit build:** localStorage key
  `pedigree.dev.moduleStatusOverrides.v1` =
  `{"shows":"active","e-legs":"active","reports":"active","economics":"active","admin":"active","cages":"active","calendar":"active","growth":"active","feed":"active","genetics":"active","journal":"active","wool":"active"}`.
- **Server/browser:** static HTTP server for `dist/` bound `0.0.0.0:3023`, reached through the
  chat preview host; Playwright Chromium on the Cloud browser tab, `page.setViewportSize` set to
  390 × 844 or 1280 × 900 at the start of every script; `**/sw.js` aborted and service workers
  cleared; `sessionStorage` boot-crash keys cleared before each full load to avoid the
  Startup Recovery Guard during the walk.
- **CSV export proof:** `Herd Records Spreadsheet (.CSV)` produced
  `pedigree-export-2026-12-16.csv` (105,452 bytes, 41 columns). Firestorm's row:
  `Species=Rabbit`, `Tattoo_ID=NZR-201`, `Name=Copper Creek Firestorm`, `Breed=New Zealand`,
  `Variety=Red`, `Sex=Buck`, `Birth_Date=2025-07-24`, `Status=Active`, `Archived=No`,
  `Sire=Copper Creek Red Baron (NZR-101)`, `Sire_Tattoo_ID=NZR-101`,
  `Dam=Autumn Briar Scarlet (NZR-102)`, `Dam_Tattoo_ID=NZR-102`, `Weight=10 lb 4 oz`,
  `Weight_Grams=4650`, `Genotype=AA Bb CC DD ee ww`,
  `Cleared_Carrier_Of=Dilute / Blue-Lilac-Fawn (dd) (DD); REW / Ruby-Eyed White (cc) (CC); Self (aa) (AA)`,
  `Registration_No=REG-NZR-9201`, `Grand_Champion_No=GC-NZR-201`, `Show_Legs=3`,
  `Cage_Location=Hutch R-05`, `Breeder=Copper Creek Rabbitry`, `Owner=My Workspace`,
  `Photo_Count=0`, `Needs_Attention=No`,
  `Notes=Primary herd buck with rich coat and balanced shoulders.`,
  `Updated_At_UTC=2026-12-16T10:39:37.148Z`, `Ownership=Owned`, `Culled=No`.
  Parent rows: `NZR-101` and `NZR-102` have `Status=Retired`, `Archived=Yes`,
  `Grand_Champion_No=GC-NZR-101` / `GC-NZR-102`, `Show_Legs=4` / `3`.
- **Defect ids (page only, nothing changed in code):** `SEAM-11-1` legs count shown as `+1`, `2`
  and `3` across Shows, show badge, record, E-Legs, Edit, Pedigree and CSV; `SEAM-11-2` GC number
  forms `GC-NZR-201`, `GC #NZR-201`, `Grand Champion #GC-NZR-201`, `GC: NZR-201`;
  `SEAM-11-3` breed+variety merged `New Zealand Red` vs split `New Zealand` / `Red` and breed
  omitted on Pedigree; `SEAM-11-4` Edit `Weight (decimal lbs)` `10.25` + unit `lbs / oz` vs
  `10 lb 4 oz`; `SEAM-11-5` breeding pair title `Dam × Sire` vs note/certificate/toast
  `Sire × Dam`; `SEAM-11-6` parent `[Archived]` on record/Edit vs `Status Retired` in Reports/CSV;
  `SEAM-11-7` cage field six labels and keeper-build record/Edit hidden vs CSV `Cage_Location`;
  `SEAM-11-8` birth date ISO / US numeric / written; `SEAM-11-9` label-only tattoo/tag ID/name.
- **Source anchors:** `src/components/herd/AnimalProfileView.tsx:596` (breed+variety merge),
  `:823-836` (`Show Legs / GC` `effectiveLegs` and `GC #` short label), `:897-898` (`[Archived]`
  parent), `src/components/herd/HerdListCard.tsx:177,345` (breed+variety merge);
  `src/domain/showResults.ts:419,436` (`GC #` short label); `src/components/ELegsScreen.tsx`
  (legs rule sentence); `src/components/AnimalEditorModal.tsx:1264,1304,1406,1422`
  (`Weight (decimal lbs)`, `Show Legs Won`, `Registration #`, `Grand Champion #`);
  `src/components/breeding/BreedingLedgerSection.tsx:165` (dam × sire);
  `src/components/BreedingScreen.tsx:414` and
  `src/components/breeding/PairingLoggerSection.tsx:162,168` (sire × dam);
  `src/domain/csvExport.ts:121-123` (`Grand_Champion_No`, `Show_Legs`, `Cage_Location`);
  `src/domain/humanAttentionRegister.ts:440` (open leg-count register row).
- **Walk change:** this findings page, 34 original screenshots under
  `docs/agent/state/module-seams-2026-12-16/`, one `docs/README.md` row, job 11 marked done in
  `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`), and one `bo` wire entry. The follow-up fix `e711e53bc` changed
  source, tests and one decision row; this docs update adds the 16 fixed-screen PNGs and the
  old/new notes above. No gate, ceiling, budget, prompt, scorecard, deploy file, keep-off list or
  `AskKim/Pedigree` changed.
- **Next job revealed:** idle-work job 13 (the QR handoff), still open; the leg-count rule stays
  open in the owner register until Bo or Kim decides.
