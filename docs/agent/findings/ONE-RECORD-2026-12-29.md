# One record end to end: Oakridge Juniper

**Build walked:** production keeper build `436c9918 / index-rdU3w3vJ.js` (`builtAt 2026-12-29T11:24:09.357Z`, `dev false`), served locally on port 3009.
**Walk date:** 2026-12-29
**Shape:** 11 — one record followed end to end across every screen that shows it.

## PART 1 — FOR HUMANS: what the screens say

### The record and its setup

Farm: `Oakridge Warren`. Species: Rabbit only. Fresh workspace started at onboarding `Add your first animal`.

Focal animal: **Oakridge Juniper**, ear number `JN-303`, Doe, Holland Lop, Chestnut Agouti, born Jan 15, 2025, weight `1,640 g`, owner `Oakridge Warren`, breeder unset. Two supporting records were created because both parents are required: sire **Oakridge Atlas** (`AT-101`, Buck, Holland Lop, Chestnut Agouti, `1,850 g`) and dam **Oakridge Willow** (`WL-202`, Doe, Holland Lop, Chestnut Agouti, `1,720 g`). Only Oakridge Juniper is the focal animal; the walk was not repeated with a second animal.

Real detail added to the focal record:

- One photo uploaded from `public/splash/320x568-2x.png`; Animal screen says `Cover Photo 640×1136 · 1.8 KB (-49%)`, Import/Export says `Stored Photos 1 photo · 1.8 KB`.
- One note: `Ear tag checked at kindling.` (shown as `Rabbit Note: Ear tag checked at kindling.`).
- One care journal entry: `Routine health check; coat clear.` dated `Dec 29, 2026 · Health / Vet`.
- One breeding between the focal animal's parents: Oakridge Willow × Oakridge Atlas, bred Dec 15, 2024, notes `Quiet morning pairing.`.
- One kindling for that breeding: Jan 15, 2025, `1 live / 0 stillborn / 0 weaned · 1 kit in the herd`, notes `One healthy kit; nest clean.`, with `Add these kits to the herd` unchecked.
- One archive-and-restore trip for the focal animal. Archive toast: `Moved 1 animal to Archived (retained for pedigrees).` Restore toast: `Moved 1 animal back to Active Herd. Details cleared by a delete stay cleared.` Final state: Active.

Final workspace counts on the screens: 3 Active rabbits (1 buck, 2 does), 0 archived, 1 breeding, 1 kindling, 6 tasks (5 open, 1 done), 1 photo, 1 care log.

### Numbered rows — disagreements between screens

1. **Field: 3-generation ancestor count / status on the Pedigree subject card**
   - **Screen A — Animal screen (Oakridge Juniper):** `2/14 3-gen ancestors named (14%) · incomplete pedigree`; the same Animal screen also says `Not recorded` for breeder and `Breeder: Not recorded · Owner: Oakridge Warren`.
   - **Screen B — Pedigree screen, Oakridge Juniper subject card:** `Missing: 3-Gen 2/14` (card title: `ARBA registration blocked: Incomplete 3-gen lineage (2/14 ancestors)`). The same Pedigree screen header says `Known 3-Gen: 2/14 (14%)`, `Incomplete pedigree (2/14 3-gen ancestors recorded) — 0.00% reflects missing ancestry.`, and `13 still needed: 1 recorded animal missing ARBA fields · 12 empty Gen 1–3 ancestor slots in the tree`.
   - **Which is right and why:** `2/14` is the number **known/named**, not missing. Animal screen and the Pedigree header beat the card's word `Missing:`: 2 of 14 ancestors are recorded and 12 slots are empty. The card's `Missing: 3-Gen 2/14` reads as 2 missing, which contradicts the same screen's `12 empty Gen 1–3 ancestor slots`. **One small fix named here:** change the Pedigree card prefix from `Missing:` to `Known:` (or show the missing count `12/14`). **Status: FIXED 2026-12-29** — the Pedigree subject card now reads `Known 3-Gen: 2/14` (old: `Missing: 3-Gen 2/14`); card title and registration-blocked wording are unchanged.

