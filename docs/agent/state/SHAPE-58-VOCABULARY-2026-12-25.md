SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 58 — the engine's vocabulary (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 58 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The engine's vocabulary: how many names are about animals, how many are general. Done when the count is written with examples." Count-and-write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`aa7e5ad9a7c37275f3344fc7bda572bc048d4ae9`** (`aa7e5ad9a`) on branch `shape58-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`e6052188050eaf007c4733a2eb715e8dd7261173`** (`e6052188`, confirmed with `git ls-remote`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape58` (`219` files, no clone).

## PART 1 — FOR HUMANS

### The two counts

| Group | Public names | File names | Total public names |
| --- | ---: | ---: | ---: |
| **Animal or herd terms** | **0** | **0** | **0** |
| **General terms** | **670** | **194** | **864** |

- **Public names** are every unique exported identifier in the shipped, non-test `src` TypeScript files: 670 names (320 functions, 221 interfaces, 61 types, 56 constants, 10 classes, plus alias re-exports; 282 are interface or type names). Every one is general: storage, codecs, CSV, backup, sync, QR, PDF, OCR, browser, React, and UI terms.
- **File names** are the 219 tracked file paths, which use 194 unique base names. Every base name is general (`storageAdapter.interface.ts`, `portableVault.ts`, `csvImporter.ts`, `useVirtualWindow.ts`, etc.). If you count 219 paths instead of 194 base names, the general total is 889 and the animal count is still 0.
- **Runtime copy:** scanning string literals in shipped non-test `src` finds **0** animal terms. The keeper-facing fallback label is `'records'` (`deviceCapabilityProfile.ts:292`), not an animal word.
- **Where animal words do appear:** 62 distinct animal terms across 31 tracked files, all in source comments, docs, showcase copy, the leak-guard regex, or test fixtures. None is a public API name, a file name, or a runtime string. The full list is in the table below.

### What was walked

1. **Exported names and type/interface names:** a parser read all 100 non-test `.ts` files under `src` and collected top-level exported functions, classes, interfaces, types, constants, and alias re-exports. It split camelCase names into words and checked each word against the animal/herd list. Result: 0 hits out of 670 unique names.
2. **File names:** all 219 tracked files, checked by base name and by path token. Result: 0 hits out of 194 unique base names (219 paths).
3. **Keeper-facing sentences the engine ships:** string literals in non-test `src` checked for animal words. Result: 0 hits. The production default `datasetLabel` is `'records'`; only a test passes `'herd'` to prove the label is caller-supplied.
4. **Repo copy and comments:** every tracked text file outside `package-lock.json` scanned word by word with camelCase splitting. Result: 62 distinct animal terms in 31 files. Full file list and verdict per file follow.
5. **Words set aside as ordinary English or computing terms, not animal vocabulary:** `does` (verb, many files), `ancestors` (JSON cycle stack in `src/engine/primitives/jsonStream.ts`), `sibling` (DOM sibling nodes and sibling feature modules), `Kindle` (e-reader test ID `KINDLE-SHEET-STUCK-1`), and `keyboard` (contains the letters "boar" inside "board"). These are not counted.

### Every animal term and its file

The table uses the animal/herd term list: hound, sire, dam, litter, pedigree, tattoo, breed, whelp, kindle/kindling, farrow, calf/calving, livestock, animal, species, herd, flock, kennel, hutch, coop, poultry, chicken, rooster, hen, pig, swine, sow, boar, cow, cattle, bull, horse, mare, stallion, foal, donkey, mule, lamb, sheep, ewe, goat, pasture, rabbit, bunny, rabbitry, doe, buck, bovine, canine, feline, equine, fleece, wool, meat, slaughter, butcher, carcass, offspring, progeny, gestation, weaning, mating, stud, earmark, ear tag, microchip, ancestor/parentage, and their plurals/inflections. "Pedigree" also catches the project name "The Free Pedigree Project".

