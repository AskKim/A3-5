SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — TWO-TAB-OVERWRITE-FIELDS-2: overwrite alert lists exactly the fields it writes (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `TWO-TAB-OVERWRITE-FIELDS-2` from `AskKim/staging` `plans/workorder-two-tab-overwrite-fields-2.yaml`; claim `freebuff/b817bfa267a888f20c373f7a` in `AskKim/staging` `claims/freebuff-b817bfa267a888f20c373f7a.md`.
**Base:** fresh `AskKim/A3-5` `origin/main` `786690827`; fix code commit `c2ab33261`; merge `19c131398` on `AskKim/A3-5` `main`.
**Build walked:** landed-tree build (`npm run build`, base `/`), entry `assets/index-CAAjGvra.js`, `builtAt` `2026-12-23T01:13:13.278Z`, `commit` `e533c969`, `appVersion` `0.1.0-alpha.4`, `dev` false, PWA precache 125 entries / 4649.82 KiB; the walk itself ran on commit `c2ab33261` before merge `19c131398`, on the pre-merge build (`assets/index-DVvbNI1h.js`, 125 entries / 4648.87 KiB), served on loopback `http://127.0.0.1:3030/` (`npm run preview`).
**Browser:** Playwright headless Chromium. Fresh browser context for each width and each run. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport, DPR 1. Workspace started empty through Getting Started (`My Workspace`, Rabbit), then one rabbit `Maple Seed` `TT-1` was added in tab one with Cull flag on and cull kind Soft (the base needs a cull kind to change). Two real tabs opened the animal at `/herd/` through `Cull list`, both opened `Edit`, then tab one saved first. 0 console errors and 0 page errors in all walks.
**Outcome:** **The conflict alert now names exactly the fields `Overwrite With My Edits` changes, read from the write itself.** At both widths run one reads `Changed here too: Name, Weight, Cull Kind.` before overwrite and then stores `Maple Seed Two`, Soft cull and `Unweighed`; run two reads `Changed here too: Name.` and does not name `Ignored Conflicts`. No keeper sentence is new or reworded; only the list of field labels after `Changed here too:` now comes from the overwrite candidate. No new screen, setting, gate, cap, ceiling or deploy file changed.

## PART 1 — FOR HUMANS

### How run one reached the conflict alert

The order's run one wording has tab one change cull kind and Weight and tab two type only Name. That is disjoint field work: at both widths it opened no alert, showed toast `Maple Seed Two (TT-1) saved. Merged concurrent updates (Weight).`, and kept tab one's Hard cull and `7 lb 4 oz`. To reach the conflict alert and the overwrite, run one below has tab one also change Name to `Maple Seed One` while tab two types Name `Maple Seed Two`. Run two keeps the ordered wording: tab one changes Name only and tab two types Name.

Before this fix, run one would show only `Changed here too: Name, Weight.` because `cullKind` was outside the merge field list; after the fix the same run shows `Changed here too: Name, Weight, Cull Kind.` before the overwrite.

### Run one — cull kind and Weight in tab one, Name collides; both widths

Base animal: `Maple Seed` `TT-1`, Doe, Active, culled with cull kind Soft, Weight `Unweighed`. Tab one changed Name to `Maple Seed One`, Weight to `7.04`, and cull kind to Hard, then pressed `Save Rabbit`. Tab two (opened before tab one saved) typed Name `Maple Seed Two` and pressed `Save Rabbit`.

- **Tab one after its save:** toast `Maple Seed One (TT-1) saved.`; profile `TT-1 · Rabbit · Active · Hard cull (terminal)`, `Maple Seed One`, `Hard cull — terminal (Dec 23, 2026)`, Weight `7 lb 4 oz`.
- **Tab two conflict alert, in full:** `This animal changed in another tab.` / `Reload This Animal throws away what you typed and loads the saved copy.` / `Overwrite With My Edits saves what you typed. Your typed entries are kept.` / `Changed here too: Name, Weight, Cull Kind.` with buttons `Reload This Animal` and `Overwrite With My Edits`.
- **Tab two after pressing `Overwrite With My Edits`:** toast `Maple Seed Two (TT-1) saved.`; profile `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed Two`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.
- **Tab one after tab two overwrote:** toast `Another tab changed the data.`; profile `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed Two`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.
- **Tab two after reload and opening the stored profile:** `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed Two`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.

Counts per width: 1 conflict alert, 1 `Overwrite With My Edits` press, 0 console errors, 0 page errors. The alert names the cull-kind field (`Cull Kind`) and `Weight` before the overwrite; the overwrite then changes both.

### Run two — only Name changes; both widths

Tab one changed Name to `Maple Seed One` only and pressed `Save Rabbit`. Tab two (opened before tab one saved) typed Name `Maple Seed Two` and pressed `Save Rabbit`.

- **Tab one after its save:** toast `Maple Seed One (TT-1) saved.`; profile `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed One`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.
- **Tab two conflict alert, in full:** `This animal changed in another tab.` / `Reload This Animal throws away what you typed and loads the saved copy.` / `Overwrite With My Edits saves what you typed. Your typed entries are kept.` / `Changed here too: Name.` with buttons `Reload This Animal` and `Overwrite With My Edits`.
- **Tab two after pressing `Overwrite With My Edits`:** toast `Maple Seed Two (TT-1) saved.`; profile `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed Two`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.
- **Tab one after tab two overwrote:** toast `Another tab changed the data.`; profile `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed Two`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.
- **Tab two after reload and opening the stored profile:** `TT-1 · Rabbit · Active · Soft cull (to sell)`, `Maple Seed Two`, `Soft cull — to be sold (Dec 23, 2026)`, Weight `Unweighed`.

Counts per width: 1 conflict alert, 1 `Overwrite With My Edits` press, 0 console errors, 0 page errors. The alert does not name `Ignored Conflicts` (or any field the overwrite keeps).

### Screenshots (all under `TWO-TAB-OVERWRITE-FIELDS-2-2026-12-23/`)

| File | Width | Shows |
| --- | --- | --- |
| `run-a-390-conflict-alert.png` | 390 × 844 | Run one alert `Changed here too: Name, Weight, Cull Kind.` and both buttons |
| `run-a-390-after-overwrite.png` | 390 × 844 | Run one profile after overwrite: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-a-390-stored.png` | 390 × 844 | Run one stored profile after reload: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-a-1280-conflict-alert.png` | 1280 × 900 | Run one alert `Changed here too: Name, Weight, Cull Kind.` and both buttons |
| `run-a-1280-after-overwrite.png` | 1280 × 900 | Run one profile after overwrite: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-a-1280-stored.png` | 1280 × 900 | Run one stored profile after reload: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-b-390-conflict-alert.png` | 390 × 844 | Run two alert `Changed here too: Name.` and both buttons |
| `run-b-390-after-overwrite.png` | 390 × 844 | Run two profile after overwrite: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-b-390-stored.png` | 390 × 844 | Run two stored profile after reload: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-b-1280-conflict-alert.png` | 1280 × 900 | Run two alert `Changed here too: Name.` and both buttons |
| `run-b-1280-after-overwrite.png` | 1280 × 900 | Run two profile after overwrite: `Maple Seed Two`, Soft cull, Weight `Unweighed` |
| `run-b-1280-stored.png` | 1280 × 900 | Run two stored profile after reload: `Maple Seed Two`, Soft cull, Weight `Unweighed` |

![390 × 844: run one conflict alert names Name, Weight and Cull Kind](TWO-TAB-OVERWRITE-FIELDS-2-2026-12-23/run-a-390-conflict-alert.png)

![1280 × 900: run one conflict alert names Name, Weight and Cull Kind](TWO-TAB-OVERWRITE-FIELDS-2-2026-12-23/run-a-1280-conflict-alert.png)

![390 × 844: run two conflict alert names Name only](TWO-TAB-OVERWRITE-FIELDS-2-2026-12-23/run-b-390-conflict-alert.png)

![1280 × 900: run two conflict alert names Name only](TWO-TAB-OVERWRITE-FIELDS-2-2026-12-23/run-b-1280-conflict-alert.png)

## PART 2 — FOR AI / DEVELOPERS

- **Derivation in one line:** `ANIMAL_OVERWRITE_FIELDS` (`src/domain/animalConflicts.ts:948-996`) mirrors the 46 data columns `upsertAnimalRow` writes (`src/storage/sqliteRowWriters.ts:206-273`); `getAnimalOverwriteChangedFields(previous, candidateAnimal)` (`src/domain/animalConflicts.ts:999-1006`) filters that table with `isFieldEqual`; `saveAnimalAction` passes the result as `ConcurrentEditConflictError.overwriteFields` (`src/hooks/workspaceStore/useAnimalsCrud.ts:240-243`); the editor stores it (`src/components/AnimalEditorModal.tsx:448-455,1062-1069`) and renders only `overwriteFields` in the existing `Changed here too:` line (`:1919-1923`). The merge model (`MERGEABLE_ANIMAL_FIELDS`, `conflictingFields`, `mergedRemoteFields`) is not used for the alert list.
- **What is compared:** the stored copy the conflict came from (`previous`) and the local `candidateAnimal`, field by field, with the same `isFieldEqual` that treats `undefined`, `null` and empty string as equal. `upsertAnimalRow` bookkeeping columns (`id`, `createdAt`, `updatedAt`) are excluded; `_rev` is not an `animals` column. `importShowName` and `importShowAward` are not written by `upsertAnimalRow`. All other 46 written data columns are in the table below, so no saved field can be missed and every named field differs between the stored copy and the bytes the overwrite writes.
- **Field-to-label table (46 fields, alert order):**

| Field | Label |
| --- | --- |
| `tattoo` | ID |
| `name` | Name |
| `species` | Species |
| `breed` | Breed |
| `variety` | Variety / Color |
| `sex` | Sex |
| `status` | Status |
| `archived` | Archived |
| `deletedAtIso` | Deleted At |
| `needsAttention` | Needs Attention |
| `ignoredConflicts` | Ignored Conflicts |
| `needsFixLater` | Needs Fix Later |
| `birthDateIso` | Birth Date |
| `weanedDateIso` | Weaned Date |
| `weightGrams` | Weight |
| `genotypeRaw` | Genotype |
| `genotype` | Parsed Genotype |
| `rufusLevel` | Rufus Modifier |
| `suspectedCarrierOf` | Suspected Carriers |
| `confirmedCarrierOf` | Confirmed Carriers |
| `clearedCarrierOf` | Cleared Carriers |
| `registrationNumber` | Registration # |
| `grandChampionNumber` | Grand Champion # |
| `legsCount` | Legs Count |
| `cageLocation` | Cage / Pen |
| `breederName` | Breeder |
| `ownerName` | Owner |
| `ownershipType` | Ownership Type |
| `culled` | Culled |
| `cullKind` | Cull Kind |
| `cullDateIso` | Cull Date |
| `cullReason` | Cull Reason |
| `deceasedDateIso` | Deceased Date |
| `deathCause` | Cause of Death |
| `soldDateIso` | Sold Date |
| `salePriceCents` | Sale Price |
| `purchaseCostCents` | Purchase Cost |
| `buyerName` | Buyer |
| `forSale` | For Sale |
| `askingPriceCents` | Asking Price |
| `saleNotes` | Sale Notes |
| `sireId` | Sire |
| `damId` | Dam |
| `notes` | Notes |
| `offloadedColdKey` | Offloaded Cold Key |
| `offloadedAtIso` | Offloaded At |

- **Overwrite path unchanged:** `executeSave(true)` still sets `_forceConcurrentOverwrite` (`src/components/AnimalEditorModal.tsx:1001,1939`), which still skips the merge (`src/hooks/workspaceStore/useAnimalsCrud.ts:225`) and writes the local `candidateAnimal`. Normal merge is unchanged and still returns `conflictingFields` and `mergedRemoteFields` for its existing toast and tests.
- **Tests:** added `names the fields the overwrite writes from the candidate, not the merge model` in `src/hooks/__tests__/twoTabsSameAnimal.test.ts:228-267`: tab one changes Name, Weight, `cullKind`, `needsFixLater` and `ignoredConflicts`; tab two changes Name and keeps the remote `ignoredConflicts`; the error's `overwriteFields` is `Name, Needs Fix Later, Weight, Cull Kind` and excludes `Ignored Conflicts`. Extended the remote-only test (`:217-224`) to assert `overwriteFields`. Focused run: 4 files / 74 tests PASS.
- **Checks:** `npm run verify:gates` PASS; `npm run build` PASS (keeper base `/`, entry `assets/index-CAAjGvra.js`, 125 precache entries / 4649.82 KiB); `npm run verify:landing-tree` PASS; `git diff --check` PASS.
- **Not touched:** no gate, cap, ceiling, boot lock, dependency, deploy file, screen or setting; plan closure and claim release are in `AskKim/staging`.