2. **Field: Sex**
   - **Screen A — Animal screen (Oakridge Juniper):** `Doe · Holland Lop — Chestnut Agouti · Birth Date Jan 15, 2025`. Other rabbit screens agree: Herd row `Doe`; Pedigree subject card `Doe`; Birth Certificate `SEX Doe`; formal print preview `Sex: Doe`; Bench row `Doe · 1,640 g`; emergency table for the parents likewise uses `Doe`/`Buck` on their normal screens.
   - **Screen B — Emergency Print Summary — Rabbit (opened from Pedigree → Emergency Summary):** table row `Oakridge Juniper` / `JN-303` / `Female` / `S: Oakridge Atlas (AT-101) · D: Oakridge Willow (WL-202)` / `2025-01-15` / `Active`; the parent rows in the same table say `Male` for Oakridge Atlas and `Female` for Oakridge Willow.
   - **Which is right and why:** `Doe` for the rabbit focal animal (and `Buck`/`Doe` for the parents) is right for this rabbit record and matches every other rabbit screen. The Emergency Print Summary uses human-sex words `Male`/`Female` under a `Rabbit` title, so its vocabulary disagrees with the same field everywhere else. The underlying sex is not reversed; the keeper-facing term is the seam. **Status: FIXED 2026-12-29** — Emergency Print Summary now shows `Buck` and `Doe` (old: `Male` and `Female`); no other print wording, layout or column changed.

**Row count:** 2. **Seam count:** 2. **Rows named as one small fix:** 1 (row 1). **Rows fixed:** 2 (rows 1 and 2).

### Screens and values that agreed (no seam)