| File | Animal term(s) found | Status: needed or leaked |
| --- | --- | --- |
| `src/features/reminders/reminderSchedule.ts` | species | **Leaked from app wording in a comment.** The API uses caller-supplied `offsetDays`; comments at lines 13 and 37 say "species-adjusted" / "species variance". Engine does not need it; reword to "caller-specific". |
| `src/engine/README.md` | animal, breed, ear tag, herd, litter, livestock, pedigree | **Needed as rule examples.** Lines 4 and 27 explain the ban ("no livestock, breed, litter, pedigree, herd, ear tag or animal-care term"; "if a helper needs to know what a 'litter' is..."). Not API vocabulary; can be reworded with neutral examples if strict zero animal words are wanted in shipped docs. |
| `src/features/README.md` | pedigree | **Leaked from app context in a shipped npm README.** Says "pedigree domain" and "pedigree tree"; engine does not need it. |
| `src/utils/README.md` | pedigree | **Leaked from app context in a shipped npm README.** Says "none of it knows what a pedigree is"; engine does not need it. |
| `AGENTS.md` | livestock, pedigree | **Mixed: rule plus app note.** Line 25 is the zero-domain-leak rule (needed as a rule); line 27 names "Pedigree's boot-locked main.tsx..." (leaked downstream-app note). Protected file; not edited here. |
| `CHANGELOG.md` | pedigree | **Leaked project history.** Line 29 says "from the Pedigree modularity split". Engine does not need it. |
| `CONTRIBUTING.md` | livestock, pedigree | **Needed as a rule.** Line 56 states the zero-domain-leak rule for contributors. |
| `NOTICE` | pedigree | **Project legal name.** "The Free Pedigree Project" is the copyright holder/project identity in the licence notice; not engine vocabulary, may need to stay for attribution if the engine ships under that project. |
| `README.md` | pedigree | **Leaked app reference.** Line 34 says Google Drive AppFolder sync stays in the Pedigree app repository; engine does not need it. |
| `THIRD_PARTY_NOTICES.md` | pedigree | **Leaked app/project name.** Names The Free Pedigree Project and the Pedigree app repo; it is generated from the app lockfile and not in the npm `files` list. Engine does not need it. |
| `public/index.html` | pedigree | **Leaked app link.** Links to `AskKim/Pedigree` Android bridge contract; engine does not need it. |
| `public/llms.txt` | pedigree | **Leaked app link.** Names the Android bridge contract in the `AskKim/Pedigree` home repo; engine does not need it. |
| `showcase.json` | breeding, livestock, pedigree | **Leaked demo/marketing copy.** Describes "The Free Pedigree Project" as a "livestock pedigree, genetics, breeding..." PWA; engine does not need it. |
| `skills/wire-android-bridge-action/SKILL.md` | pedigree | **Leaked app link.** Tells the reader to check the bridge contract in `AskKim/Pedigree`; engine does not need it. |
| `vitest.config.ts` | pedigree | **Leaked app reference in a dev comment.** Says tests run "without the Pedigree app layers"; engine does not need it. |
| `scripts/README.md` | livestock, pedigree | **Guard description.** Describes `verify-shareable-identifiers.ts` ("carry no livestock terms, and `pedigree` appears only..."). Meta rule text, not API vocabulary. |
| `scripts/verify-shareable-identifiers.ts` | 51 guard terms (see note A) | **Needed guard list.** The regex at line 23 is the gate that keeps animal and herd words out of shipped `src`. The engine needs these words to ban them; this is not leaked vocabulary. |
| `src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts` | animals, dam, doe, herd, pedigree, sire | **Test fixture only (not shipped).** Zip/CSV sample names and cells such as `herd/animals.csv`, `dam`, `doe`, `sire`; not needed by engine code. |
| `src/engine/__tests__/archiveAndCsvUtilsRefusals.test.ts` | animals, ear tag | **Test fixture only (not shipped).** ZIP sample `animals.csv` with header `Name,Ear Tag`; not needed. |
| `src/engine/__tests__/binaryEncoding.test.ts` | pedigree | **Test fixture only.** Sample string `Hello Pedigree 123!`; not needed. |
| `src/engine/__tests__/browserFeatureCopy.test.ts` | herd | **Test fixture only.** Passes `{ datasetLabel: 'herd' }` and asserts the copy; the default in `deviceCapabilityProfile.ts` is `'records'`. |
| `src/engine/__tests__/engineBacklogResiduals2.test.ts` | herd, pedigree | **Test fixture only.** Sample filenames (`herd.zip`), OPFS namespace `herd kv`, and PDF text "Pedigree summary text"; not needed. |
| `src/engine/__tests__/engineTailResiduals.test.ts` | animal, animals, breeder, herd, hutch, rabbit | **Test fixture only.** Sample upload names `herd.zip`, slug `Big Barn Rabbit! 2026`, PDF text "Rabbit \bHutch\f..." and "Big Barn Rabbit Breeder"; not needed. |
| `src/engine/__tests__/frameworkArchitecture.test.ts` | 52 guard terms (see note A) | **Needed guard test.** Its `DOMAIN_TERM_SCANNER_RE` tests that shipped non-test `src` has no animal/herd terms. The engine needs the list to test the rule; it duplicates the script list. |
| `src/engine/__tests__/jsonStream.test.ts` | animal, animals, pedigree, sire, species | **Test fixture only.** Sample snapshot uses `format: 'pedigree-vault-backup'`, `sireId`, `speciesProfiles`, `animalPhotos`; not needed. |
| `src/engine/__tests__/platformBridgeBranches.test.ts` | animals, herd, pedigree | **Test fixture only.** Native bridge key `pedigreeNative`, filename `herd-backup.zip`, title `Herd roster`, key `animals`; not needed. |
| `src/engine/storage/__tests__/nativeBridgeStorageKeys.test.ts` | species | **Test fixture only.** Key `activeSpeciesData` in a key round-trip test; not needed. |
| `src/engine/storage/__tests__/sqliteOpfsVfsAdapter.test.ts` | goat, herd | **Test fixture only.** Key `herd` with value `goat-1` / `goat-2`; not needed. |
| `src/features/csv-importer/__tests__/csvImporterArms.test.ts` | animals | **Test fixture only.** Module config `schemaId: 'animals'`; not needed. |
| `src/features/reminders/__tests__/reminderSchedule.test.ts` | species | **Leaked wording in a test name.** `...without any species rule here`; not needed. |
| `src/utils/__tests__/useKeyboardInset.test.ts` | breed | **Test fixture only.** Test ID `BREED-NOTES-FLICKER-1`; not needed. |

