SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Finding: `New Zealand` and `New Zealand Red` are two breed keys (F10-4)

**Last-Edited:** 2026-12-15

## PART 1 — FOR HUMANS

The Add Rabbit form used to start with `New Zealand` already typed in the Breed box. A herd that
imported `New Zealand Red` then got a second breed chip after the first saved new rabbit. That
pre-filled default is gone: the Breed box now starts empty, and a typed spelling that matches a
breed already in the herd saves as the herd's spelling (same letters, same capitals as the first
row).

What is **not** changed: the app still treats `New Zealand` and `New Zealand Red` as two different
breeds. The ruling is recorded on 2026-12-14 in `docs/decisions/decisions.json` as
`2026-12-14-breed-alias-warns-on-the-form-first` (landed in `e427e6403`): Option C, the Add form
warns when a typed breed is a variety of a breed already in the herd, and an alias table stays a
later path. The warning itself is not in the source at `23380296f`; the options and evidence are
kept in Part 2.

## PART 2 — FOR AI / DEVELOPERS

### Measured facts (2026-12-14, branch `fix/f10-4-breed-default`)

- Default source before this fix: `src/components/animalEditor/useAnimalEditorForm.ts:120` —
  Rabbit hard-coded `'New Zealand'`, other species `speciesProfile.exampleBreeds[0] || ''`.
- Built-in rabbit breed list: `ARBA_RABBIT_BREEDS` in `src/domain/arbaBreeds.ts` has 53 keys,
  including `New Zealand: ['Black', 'Blue', 'Red', 'White', 'Broken Black', 'Broken Blue', 'Broken Red']`,
  plus 4 `MUTT_BREED_SUGGESTIONS` (`src/domain/arbaBreeds.ts:24-29`, `:557`, `:819-843`).
- Species sample breeds: `PREDEFINED_SPECIES_PRESETS` Rabbit `exampleBreeds` lists
  `'New Zealand Red', 'New Zealand White', 'Californian', 'Rex', 'Holland Lop', 'Flemish Giant'`
  (`src/domain/models/speciesPresets.ts:30-37`) — already inconsistent with the ARBA key list.
- No breed alias table exists. Every grouping and comparison uses trimmed, lowercase text:
  `listHerdBreeds` and `filterAndSortHerdAnimals` (`src/components/herd/herdSelectors.ts:57-70`,
  `:192-195`), `normalizeBreedKey` (`src/domain/pairingMatrix.ts:126`), `breedKey`
  (`src/domain/crossbreedFractions.ts:65`), `bench.ts:124-169`, and the backup merge fold
  (`src/domain/syncAndExports.ts:221-239`, which adopts the local herd's spelling for the same
  species + lowercase breed key).
- CSV import stores the Breed column verbatim after single-line sanitization
  (`src/domain/importers/csvPedigreeImporter.ts:295`); JSON import deliberately keeps the file's
  spelling (`src/domain/__tests__/importMessyFiles.test.ts`, "stores a breed spelled in another
  case exactly as the file spells it").

### What the herd holds (after this fix)

| Input | Stored `breed` | Herd breed chip |
| --- | --- | --- |
| Default on Add Rabbit (new animal) | `''` (empty) | No chip; counts stay split-free |
| `New Zealand` (picked or typed) | `New Zealand` (or the herd's spelling of the same key) | `New Zealand` |
| `New Zealand Red` (imported or typed) | `New Zealand Red` (or the herd's spelling of the same key) | `New Zealand Red` — a separate key from `New Zealand` |
| Hand-typed `new zealand red` in a herd holding `New Zealand Red` | `New Zealand Red` (herd spelling adopted on save) | Joins `New Zealand Red` |

### The judgement call, and the ruling

Should `New Zealand Red` (breed text) and `New Zealand` + variety `Red` count as one breed?

- **Option A — keep two keys (current behaviour after this fix).** Compare only trimmed,
  lowercase text. No alias table, no inference. `New Zealand Red` and `New Zealand` remain two
  breed chips if both are in the herd. Evidence: this is the rule every count, filter, pairing and
  merge already uses; `New Zealand` is the ARBA breed key and `Red` is one of its varieties.
  Risk: a keeper who imports merged names and then picks the ARBA breed still gets two chips.
- **Option B — add one alias table mapping merged breed+colour names to an ARBA breed plus
  variety** (for example `New Zealand Red` → breed `New Zealand`, variety `Red`). This is the
  only option that collapses the walk's two rows. Risk: it is a second spelling table, it is
  lossy for custom or crossbreed names, it rewrites imported records the keeper saved, and it
  must be applied identically in herd grouping, reports, pairing, CRS/crossbreed maths and backup
  merge. Needs an owner ruling and one shared table, not per-screen logic.
- **Option C — warn or suggest on the form only.** When the keeper types a breed that starts with
  an existing herd breed plus a space, show the existing spelling. No data rewrite. Risk: it is a
  UX change on the Add form, not a count fix, and does not merge existing rows.

**Ruling (2026-12-14, `2026-12-14-breed-alias-warns-on-the-form-first`):** Option C. The Add form
should warn when a typed breed is a variety of a breed already in the herd; no alias table yet.
The three options above are kept as the evidence for that ruling.

Evidence that this is a judgement call, not a coding default: the ARBA list says breed `New
Zealand` with variety `Red`; the app's own Rabbit `exampleBreeds` says breed `New Zealand Red`;
the walk's imported CSV used `New Zealand Red` as the breed. Changing either way decides how a
keeper's data is modelled, so this job changes neither.

### What this job did change

- The Add Rabbit breed field starts empty for every species; no invented breed enters the herd.
- `resolveHerdBreedSpelling` (`src/domain/breedSpelling.ts`) adopts the herd's existing spelling
  for the same trimmed-lowercase breed key on save; different keys stay different breeds.