- **Herd list:** `Oakridge Juniper` / `JN-303` / `Doe · Holland Lop — Chestnut Agouti · Active` / `1y 11m` / `3G: 2/14` / `1,640 g` / `COI 0.0% · 2/14`; summary `Active (3)`, `Archived (0)`, `Bucks (1)`, `Does (2)`, `Adults (3)`, `Juniors (0)`, `Kits (0)`, `No Photo Yet (2)`, `Select All Shown (3)`.
- **Animal screen (Oakridge Juniper):** `JN-303 · Rabbit · Active`; `Oakridge Juniper`; `Doe · Holland Lop — Chestnut Agouti · Birth Date Jan 15, 2025`; `Breeder: Not recorded · Owner: Oakridge Warren`; `Weight 1,640 g`; `Wright COI 0.00% (Outcross)`; `2/14 3-gen ancestors named (14%) · incomplete pedigree`; `Registration / GC Unregistered`; `Show Legs / GC 0 legs`; `Animal Photos (1)`; `Cover Photo 640×1136 · 1.8 KB (-49%)`; `Parents and Offspring` Sire `Oakridge Atlas (AT-101)`, Dam `Oakridge Willow (WL-202)`; `Weights & Care Journal (1 entry)` with `Routine health check; coat clear.` and `Dec 29, 2026 · Health / Vet`; `Lifetime Highlights (2)` including `Life Born Jan 15, 2025` and `Rabbit Note: Ear tag checked at kindling.`.
- **Pedigree screen:** picker `Oakridge Juniper (JN-303)`; `Inbreeding (COI): 0.00% (Outcross)`; `Known 3-Gen: 2/14 (14%)`; `Not eligible for ARBA show registration yet — 2/14 Gen 1–3 ancestors named`; subject `Oakridge Juniper`, `JN-303 · Chestnut Agouti · 1,640 g`, `Doe`; parents card Atlas `AT-101 · Chestnut Agouti · 1,850 g` `Buck`; Willow `WL-202 · Chestnut Agouti · 1,720 g` `Doe`; `Target 4-Gen (showing 3-Gen)`, `(15/31 cards rendered)`.
- **Birth Certificate preview:** `Certificate of Birth / Official Companion Rabbit Birth Record`; `This certifies the birth of Oakridge Juniper, a Chestnut Agouti Holland Lop (Doe), born on Jan 15, 2025.`; `BIRTH DATE Jan 15, 2025`; `BREED & COAT VARIETY Holland Lop · Chestnut Agouti`; `SEX Doe`; `IDENTIFICATION / EAR ID JN-303`; `SPECIES Rabbit`; `RECORDED WEIGHT 1,640 g`; `SIRE (BUCK) Oakridge Atlas (Chestnut Agouti)`; `DAM (DOE) Oakridge Willow (Chestnut Agouti)`; `Companion Birth Record Issued Dec 29, 2026`; `Privacy mode: Breeder contact info & pricing omitted.`.
- **Formal pedigree print preview (Animal → Print or save PDF):** `Oakridge Warren`; `Official 5-Generation Rabbit Pedigree Certificate · This document holds 5 generations.`; `Generated Dec 29, 2026 · Wright COI: 0.00% (Outcross)`; `Name: Oakridge Juniper`; `ID: JN-303`; `Breed & Variety: Holland Lop — Chestnut Agouti`; `Sex: Doe`; `DOB: Jan 15, 2025`; `Weight: 1,640 g`; Sire `Oakridge Atlas / ID: AT-101`; Dam `Oakridge Willow / ID: WL-202`; `Breeder Signature: ____ Date: ____`.
- **Breeding Record ledger and Breeding Certificate:** `Rabbit Breeding & Kindling Ledger (1)`; `Oakridge Willow × Oakridge Atlas · Kindled · Inbreeding (COI) 0.00%`; `Bred Dec 15, 2024 · Due Jan 15, 2025 · Kindling: Jan 15, 2025 · 1 live / 0 stillborn / 0 weaned · 1 kit in the herd`; `One healthy kit; nest clean.`. Certificate: `Breeding Certificate / Oakridge Warren · Rabbit Service Record`; `Record ID: 16b9ddbc-a82c-4608-9d9a-b2a36e3453bb`; SIRE `Oakridge Atlas / ID: AT-101 / Breed & Variety: Holland Lop · Chestnut Agouti / Reg # / GC #: Unregistered / Breeder: not set / Owner: Oakridge Warren`; DAM `Oakridge Willow / ID: WL-202` with the same values; `SERVICE / BRED DATE Dec 15, 2024`; `EXPECTED KINDLING Jan 15, 2025`; `ACTUAL KINDLING DATE Jan 15, 2025`; `BREEDING STATUS Kindled`; `PROJECTED INBREEDING (COI) 0.00%`; `STUD / SERVICE FEE None / On-Site Pairing`; `KINDLING OUTCOME 1 Live · 0 Stillborn · 0 Weaned`; `GESTATION WINDOW 31 days`; `WEAN TARGET 42 days post-kindling`; breeder notice `Breeder name is not set. Add it in Settings → Farm & Breeder Identity → Breeder Name so it prints on this certificate.`; `Issued Dec 29, 2026`.
- **Parents' Animal screens (supporting records only):** both `Kits recorded (1): Oakridge Juniper (JN-303)`. Willow `Production Scorecard` `Rested (713d) / Confirmed litters 1 / Live born 1 / Weaned 0 / Survival 0% / Best litter 0 weaned / Avg weaned — / Last litter 713d ago`; Atlas `Production Scorecard` `Confirmed litters 1 / Live born 1 / Weaned 0 / Survival 0% / Best litter 0 weaned / Avg weaned — / Last litter 713d ago`. These agree with the ledger's `1 live / 0 stillborn / 0 weaned` and Jan 15, 2025 kindling; `Survival 0%` is the app's derived scorecard figure and no other screen states a different survival value.
- **Dashboard and summary strips:** `Rabbit Herd 3 (3 active)`; `Kindlings 1 active`; `Open Tasks 5`; card `Upcoming Kindlings & Breeding Record` shows `Oakridge Willow × Oakridge Atlas / Kindled · COI 0.00% / Bred Dec 15, 2024 · Kindling: Jan 15, 2025 · 1 live kits · 1 kits in the herd`; `Clear Non-Testing Data (3 rabbits, 1 breeding, 6 tasks, 1 photo, 1 care log)`; `Delete All Rabbit Records (12)`; Tasks `Open (5) Done (1)`. All Species home: `Species 1 / Gestations 0 / Open Tasks 5 / Startup Home`; `Week Ahead — Next 7 Days 5 overdue · 0 today · 0 upcoming`; `Species (1) Rabbit`; memo `5 DUE / OVERDUE TASKS`. Bench: `Bench Queue: 3 animals`, `0 / 3 logged this session (0%)`, `#1 Oakridge Atlas (AT-101) Buck · 1,850 g Selected`, `#2 Oakridge Juniper (JN-303) Doe · 1,640 g Pending`, `#3 Oakridge Willow (WL-202) Doe · 1,720 g Pending`.
- **Import/Export:** `All Records 3 animals · 1 breeding / 1 species · 6 tasks`; `Stored Photos 1 photo · 1.8 KB`; `Local Backups 4 Backup Copies / 1 saved locally · 3 rolling`; export scope `All Livestock Species (3)` / `Rabbit (3 animals)`; `Pedigree Depth 3 Generations (Standard 1-Page)`; subject dropdown lists `Oakridge Atlas`, `Oakridge Juniper`, `Oakridge Willow`. The older monthly backup snapshot (`1 animal · 0 photos · 2.0 KB`) has an earlier timestamp than the three rolling backups (`3 animals · 1 photo · 1 species · 8.4 KB`); it is an earlier snapshot, not a current-count disagreement. The label `All Livestock Species (3)` sits beside `1 species` on the same Import/Export screen; it is a scope label rather than a second screen's field value, so it is not counted as a seam row.

