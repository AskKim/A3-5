SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — one record end to end (ONE-RECORD-END-TO-END-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `ONE-RECORD-END-TO-END-1`, idle work shape 11 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: follow one record across every keeper screen and name every seam where two screens disagree about a field.
**Base:** fresh `AskKim/A3-5` `origin/main` `59cd15ce` (`59cd15cea`).
**Record:** sample rabbit `Copper Creek Crimson Clover` (`NZR-202`, sample id `seed-rabbit-dam`), from the Rabbit sample herd (`buildSampleDataForSpecies('Rabbit')`, 293 animals / 327 records) loaded through Getting Started → `Explore with a sample herd`.
**Build stamp (walk):** keeper build served from `dist/` at base `/`: `assets/index-BQc-gW9b.js`, `commit: 59cd15ce`, `builtAt: 2026-12-21T13:04:33.866Z`, `appVersion: 0.1.0-alpha.3`, `dev: false`. Walked at 390 × 844 in headless Chromium 159 through Playwright.
**Build stamp (after the fix):** keeper rebuild from the same base: `assets/index-BmjXeiRl.js`, `commit: 59cd15ce`, `builtAt: 2026-12-21T13:24:01.528Z`, `appVersion: 0.1.0-alpha.3`, `dev: false`.

## PART 1 — FOR HUMANS

### The record

| Field | Value on the sample record |
| --- | --- |
| Name | Copper Creek Crimson Clover |
| Ear / ID | NZR-202 |
| Breed · variety | New Zealand — Red |
| Sex | Doe |
| Date of birth | Feb 23, 2026 |
| Weight | 10 lb 12 oz |
| Photo | none: the sample seeds one placeholder photo, on the junior female Copper Creek Ruby Rose (NZR-301) only |
| Breedings | `Bred` with Copper Creek Firestorm (bred Nov 22, 2026, due Dec 23, 2026); `Weaned` litter with the same buck (bred Aug 17, 2026, kindled Sep 17, 2026, 6 live / 5 weaned, 2 kits in the herd) |
| Note | `Attentive doe currently bred for upcoming kindling.` |
| Other | Reg `REG-NZR-9208`; breeder Copper Creek Rabbitry; owner My Workspace; 2 show legs; 0.00% Wright COI (Outcross); 14/14 3-gen ancestors named; kits Copper Creek Blaze (NZR-302) and Copper Creek Ruby Rose (NZR-301); sire Copper Creek Red Baron (NZR-101) [Archived]; dam Cinnamon Hollow Ember (NZR-104) |

### Screens at 390 × 844 and what each shows (build `assets/index-BQc-gW9b.js`, `59cd15ce`, built 2026-12-21T13:04:33.866Z)

| Screen | Name · ID | Breed · variety | Sex | DOB | Weight | Photo | Breeding | Note | COI / other |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home — All Species | name only in Week Ahead alert: `Copper Creek Crimson Clover (Due in 2 days)` | — | — | — | — | — | — | — | `1 Doe Due Soon`; `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover` |
| Dashboard — Rabbit Hub | name in pairing title and 5 task titles | — | — | — | — | — | `Copper Creek Crimson Clover × Copper Creek Firestorm · Bred · COI 12.50%`; `Bred Nov 22, 2026 · Expected Kindling: Dec 23, 2026` | — | — | — |
| Herd — row | `Copper Creek Crimson Clover` / `NZR-202`; `Sample` chip | `Doe · New Zealand — Red · Active` | Doe | — | `10 lb 12 oz` | none | — | — | `COI 0.0% · 14/14` |
| Herd — search `Crimson` | same row; 1 record | same | same | — | same | none | — | — | same |
| Animal record | `NZR-202 · Rabbit · Active`; name; `Sample` absent | `Doe · New Zealand — Red` | Doe | `Birth Date Feb 23, 2026` | `10 lb 12 oz`; journal entry `Adult Weight at Rebreed Check` `10 lb 12 oz` dated `Dec 14, 2026` | `Animal Photos (0)` + dropzone | `Bred` `Bred Nov 22, 2026 · Due Dec 23, 2026 · Kindling: not yet`; `Weaned` `Bred Aug 17, 2026 · Due Sep 17, 2026 · Kindling: Sep 17, 2026` | `Memo Pad: Attentive doe currently bred for upcoming kindling.` | `Wright COI 0.00% (Outcross)`; `14/14 3-gen ancestors named (100%)`; `REG-NZR-9208`; `2 legs`; `2 legs to GC`; `Shows: 0`; `67% toward 3-leg GC`; kits `(2)`; sire/dam with `[Archived]` on sire |
| Edit animal (modal) | `Animal Name *` name; `ID` `NZR-202` | `New Zealand` / `Red` in two fields | Doe (radio) | three numeric fields `02` / `23` / `2026` | `10.12` with unit `lb + oz (10.5)` | `+ Choose photos` | — (not in editor) | unlabeled textarea under `More details (optional) — genetics, registry numbers and notes` | `Herd Status` Active; parents `Copper Creek Red Baron (NZR-101)` and `Cinnamon Hollow Ember (NZR-104)`; `REG-NZR-9208`; breeder; owner |
| Pedigree — subject `Copper Creek Crimson Clover (NZR-202) — Doe` | name + `(NZR-202) — Doe`; subject card `Copper Creek Crimson Clover` / `NZR-202 · Red · 10 lb 12 oz` / `Doe` / `REG-NZR-9208` | variety only in card subline (`Red`) | Doe | — | `10 lb 12 oz` | none | — | — | `Inbreeding (COI): 0.00% (Outcross) · Known 3-Gen: 14/14 (100%)`; `Show Honors: 2 legs`; `Kit (2): ♂ Copper Creek Blaze (NZR-302)` / `♀ Copper Creek Ruby Rose (NZR-301)`; target 4-Gen, showing 3-Gen |
| Breeding Record — logger select | `Copper Creek Crimson Clover (NZR-202)` under Dam (Doe) | — | Doe | — | — | — | — | — | — |
| Breeding Record — ledger | pairing title `Copper Creek Crimson Clover × Copper Creek Firestorm` | — | — | — | — | — | `Bred · Inbreeding (COI) 12.50%`; `Bred Nov 22, 2026 · Due Dec 23, 2026`; `Weaned` entry with `6 live / 0 stillborn / 5 weaned · 2 kits in the herd` | ledger note: `Repeat pairing of NZR-201 × NZR-202 following strong prior kit litter.` | `Inbreeding (COI) 12.50%` |
| Bench — queue item 3 and selected card | `Copper Creek Crimson Clover` / `NZR-202` | `New Zealand · Red`; queue `Doe · 10 lb 12 oz` | Doe | — | `Current: 10 lb 12 oz` | none | — | — | status `Active`; `Latest: None` BCS; `Last: Never logged` nail trim |
| Tasks — Rabbit | 5 open tasks name her, e.g. `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover` | — | — | — | — | — | `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)` `Due Dec 23, 2026`; `Remove & Clean Nestbox` `Due Jan 13, 2027`; `Rebreed Readiness Check: Copper Creek Crimson Clover` `Due Jan 20, 2027`; `Wean Kits` `Due Feb 3, 2027` | — | `Overdue: Dec 19, 2026` on the pre-kindling task |
| Memo Pad — Rabbit | — | — | — | — | — | — | — | shows the species pad (`Sample Rabbit notes.`, 225 chars), **not** the animal note | Last saved Dec 21, 2026 |
| Import/Export — Exporters subject lists (Formal Pedigree and Animal Transfer) | `Copper Creek Crimson Clover (NZR-202) · Rabbit` | — | — | — | — | — | — | — | no status for an active animal; retired animals add `[Retired]`; counts `293 animals · 3 breedings · 1 species · 7 tasks · 1 photo` |
| Formal Pedigree preview / exported `.HTM` (`pedigree-nzr-202-5gen-2026-12-21.htm`, default depth) | `Name: Copper Creek Crimson Clover`; `ID: NZR-202` | **`Breed & Variety: New Zealand Red`** (no dash; fixed this turn) | `Sex: Doe` | `DOB: Feb 23, 2026` | `Weight: 10 lb 12 oz` | none | — | — | `Reg #: REG-NZR-9208`; `Legs / GC: 2 legs`; `Genotype: Aa BB CC Dd ee ww`; `Wright COI: 0.00% (Outcross)`; `Official 5-Generation Rabbit Pedigree Certificate · This document holds 5 generations.` |
| Pedigree PDF builder (same record) | same subject fields | `Breed & Variety: New Zealand — Red` (already used `formatBreedVariety`) | Doe | `DOB: Feb 23, 2026` | weight in the chosen unit | — | — | — | same COI format |
| Birth Certificate (`Pet Birth Certificate — Copper Creek Crimson Clover`) | name; `IDENTIFICATION / EAR ID` `NZR-202` | prose `a Red New Zealand (Doe)`; `BREED & COAT VARIETY` `New Zealand · Red` | Doe | `BIRTH DATE` `Feb 23, 2026` | `RECORDED WEIGHT` `10 lb 12 oz` | none | — | — | `FATHER (BUCK) Copper Creek Red Baron (Red)`; `MOTHER (DOE) Cinnamon Hollow Ember (Broken Red)`; `Companion Birth Record Issued Dec 21, 2026` |
| Reports | not in the keeper build: `/reports/` shows `Reports is not switched on in this build.` | — | — | — | — | — | — | — | certificate surfaces are the record buttons and the formal pedigree export |

### Seams found

| # | Seam | Where | What disagrees | Fixed? |
| --- | --- | --- | --- | --- |
| 1 | Breed + variety separator missing on the formal pedigree `.HTM` | `Formal Pedigree` exported `.HTM` vs Herd / record / Edit / Pedigree / Bench / PDF pedigree builder | `.HTM`: `Breed & Variety: New Zealand Red` reads like one breed name. Every screen and the PDF builder: `New Zealand — Red`. | **Fixed** (one-line format bug) |
| 2 | COI decimal places | Herd vs every other screen | Herd row: `COI 0.0%` (1 decimal). Record `Wright COI 0.00%`, Pedigree `Inbreeding (COI): 0.00%`, Breeding ledger `Inbreeding (COI) 12.50%`, Dashboard `COI 12.50%` (2 decimals). | No — needs a wording/format call |
| 3 | Same word `COI` for two different numbers | Herd + record vs Dashboard + Breeding ledger | Herd `COI 0.0%` and record `Wright COI 0.00%` are the animal's own inbreeding. Dashboard `Bred · COI 12.50%` and ledger `Inbreeding (COI) 12.50%` are the projected pairing COI of her mating with Firestorm. The record's Breeding cards show no pairing COI at all. | No — needs a label call |
| 4 | Breeding due-date label | Animal record + Breeding ledger vs Dashboard hub; Home relative | Record and ledger: `Due Dec 23, 2026`. Dashboard: `Expected Kindling: Dec 23, 2026`. Home: `(Due in 2 days)`. | No — needs a wording call |
| 5 | Animal note called `Memo Pad` | Animal record vs Edit animal vs Memo Pad screen | Record labels the animal note `Memo Pad: …`. Edit shows the same text in an unlabeled textarea under `More details (optional) — genetics, registry numbers and notes`. The Memo Pad screen is the species-wide pad and does not show this note. | No — needs a wording call |
| 6 | Birth-date order | Edit animal vs read screens | Edit uses three numeric fields `02` / `23` / `2026` (month / day / year). Record, formal pedigree and Birth Certificate read `Feb 23, 2026`. | No — date input format |
| 7 | Weight notation | Edit animal vs read screens | Edit shows `10.12` in a field with unit `lb + oz (10.5)`. Herd, record, Pedigree, Bench, certificates read `10 lb 12 oz`. | No — documented ARBA dot notation |
| 8 | Parent identification | Record / Edit / Pedigree vs Birth Certificate | Record parents: `Copper Creek Red Baron (NZR-101) [Archived]` and `Cinnamon Hollow Ember (NZR-104)`. Certificate: `FATHER (BUCK) Copper Creek Red Baron (Red)` and `MOTHER (DOE) Cinnamon Hollow Ember (Broken Red)` — variety in the brackets instead of ear ID, and different parent labels. | No — keepsake choice |
| 9 | Birth Certificate breed wording | Birth Certificate vs screens | Prose `a Red New Zealand (Doe)` and `New Zealand · Red`; all screens `New Zealand — Red`. It has a separator, unlike seam 1. | No — keepsake wording |
| 10 | Two weights on one record after a weight edit | Animal record Weight card vs the same record's Care Journal | Edited Weight `10.12` → `11 lb 4 oz`. Weight card, Herd row, Pedigree card, Bench current weight and Bench queue all read `11 lb 4 oz`. The dated `Dec 14, 2026` care-log entry keeps its recorded `10 lb 12 oz`. | No — dated history; the entry is not updated by the animal edit |
| 11 | Pedigree card hides the breed; kit list differs | Pedigree card vs Herd/record; record kit line vs Pedigree kit line | Pedigree card subline: `NZR-202 · Red · 10 lb 12 oz` (variety only, breed hidden). Record: `Kits recorded (2): Copper Creek Blaze (NZR-302) · Copper Creek Ruby Rose (NZR-301)`; Pedigree: `Kit (2): ♂ Copper Creek Blaze (NZR-302)` / `♀ Copper Creek Ruby Rose (NZR-301)` (adds sex symbols). | No — display choice |

### Edit check (browser profile only, no repo data)

On the same 390 × 844 profile I changed Weight on Edit animal from `10.12` to `11.04` and appended `Walk edit note.` to the note, then saved. Results: record Weight `11 lb 4 oz` and new note shown; save banner `Copper Creek Crimson Clover (NZR-202) saved.`; Herd row `11 lb 4 oz`, and the `Sample` chip disappears for this record (the Herd `Sample only (11)` filter becomes `(10)`; by design, the first owner edit removes sample provenance); Pedigree card `11 lb 4 oz`; Bench `Current: 11 lb 4 oz` and queue `Doe · 11 lb 4 oz`; Edit reopened with `11.04` and the new note. The Care Journal entry kept the old `10 lb 12 oz` (seam 10). No other screen showed a stale value.

### The one fix

**Seam 1 — formal pedigree `.HTM` breed line.** `src/domain/syncExportBuilders.ts` printed `New Zealand Red` by joining breed and variety with a space. The PDF builder (`src/domain/pdf/pedigreePdf.ts:168`) and every keeper screen already join them with ` — ` through `formatBreedVariety`. The `.HTM` line now calls `formatBreedVariety(subject.breed, subject.variety)` as well, so a blank variety also drops the stray trailing space. A check in `src/domain/__tests__/syncAndExports.test.ts` failed first on the old code (1 failed / 22 passed), then passed after the change (23/23). On the rebuilt keeper build `assets/index-BmjXeiRl.js` (`59cd15ce`, built 2026-12-21T13:24:01.528Z) a fresh export at 3 generations downloaded `pedigree-nzr-202-3gen-2026-12-21.htm` with `Breed &amp; Variety:</strong> New Zealand — Red`.

**Next job:** one wording-and-format row to settle seams 2–4 — the COI label and decimal places across Herd, record, Pedigree, Breeding Record and Dashboard, and the breeding date label `Due` vs `Expected Kindling` — then re-walk this record on the same screens.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** fresh browser profile, Getting Started → `Explore with a sample herd` (Rabbit only) → keeper build served from `dist/` at base `/`; 390 × 844, isMobile, hasTouch, DPR 2, headless Chromium 159. Each screen captured as a full-page screenshot and control list; fields read from the rendered page. `/herd/`, `/breeding/`, `/bench/`, `/pedigree/`, `/tasks/`, `/memo/`, `/import-export/` were opened directly and through the bottom nav. The record was opened from the Herd row; Edit was closed with Escape; saving changed only the browser profile.
- **Screens walked:** Home, Dashboard (Rabbit Hub), Herd (row + search `Crimson`), Animal record, Edit animal, Pedigree (subject picked in `#pedigree-subject-select`), Breeding Record (logger + ledger), Bench (queue + selected #3), Tasks, Memo Pad, Import/Export (Formal Pedigree and Animal Transfer subject selects + Formal Pedigree `.HTM` download), Formal Pedigree preview, Birth Certificate (preview iframe + downloaded `.HTM`), Reports direct URL. `/reports/` is hidden in the keeper build (`MODULE_STATUS.reports = hidden`).
- **Running notes:** the headless Chromium fallback for `JetBrains Mono` collapses the weight line to 0 height until the page is re-laid out by a full-page screenshot; screenshots at 390 × 844 show the weight, and full-page `.innerText` after the screenshot includes it. This is a headless font-fallback artifact, not an app seam.
- **Fix source lines:** `src/domain/syncExportBuilders.ts:445` (`Breed &amp; Variety` line, now `formatBreedVariety(subjectBreedName, subject.variety)`; import added at line 16); comparison `src/domain/pdf/pedigreePdf.ts:168`; screens `formatBreedVariety` in `src/domain/models/helpers.ts:591`; test `src/domain/__tests__/syncAndExports.test.ts` (new assertion `Breed &amp; Variety:</strong> New Zealand — Red`).
- **Source lines for open seams:** COI 1 decimal `src/components/herd/HerdListCard.tsx:389-393`; record COI label `src/components/herd/AnimalProfileView.tsx:825`; record `Memo Pad:` `src/components/herd/AnimalProfileView.tsx:1429`; record breeding `Due` `src/components/herd/AnimalProfileView.tsx:1012-1013`; ledger COI `src/components/breeding/BreedingLedgerSection.tsx:194-195`; dashboard `Expected Kindling` `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:126-131`; Birth Certificate breed/parents `src/domain/alternativeCertificates.ts:194-203, 222-231`; Edit date/weight/note `src/components/AnimalEditorModal.tsx:1363-1364, 1637`.
- **Nothing else changed:** no route, storage, gate, ceiling, bundle budget, prompt, release file or deploy. No staging file changed.

### Checks

| Check | Exit | Result |
| --- | --- | --- |
| `npx vitest run src/domain/__tests__/syncAndExports.test.ts` (red first) | 1 | 1 failed / 22 passed — new breed-line assertion failed on the old code |
| `npx vitest run src/domain/__tests__/syncAndExports.test.ts src/components/__tests__/crossbreedHidden.render.test.tsx src/domain/__tests__/pdfExporter.test.ts` | 0 | 3 files / 44 passed |
| `npx tsc --noEmit` | 0 | PASS |
| `npm run build` | 0 | keeper build `assets/index-BmjXeiRl.js` (`59cd15ce`, built 2026-12-21T13:24:01.528Z) |
| `npm run verify:gates` | 0 | PASS |
| `git diff --check` | 0 | clean |
| Browser re-export at 390 × 844 on the rebuilt keeper build | 0 | `Breed &amp; Variety:</strong> New Zealand — Red` in the downloaded `.HTM` |
