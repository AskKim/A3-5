SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Evans name-only mentions reworked (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `workorder-after-tag-tidy` PHASE B row `Evans name-only mentions`, run by Buffy on the owner's waiver of the V3 start gate.
**Base:** `AskKim/A3-5` branch `freebuff/407605bc7c013502b8314011` on main `da26afe1b`.
**Rule read first:** `AskKim/buffy` `agent/archive/state/EVANS_XPEDX_FORMAT.md`. The 2026-12-15 audit page `EVANS_NAMING_2026-12-15.md` was retired in `ea885b4aa`; its naming proposal was read from git history.

## PART 1 — FOR HUMANS

Kim's ruling: Evans Software supplies inbound pedigree files, and this app's own printed pedigree is
separate. The word "Evans" stays only for real Evans Software exports (the `.XPEDX` flat file and the
existing `.XPEDX` messages). Where "Evans" was only a name for this app's own formal HTML pedigree
print, the plain words the app already uses ("formal pedigree print", "formal .HTM pedigree",
"Stacked Formal Pedigrees") replace it.

Seven source files changed: four comments or labels and three test files. No app behaviour, no data
path, no map key, no module id, no importer id and no keeper-visible message changed. The one string a
screen shows is the Admin Lost & Found summary for the Files hub, which now says "formal pedigree
prints" instead of "Evans charts".

Left alone, and why:

- `docs/agent/V3_TAG.md` — on `LIVE_DOCS.txt` (live reader: the app's V3 tag page); it names the real
  post-V3 Evans import. `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` points to it.
- `docs/agent/reports/WALK_FINDINGS.md` — on `LIVE_DOCS.txt`; `src/domain/humanAttentionRegister.ts`
  reads it. It is a dated walk record.
- `docs/agent/state/SITE_FIELD_GUIDE.md` — on `LIVE_DOCS.txt`; `docs/agent/rules/ARCHITECTURE_PASS.md`
  names it. Its line says "no Evans reader", which is still true.
- `docs/agent/state/MODULE_KEEP_OFF.md` — on `LIVE_DOCS.txt`; `verify:keep-off-modules` and
  `src/app/moduleHiderIds.ts` read it.
- `docs/agent/findings/V3_TAG_PAGE_CHECK_2026-12-19.md`, `CODE_REVIEW_IMAGES_2026-12-20.md`,
  `BRANCH_TRIAGE_2026-12-20.md`, `docs/agent/findings/docs-no-reader-2026-12-19.md` — the first three
  are on `LIVE_DOCS.txt`; `verify:live-docs` reads the fourth as its Tier 2 audit page.
- `docs/fixtures/import-samples/README.md` — `verify:fixtures` reads it; the sentence keeping the
  samples off real Evans Software stays word for word.
- `docs/decisions/decisions.json` — `verify:decisions` reads it; the live V3 row keeps its Evans words.
- `docs/agent/rules/MODULES_AND_OVERLAPS.md`, `docs/agent/rules/COVERAGE.md` — rules pages; they name
  the retired `evans-importer` module id and the removed `evansPedigreeImporter.ts` file as history.
- `docs/agent/team/DECISIONS.md`, `docs/agent/team/wire/*` — team and wire records; wire history is
  never rewritten.
- `docs/knowledge/01-system-overview.md`, `docs/knowledge/04-domain-engines.md`, `KNOWLEDGE_BASE.md` —
  the knowledge build reads the two sources and renders the third; the lines describe the real
  post-V3 Evans import.
- `ROADMAP.md` — describes the real post-V3 Evans and Everbreed imports.
- `prompts/master_system_prompt_old_v1.md`, `_old_v2.md` — old protected prompt copies describing the
  real Evans Software product.
- `src/domain/importers/README.md`, `scripts/verify-fixtures.ts`, `scripts/README.md`, and every
  `.XPEDX` message in `src/` (`HelpDocumentationModal.tsx`, `backupSentences.ts`,
  `pedigreeImportEngine.ts`, `backupArchive.ts`, the importers and exporters registries, `models.ts`,
  `syncAndExports.ts`, and their tests) — these name real Evans `.XPEDX` exports, so "Evans" stays.

Protection note: no page named by a rule, a gate, `LIVE_DOCS.txt` or an open row was edited. No image
was moved or edited.

## PART 2 — FOR AI / DEVELOPERS

**Strings replaced, file by file:**

| File | Old string | New string |
| --- | --- | --- |
| `src/domain/batchPrint.ts:13` | `Stacked Formal Evans-Style Pedigrees` | `Stacked Formal Pedigrees` |
| `src/domain/syncExportBuilders.ts:77` | `Options for an Evans-style HTML pedigree print.` | `Options for a formal HTML pedigree print.` |
| `src/domain/pdf/pedigreePdf.ts:94` | `3–8 generation ARBA/Evans pedigrees` | `3–8 generation ARBA formal pedigrees` |
| `src/domain/lostAndFound.ts:142` | `backups, spreadsheets, Evans charts, archives.` | `backups, spreadsheets, formal pedigree prints, archives.` |
| `src/domain/__tests__/carrierGenetics.test.ts:176` | `discloses carrier entries in Evans .HTM pedigrees` | `discloses carrier entries in formal .HTM pedigrees` |
| `src/domain/__tests__/showResults.test.ts:250` | `feeds show results into Evans .HTM, Shareable Card,` | `feeds show results into the formal .HTM pedigree, Shareable Card,` |
| `src/domain/__tests__/showResults.test.ts:343-352` | `// 1. Evans .HTM Pedigree` and `const evansHtml` | `// 1. Formal .HTM Pedigree` and `const formalHtml` (five assertions) |
| `src/domain/__tests__/syncAndExports.test.ts:181` | `generates valid Evans .HTM pedigrees` | `generates valid formal .HTM pedigrees` |
| `src/domain/__tests__/syncAndExports.test.ts:552` | `renders 7-gen and 8-gen Evans .HTM pedigrees` | `renders 7-gen and 8-gen formal .HTM pedigrees` |

**What did not change:** no function, type, export, map key, storage key, file name, module id,
importer id, exporter id or fixture file name changed. `generateFormalPedigreeHtml` is untouched. The
`evansHtml` local in the show-results test is a test variable only.

**Why the protected pages stay:** each one is named above with the rule, gate, `LIVE_DOCS.txt` entry
or open row that reads it. Re-check with `npm run verify:live-docs`, `npm run verify:decisions`,
`npm run verify:fixtures` and the `audit:docs` index.

**Checks:** `npm run verify:naming`, focused Vitest on the three changed test files and the Lost &
Found test, `npx tsc --noEmit`, `npm run verify:gates`, `npm run build`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `npm run verify:live-docs`, `npm run check:doc-claims` and
`git diff --check`.
