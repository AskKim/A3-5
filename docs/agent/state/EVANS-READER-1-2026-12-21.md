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

## PART 2 — THE HIDDEN `evans` MODULE (2026-12-21)

**The ruling.** On 2026-12-21 at 10:28 CST Bea chose option (a) for `EVANS-READER-1` part 2: Evans becomes its own module, `evans`, hidden and stubbed out of the keeper build the same way HerdBoss is. Kim's 2026-12-14 rule is that no Evans import is claimed until a real Evans export has been imported, so the keeper build carries none of its bytes until that proof exists. The ceiling, budget, every gate and every existing test stay unchanged.

**What the module does.** `evans` is a framework module in `src/app/moduleHiderIds.ts`, set to `hidden` in `MODULE_STATUS`, with a `MODULE_BUILD_STUBS` row that replaces `src/domain/importers/evans/evansImporter` with an empty stand-in. The registry drops a stubbed entry (it holds no id), so the File type picker never lists Evans in the keeper build, and the reader, preview and writer leave the keeper graph with the entry. `IMPORTER_MODULE_FLAGS` in `src/components/ImportExportHubScreen.tsx` names `evans` as the importer's module, so the picker offers it only while that module is on. The `evans` row is on the keep-off list in `docs/agent/state/MODULE_KEEP_OFF.md`, with `verify:keep-off` holding it hidden. Admin's module chart and changelog copy name the module and say why it is hidden.

**What unhides it.** A separate landing after a real Evans XML export has been imported and proves the reader, the preview, the keeper confirm and the writer. That landing needs a new decision recorded, the `evans` row removed from the keep-off list, `MODULE_STATUS.evans` set to `active`, and the stubs deleted in the same change. The real export is Kim's to supply from her Evans program (an `.XML` export, not her `.XPEDX` files); no real file goes in the repo or in a message.

**Row 1 — Registry and Import/Export entry, behind the hidden `evans` module.** `src/domain/importers/evans/evansImporter.ts` registers the `evans-xml` format (`Evans XML export`, `.xml` files only) in `PLATFORM_IMPORTERS`; a broken XML file comes back as a plain warning and nothing is written. Tests: `src/domain/__tests__/evansImporterEntry.test.ts` plus `src/components/__tests__/evansXmlEntry.render.test.tsx` (offered while `evans` is on, absent when hidden), written red first. The first landing attempt, commit `29fae7cae` (queue `queue-1797870018160-29fae7c`), was quarantined as `failed-1797870018160-29fae7c` because the keeper precache reached 4641 KiB against the unchanged 4639 KiB ceiling; that branch is superseded by this module change.

**Keeper precache, measured on the keeper build (base `/`):** before this change, fresh `origin/main` `41e444c57` measured 4621 KiB (127 entries). After the hidden-module change, the keeper build measures 4621 KiB (127 entries, 627 static edges, boot 1213 KiB), with `dist/hidden-omitted.json` recording the `EvansXmlImporter` stub. Rows 2–4 follow the same rule, each landed on its own with the keeper precache measured.

## PART 2 ROWS (2026-12-21) — STOPPED AT THE KEEPER PRECACHE CEILING

**Row 1 — Registry and Import/Export entry: built and tested, NOT landed.** The code is in commit `29fae7cae` (queue `queue-1797870018160-29fae7c`), preserved on remote branch `failed-1797870018160-29fae7c`.

- **What it adds:** `src/domain/importers/evans/evansImporter.ts` registers the `evans-xml` format (`Evans XML export`, `.xml` files only) in `PLATFORM_IMPORTERS`, and `IMPORTER_MODULE_FLAGS` in `src/components/ImportExportHubScreen.tsx` offers it in the File type picker beside the spreadsheet importer module. A broken XML file comes back as a plain warning and nothing is written. Tests: `src/domain/__tests__/evansImporterEntry.test.ts` plus one case in `src/components/__tests__/backupExportSurfaces.render.test.tsx`, both written red first, then 3/3 pass. `npx tsc --noEmit`, `npm run lint`, `verify:readmes` and `verify:layers` pass.
- **Why it did not land:** the Merge Train quarantined it at 2026-12-21 ~16:20 UTC with `merge-train failure failed-1797870018160-29fae7c: keeper precache: 4641KiB exceeds the 4639KiB budget — biggest file: sql-wasm-Bu87Kycj.wasm (673 KiB)`. Measured locally on the keeper build (base `/`): fresh `origin/main` `41e444c57` is 4621 KiB; the branch is 4641 KiB. The growth is 20 KiB because the Evans reader and entry are bundled twice: about 10 KiB in `archiveAndImport.worker-*.js` (worker parse path) and about 10 KiB in the `registry-*.js` chunk (the screen picker imports `PLATFORM_IMPORTERS`).
- **Why rows 2–4 were not started:** the preview, keeper confirm and writer would add more code to the same two chunks (about 20–30 KiB more), so all of part 2 is blocked on the same ceiling. Per the job, no ceiling, budget, gate or existing test was changed, and no other code was trimmed to make room.
- **Options put to Bea and Kim:** (a) ship Evans as a hidden module stubbed out of the keeper build until a real export proves it, as HerdBoss is and as the 2026-12-14 decision says for an unproven import — the keeper precache then stays flat; (b) free about 30 KiB of keeper precache in a separate change; (c) another ruling. Nothing waits on another chat now; the failed branch stays until its commits land or are dropped.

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