Fields that are simply absent on a screen (for example Pedigree cards show variety without breed, Breeding Certificate does not name the kit, Birth Certificate omits breeder/owner under privacy mode, Emergency Summary omits breed/weight) are omissions, not contradictory values, and are not counted as seams.

## PART 2 — FOR AI / DEVELOPERS

### Method and screens read

The walk used the production keeper build `436c9918 / index-rdU3w3vJ.js` (`builtAt 2026-12-29T11:24:09.357Z`, `dev false`) served from a local static server on port 3009. Browser storage, service worker and caches were cleared before loading the build. All values above were read from rendered screen text; no database contents or source-code values were used to infer a record value.

Screens and strips read on the same focal record:

1. Herd list and herd summary cards.
2. Animal screen for Oakridge Juniper (including Parents and Offspring, Animal Photos, Weights & Care Journal, Lifetime Highlights, Print or save PDF).
3. Parents' Animal screens for Oakridge Atlas and Oakridge Willow (supporting records; Kits recorded and Production Scorecard strips).
4. Pedigree screen (subject picker, COI/known-ancestor summary, ARBA gap summary, pedigree cards, Emergency Print Summary modal).
5. Birth Certificate preview from the Animal screen.
6. Breeding Record ledger, Breeding Certificate preview, and breeding/kindling counts from the same breeding.
7. Formal pedigree print preview from the Animal screen's Print or save PDF action.
8. Dashboard (herd/kindling/task counts and Upcoming Kindlings & Breeding Record card) and All Species home summary strip.
9. Bench queue.
10. Import/Export top counts, stored photos, local backup list, export scope and pedigree depth.

### Limits

- One focal animal only; supporting parent records exist because the record requires both parents. No second animal walk was performed.
- Only rendered screen text was read; exports, ZIP backups and PDF downloads were not opened or inspected.
- No source code or database was read for values during the original walk. The follow-up fix changed only the two wording places recorded in rows 1 and 2.
- No new automated test was added.
- Touch/keyboard/screen-reader behavior and narrow/mobile layouts were not re-walked for this shape.
- The older monthly backup snapshot is not treated as a current record count because its timestamp is earlier than the rolling backups.
- Rows 1 and 2 were fixed after the walk; row 1 was the one small fix named in the original walk.
