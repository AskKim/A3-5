SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — B5 parent labels with and without the species parenthetical (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is the B5 wording round from
[`one-thing-two-names-2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/one-thing-two-names-2026-12-18.md). Kim ruled that
`Linked Sire` and `Linked Dam` stay as written, and that `Buck` and `Doe` stay only where that
species uses the word and the line still reads right. Where a species reads the same either way,
the parenthetical is dropped.

One helper, `getSpeciesParentLabels` in `src/domain/models.ts`, now returns `sire`, `dam`,
`father` and `mother` for a species name or species profile. Every screen and printed document that
prints a parent label reads that helper, so a later species choice is one edit in that file. The
species words themselves stay in `src/domain/models/speciesPresets.ts`. The helper lives in the
existing models barrel rather than a new module so it rides the existing boot chunk and adds no new
chunk or static edge. The archive/import worker imports `setCoreClockSkewMs` from
`models/helpers` directly, so the worker does not carry a second copy of the helper.

### Chosen default

- **Keep the keeper word in brackets** where the built-in species preset has a distinct keeper
  word: Rabbit, Goat and Chinchilla (`Buck` / `Doe`), Sheep (`Ram` / `Ewe`), Swine / Pig and Guinea
  Pig (`Boar` / `Sow`; Guinea Pig also answers to `Cavy`, `Cavies` and `Guinea Pigs`), Cattle
  (`Bull` / `Cow`), Ferret (`Hob` / `Jill`), Alpaca (`Macho` / `Hembra`) and Cat (`Tom` /
  `Queen`).
- **Plain label for Dog:** its preset words are generic `Male` / `Female`, which add nothing to
  `Sire` / `Dam`, so Dog prints `Sire`, `Dam`, `Father` and `Mother`.
- **Plain label for custom or unknown species:** if the species is not one of the built-in
  presets, the safe default is the plain label, even if a stored custom profile carries a species
  word.
- **Drop a repeated or generic word:** if the stored word repeats a parent role (`Sire`, `Dam`,
  `Father`, `Mother`) or is generic `Male` / `Female`, the parenthetical is dropped even for a
  listed species.

### Open species list

All 11 built-in species presets are settled. The species that cannot be settled from the repo are
the **custom or unknown species not in the built-in preset table** (for example a user-created
`Hedgehog` or `Fish` species); they use the plain label until a species choice is made for them in
`src/domain/models.ts`. No built-in species is left open.

### What Kim's words say

Kim's ruling from the B5 row is kept as written:

> In the app pages there is no reason not to show a field as `Sire (Buck)` or `Dam (Doe)`, relative
> to the animal's record. On a pedigree the correct words must be used: sire and dam are relative
> to the animal whose pedigree is shown. A sire is a buck and a dam is a doe, but not all bucks are
> sires ("not all men are your father"). On the animal's own record the sex is `Buck` or `Doe`,
> plus a third option `Unknown` for kits too young to sex; the parent fields assign the animal's
> sire and dam with `Buck` and `Doe` in parentheses for convenience.
>
> **Follow-up ruling (2026-12-19):** `Linked Sire` / `Linked Dam` in alerts stays as is and is not
> essential to change. If a parenthetical is ever added, it is added per species (`Buck` / `Doe`
> only where that species uses those words). No wording change now.

## PART 2 — FOR AI / DEVELOPERS

### Every location that prints a parent or parenthetical label

Changed to read `getSpeciesParentLabels`:

| Area | Location | Before / after |
| --- | --- | --- |
| Labels file | `src/domain/models/speciesPresets.ts` (`maleLabel` / `femaleLabel` on every built-in preset) | Source of the species words; unchanged. |
| Helper | `src/domain/models.ts` (`getSpeciesParentLabels`) | Single place for the parent label decisions; every built-in preset except Dog (`'dog'` in the helper) keeps its keeper word, and the cavy/cavies/guinea-pigs aliases map to Guinea Pig. Defined in the existing models barrel so it rides the existing boot chunk and adds no new chunk or static edge. |
| Import worker | `src/storage/archiveAndImport.worker.ts` (models import) | Imports `setCoreClockSkewMs` from `../domain/models/helpers` and the workspace types from their modules directly, instead of the `../domain/models` barrel. Keeps the parent-label helper out of the worker bundle; no behaviour change. |
| Animal editor | `src/components/herd/AnimalEditorSections.tsx` (`AnimalEditorLineageParents` Sire/Dam labels and `SearchableParentPicker` labels) | `Sire (${maleLabel})` / `Dam (${femaleLabel})` to helper `sire` / `dam`. |
| Animal editor refusal | `src/components/AnimalEditorModal.tsx` (sex-change refusal strings) | `link this animal as Sire (${maleLabel})` / `Dam (${femaleLabel})` to helper labels. |
| Animal record / Direct Lineage | `src/components/herd/AnimalProfileView.tsx` (Direct Lineage parent cards) | Sire/Dam labels to helper; `Linked Sire` / `Linked Dam` alerts unchanged. |
| Pedigree parent dialog | `src/components/pedigree/PedigreeLinkParentDialog.tsx` (Assign parent heading) | `Sire (${maleLabel})` / `Dam (${femaleLabel})` to helper labels. |
| Pedigree controls help | `src/components/pedigree/PedigreeControlsPanel.tsx` (parents help sentence and ARBA eligibility sentence) | Both sentences read helper labels. |
| Pedigree slots / printed pedigree | `src/domain/pedigreeCalculator.ts` (`slotRoleLabel`) | Parent titles use helper; no-profile fallback stays plain. |
| Breeding pair form | `src/components/breeding/PairingLoggerSection.tsx` (Sire/Dam labels and picker labels) | Labels read helper labels. |
| Pairing comparison | `src/components/PairingComparisonMatrix.tsx` (`anchorLabel`) | Anchor Dam/Sire label reads helper. |
| Bench quick add | `src/components/bench/BenchQuickAddModal.tsx` (Dam/Sire field labels) | Field labels read helper. |
| Coat explorer | `src/components/CoatExplorerSandbox.tsx` (Hypothetical Sire/Dam editor titles) | `Hypothetical ${helper.sire}` / `Hypothetical ${helper.dam}`. |
| Growth lab | `src/components/GrowthAndSurvivalLab.tsx` (`Sire (${maleLabel}) Performance` tab) | Reads helper `sire` label. |
| Help doc pages | `src/components/HelpDocumentationModal.tsx` (Rabbit help doc strings with `Sire (Buck)` / `Dam (Doe)`) | Static Rabbit strings now interpolate `getSpeciesParentLabels('Rabbit')`; output stays exact. |
| Pet birth certificate HTML | `src/domain/alternativeCertificates.ts` (`generatePetBirthCertificateHtml` Father/Mother field labels) | Father/Mother labels read helper. |
| Breeding certificate HTML | `src/domain/alternativeCertificates.ts` (`generateBreedingCertificateHtml` animal card roles) | Sire/Dam card roles read helper. |
| Pet birth certificate PDF | `src/domain/pdf/petBirthCertificatePdf.ts` (`renderParent` Father/Mother headings) | Headings read helper. |
| Breeding certificate PDF | `src/domain/pdf/breedingCertificatePdf.ts` (`renderCard` Sire/Dam headings) | Headings read helper. |
| PDF print warnings | `src/domain/pdfPrintability.ts` (`collectCertificatePrintIssues` field names) | Static `Sire (buck)` / `Dam (doe)` replaced with plain `Sire` / `Dam`; warning field names stay plain and do not pull the models barrel into the PDF warning path. |
| Binder report | `src/domain/binder.ts` (`computeAnimalKinshipSummary` relation labels) | Direct parent relation labels read helper. |
| Tests | `src/domain/__tests__/parentLabels.test.ts` (new); `src/domain/__tests__/pdfPrintability.test.ts`; `src/app/__tests__/pedigreePdfActionsRefusals.test.ts` | New suite prints and asserts the exact label for every built-in species, aliases, custom species and repeated/generic words. Updated warning-field expectations use plain `Sire name`. |

Locations inspected and left unchanged (plain labels, not parenthetical labels, or data
compatibility):

- `Linked Sire` / `Linked Dam` conflict alerts in `src/components/herd/AnimalProfileView.tsx` and
  related alert copy: kept as written per Kim's ruling.
- Sex words and filter counts (`Buck`, `Doe`, `Bucks (5)`, `Does (6)`), sex pickers and
  `formatSexForSpecies` output: not parent labels.
- Plain `Sire` / `Dam` or `Father` / `Mother` labels with no species parenthetical:
  `src/domain/batchPrint.ts`, `src/domain/binderSections.ts`, `src/domain/pdf/pedigreePdf.ts`,
  `src/domain/pdf/blankPedigreePdf.ts`, `src/domain/shareablePedigreeCard.ts`,
  `src/domain/syncExportBuilders.ts`, and `src/domain/reportGenerators/reports/*.ts`.
- Importer headers and parser labels (`Sire (Father / Buck)`, `Dam (Mother / Doe)`,
  `Sire (Father · Gen 1)` and similar) in `src/domain/importers/csvColumnMapper.ts` and
  `src/domain/importers/pedigreeOcrParser.ts`: import matching keys, kept for data compatibility,
  not keeper-facing printed parent labels. `src/domain/importers/conflictResolver.ts` uses
  `<word> / Sire` and `<word> / Dam` import mapping labels, not parenthetical labels.
- Parentheses in `src/domain/genetics/alleleInference.ts` hold the animal's name, not a species
  word.

### Default and open species table for the helper

| Species | `sire` | `dam` | `father` | `mother` |
| --- | --- | --- | --- | --- |
| Rabbit | `Sire (Buck)` | `Dam (Doe)` | `Father (Buck)` | `Mother (Doe)` |
| Goat | `Sire (Buck)` | `Dam (Doe)` | `Father (Buck)` | `Mother (Doe)` |
| Sheep | `Sire (Ram)` | `Dam (Ewe)` | `Father (Ram)` | `Mother (Ewe)` |
| Swine / Pig | `Sire (Boar)` | `Dam (Sow)` | `Father (Boar)` | `Mother (Sow)` |
| Cattle | `Sire (Bull)` | `Dam (Cow)` | `Father (Bull)` | `Mother (Cow)` |
| Guinea Pig / Cavy | `Sire (Boar)` | `Dam (Sow)` | `Father (Boar)` | `Mother (Sow)` |
| Chinchilla | `Sire (Buck)` | `Dam (Doe)` | `Father (Buck)` | `Mother (Doe)` |
| Ferret | `Sire (Hob)` | `Dam (Jill)` | `Father (Hob)` | `Mother (Jill)` |
| Alpaca | `Sire (Macho)` | `Dam (Hembra)` | `Father (Macho)` | `Mother (Hembra)` |
| Dog | `Sire` | `Dam` | `Father` | `Mother` |
| Cat | `Sire (Tom)` | `Dam (Queen)` | `Father (Tom)` | `Mother (Queen)` |
| Custom / unknown species | `Sire` | `Dam` | `Father` | `Mother` |

Open species: custom or unknown species not in this built-in table (for example `Hedgehog`,
`Fish`). They default to the plain label; no built-in species is open.
