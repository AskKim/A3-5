SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Evans naming audit — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

A read-only survey of the word "Evans" in A3-5 on fresh `origin/main` `8b8230183` found **519 mentions in 110 files** (417 lines). Two counts agree: `git grep` and the sorted list.

- **Real data path — 9 mentions:** the chart reader in `src/domain/importers/evansPedigreeImporter.ts` (`parseEvansHtmlEntry`, `parseEvansPedigreeFiles`, `EvansPedigreeImporter.parse`). It ships hidden and has only run on an invented sample; no real Evans file has been run through it. Real Evans data is the `.XPEDX` flat-file format, and no reader for it exists.
- **Stale claim — 11 mentions:** nine are corrected on `fix/evans-stale-claims-2026-12-15`. Two dated historical records are left alone: the archived 2026-12-04 sweep ledger row is history, not a current claim (the old `evans-htm` exporter id is gone); the 2026-12-14 wire note is a past-dated message that already says not to build on the old active state, and the wire is not rewritten or signed here.
- **Name only — 499 mentions:** labels, comments, tests, fixtures, document names, module ids and historical notes; left unchanged in this job. Load-bearing module id `evans-importer` and importer id `evans-pedigree` stay.

**Naming proposal.** Use **"pedigree chart file (.HTM)"** for the chart reader, its file picker, importer label and diagnostics, and **"formal pedigree print (.HTM)"** for the app's own printable HTML pedigree; keep **Evans** only for real Evans Software exports and the measured `.XPEDX` flat-file finding.

The full report lives in the `AskKim/Misc` repository at `staging/evans-naming-audit-2026-12-15/REPORT.md` (public repo, counts and code paths only) and is not durable yet. This page is the durable half.

**Update, 2026-12-15 — the `.HTM` reader was removed, not renamed.** Bea ruled that the hidden Evans `.HTM` reader be removed because it was hidden, had only ever run on an invented sample, and no real Evans `.HTM` file exists anywhere; real Evans exports are `.XPEDX` flat files. The reader, its `evans-importer` module id and build stubs, its chart routing, invented `.HTM` sample and chart-only tests are deleted. A `.XPEDX` reader and exporter remain post-V3 work.

## PART 2 — FOR AI / DEVELOPERS

The 11 stale claims and the fixes: `src/domain/models.ts:15` and `src/domain/syncAndExports.ts:9` now name the app's own formal pedigree print and say there is no Evans Software exporter; `src/app/adminModuleReference.ts:286` now says the reader ships hidden, has only run on an invented sample and no real Evans file has been run through it, and its `evidence` is set to `untested` (the invented-sample suite stays named); `src/domain/importers/herdBossSecondaryAndPhotos.ts:752,760` now name the existing `Spreadsheet & JSON Pedigree Importer`; `KNOWLEDGE_BASE.md:166,712` and their sources `docs/knowledge/01-system-overview.md:108` and `docs/knowledge/04-domain-engines.md:157` now state the imports are planned post-V3/pre-V4 work, the Evans chart reader ships hidden, has only run on an invented sample, and no import is claimed. The archived sweep ledger and wire note are unchanged as dated history and are named in the Misc report.