**Note A — guard term list in `scripts/verify-shareable-identifiers.ts` (51 terms):** animals, boars, breeders, breeding, breeds, bucks, bulls, butchers, carcass, cattle, chickens, coops, cows, dams, doe, donkeys, ewes, farrowing, fleece, flocks, foals, goats, hens, herds, horses, hutch, kennels, kindled, kindling, lambs, litters, livestock, mares, meat, mules, pastures, pedigree, pigs, poultry, rabbitry, rabbits, roosters, sheep, sires, slaughter, sows, stallions, swine, tattoos, whelps, wool. **`frameworkArchitecture.test.ts`** holds the same 51 terms plus **species** (52 terms) and also `workspace` in its regex (not an animal term). Line 23 of the script and line 61 of the test are the two copies of the list.

### Count summary of the animal side

- **62 distinct animal terms** appear in **31 files**.
- Of those 31 files:
  - **2 files are needed guard lists** (`scripts/verify-shareable-identifiers.ts`, `frameworkArchitecture.test.ts`), plus 1 guard description (`scripts/README.md`) and 1 rule-example README (`src/engine/README.md`), plus rule text in `AGENTS.md` and `CONTRIBUTING.md`. The words are the ban, not the engine's record vocabulary.
  - **14 files are test fixtures** under `src/**/__tests__`, not shipped in the npm package (package `files` excludes `__tests__`). They use app sample names/keys as test data; the engine does not need them.
  - **The rest are copy or project identity:** `src/features/reminders/reminderSchedule.ts` (one comment), `src/features/README.md`, `src/utils/README.md`, `README.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `public/index.html`, `public/llms.txt`, `showcase.json`, `skills/wire-android-bridge-action/SKILL.md`, `vitest.config.ts`, and `NOTICE` (legal project name). These are app/project leftovers or policy notes, not API vocabulary.

### Verdict

**Yes — the engine is content-agnostic in its public vocabulary.** All 670 exported names, all 282 type/interface names, all 194 unique file base names, and all runtime strings are general. There are **0 animal public names**. Animal words exist only in copy, comments, guard regexes, and test fixtures.

**What this means for a second product that is not about animals:** it can add its own model and fields and use the engine with **no API, type, storage, backup, CSV, sync, or file renames**. Shape 57 already showed a new app field needs 0 engine files. The only friction is reading copy: README/AGENTS/showcase/public links mention "Pedigree" or "livestock"; `NOTICE` carries "The Free Pedigree Project" as the legal project name; `src/features/README.md` and `src/utils/README.md` mention the pedigree domain/tree; and `reminderSchedule.ts` comments mention species. None of these changes engine behaviour. A second product should replace or ignore those app-specific references; it does not need to rename one exported name or file.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `e6052188050eaf007c4733a2eb715e8dd7261173`, codeload tarball, `219` files in `/tmp/shape58`.
- **Exported-name scan:** Python regex parser over 100 non-test `.ts` files under `src` (`__tests__` and `*.test.ts` excluded), matching top-level `export` declarations (`function`, `const`/`let`/`var`, `class`, `interface`, `type`, `enum`) and `export { ... }` alias blocks. Result: 670 unique names; kind counts (with re-export overlaps): function 320, interface 221, type 61, const 56, class 10, re-export 12; 282 unique interface/type names. CamelCase splitting plus animal-word membership test: 0 animal names; examples of general names: `IStorageAdapter`, `PortableVaultEnvelope`, `CsvFieldDefinition`, `CsvExportColumn`, `GenericSyncSchema`, `runSafeSchemaMigration`, `createGenericOutboxOperation`, `buildPrintableHtmlDocument`, `useVirtualWindow`, `parseCsvTable`, `exportPortableVault`.
- **File-name scan:** 219 tracked paths; 194 unique base names; splitting base names on `.` `_` `-` gives 191 tokens; 0 animal tokens and 0 animal paths.
- **Runtime-copy scan:** string literals in 100 non-test src `.ts` files with comments stripped; animal-word scan excluding the ordinary verb `does` gives 0 animal terms. `deviceCapabilityProfile.ts:292` uses `const datasetLabel = options?.datasetLabel || 'records';`; `browserFeatureCopy.test.ts` passes `'herd'` only as a test label.
- **Repo copy scan:** every tracked text file except `package-lock.json`, split on camelCase and punctuation, matched against the animal set (including `ear tag` phrase separately) and excluding homonyms `does` (verb), `ancestors` (JSON object cycle stack in `jsonStream.ts`), `sibling` (DOM/module sibling), `Kindle` (Amazon e-reader UI test name), and `keyboard` (letters "boar" inside "board"). Result: 31 files, 62 distinct terms. `src/engine/README.md` and `archiveAndCsvUtilsRefusals.test.ts` add `ear tag`; the guard regex sources are `scripts/verify-shareable-identifiers.ts:23` and `src/engine/__tests__/frameworkArchitecture.test.ts:61`.
- **Who owns the leaks:** project name `Pedigree`/`The Free Pedigree Project` (`NOTICE`, `README.md`, `AGENTS.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `public/index.html`, `public/llms.txt`, `showcase.json`, `skills/wire-android-bridge-action/SKILL.md`, `vitest.config.ts`, `scripts/README.md`, `src/features/README.md`, `src/utils/README.md`), app context in `src/features/reminders/reminderSchedule.ts:13,37` (`species`), app showcase copy in `showcase.json`, and test data in 14 test files. Guard regex terms in the script and architecture test are the only animal words the engine needs to keep the boundary.
- **Counts to quote:** public names **0 animal / 864 general** (670 exported + 194 unique file base names); if paths are counted separately, 0 animal / 219 general file paths. Copy/guard/test vocabulary: **62 distinct animal terms across 31 files**, none in exported names, file names, or runtime strings.
- **Cleanup:** `/tmp/shape58` removed after landing; no engine or app file changed; no new tests or checks added.
- **Running count at landing:** UTC start `2026-12-25T01:33:21Z`; UTC end `2026-12-25T01:40:37Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`).
