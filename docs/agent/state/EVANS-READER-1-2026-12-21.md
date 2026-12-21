SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Evans XML reader (EVANS-READER-1, part 1 of 2), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `EVANS-READER-1` part 1 of 2, Evans row T2 in `AskKim/staging` `plans/workorder-mvp-transfer-importers-and-photos.yaml`; reader, mapping and tests only, no screen changes.
**Base:** fresh `AskKim/A3-5` `origin/main` `025b1b7b7`.

## PART 1 — FOR HUMANS

**What the format is.** Evans support says to read its XML export, not the `.XPEDX` file or the database, because some parameters in those are codes rather than plain words. The XML is plain text: a root `<ExportedData>`, a `<Header>` with `ExportTarget`, `Species`, `ExportDate`, `XMLExportVersion` and `ProgramVersion`, then nine sections of `<Record>` rows: Animals, Contacts, Winnings, Litters, CritterWeights, LitterWeights, Mileage, PictureMap and Wool. Breed and variety are plain English. Tables and fields are left out when empty, so the file is sparse. Links are keys, not names: `SireKey` and `DamKey` point at an animal's `CID`; PictureMap holds picture file names only, never image bytes. `Storage_Area` reads `Active_I:Active` or `Arch._I:Archive`.

**What the parser reads.** Every animal record that has a `CID` key, with its ear number, name, registration number, date of birth, sex, breed, variety, weight, storage area and archived state, plus its sire and dam keys and the resolved parent names. It also reads the header values and counts the records in all nine sections. The weight is written in decimals of a gram and is rounded once to the app's whole grams; `Legs` and every other field stay absent when the file does not carry them. A mapper turns the parsed animals into the app's CSV import field names without filling absent fields with zero or an empty sentence.

**What the parser refuses.** It returns plain problems instead of guessing:
- a malformed file, an empty file or a file whose root is not `<ExportedData>`;
- a top-level section it does not know;
- an Animals record with no `CID` key (that record is skipped);
- a `SireKey` or `DamKey` that points at no animal in the file;
- an Animals record with no ear number and no name.

Each problem names the record and what is missing. A record with only a name or only an ear number is kept: an ear number or a name is enough to identify an animal, as the CSV importer already requires.

**What part 2 will do.** Add the Import/Export screen entry for Evans, the preview the keeper checks, the keeper confirm that merges the animals into the herd, and the Evans export writer (Kim's rule: every format the app can import, it must also write out). Part 1 does not claim a real Evans export can be imported yet: that waits for part 2 and a real file test.

## PART 2 — FOR AI / DEVELOPERS

- **Reader:** `src/domain/importers/evans/evansReader.ts` exports `parseEvansXml(source)` and `mapEvansAnimalsToImportRows(animals)`. It is pure TypeScript with no DOM, storage or React.
- **XML reader:** `src/domain/importers/evans/evansXml.ts` is a small strict XML tree reader (`parseXmlTree`) because the domain layer has no `DOMParser` and the project has no XML library. It handles declarations, comments, CDATA, quoted attributes, self-closing tags, named and numeric entities. Errors carry a line number.
- **Parsed result:** `{ ok, header, animals, counts, problems }`. `header` carries the named header fields plus every header child in `values`. `animals` carries `key` (`CID`), optional `earNumber`, `name`, `registrationNumber`, `birthDateIso`, `sex`, `breed`, `variety`, `weightGrams`, `storageArea`, `archived`, `legsCount`, `grandChampionNumber`, `soldDateIso`, `cageLocation`, `breederName`, `notes`, `sireKey`, `sireName`, `damKey`, `damName`, and the raw non-empty fields in `fields`. `counts` has one count per section.
- **Sparse rule:** missing XML elements leave optional fields undefined. `archived` is true only for `Arch.` / `:Archive` and false only for `Active` / `:Active`; an unfamiliar area leaves it undefined. `Sex` maps `Buck`/`Male` to `Male`, `Doe`/`Female` to `Female` and `Unknown` to `Unknown`; anything else is left undefined. `DOB` and `DateSold` go through `normalizeFlexibleDateIso` and stay undefined if unreadable. `Weight` goes through `parseFlexibleWeightToGrams(raw, 'g')`. `Legs` is mapped only when present.
- **Problems:** codes are `malformed-xml`, `unknown-section`, `missing-key`, `unresolved-sire`, `unresolved-dam` and `missing-identity`. Each carries a plain `message`; record problems also carry `section`, `recordNumber`, `recordKey`, `field` and, for unresolved links, the missing `key`. One bad record or unknown section does not stop the known sections from parsing; a malformed file returns one problem and no animals.
- **Mapping shape:** `EvansImportAnimal` uses the CSV importer's field names (`name`, `tattoo`, `sex`, `birthDateIso`, `breed`, `variety`, `weightGrams`, `registrationNumber`, `grandChampionNumber`, `legsCount`, `archived`, `cageLocation`, `breederName`, `notes`, `soldDateIso`, plus parent links and the Evans `key`). Absent values stay undefined; nothing is defaulted to `0`, `false` or empty text.
- **Tests:** `src/domain/__tests__/evansReader.test.ts` was written red first (module missing, 0 tests) and then passed 8 tests. Fixtures are invented from the documented structure: one valid export with two animals, one active, one archived, one litter and one PictureMap row, plus one broken fixture for each problem type. The Evans demo file sent by support was used only as a format reference and is not in the repo.
- **Checks:** `npx tsc --noEmit`, `npm run lint`, the focused 8-test file and `npm run verify:gates` (52 gates) pass; `KNOWLEDGE_BASE.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md` and `docs/agent/rules/AGENT_READING_MAP.md` were refreshed by their writers.
- **Part 2 needs:** register the Evans XML source in `src/domain/importers/registry.ts`; build the Import/Export screen entry and preview; add the keeper confirm that installs the mapped rows and links parent keys to real herd ids; add the Evans XML export writer; keep the reader's refusals visible in plain words; test with a real keeper export before claiming real import works.
- **Not changed:** no screen, no writer, no registry entry, no `AskKim/Pedigree`, no `release.yml`, no live deploy, no gate, ceiling, budget or master prompt. The `.XPEDX` format and old `.HTM` chart reader are not read here.
- **Indexed in:** `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`.
