# hardening-setup — 2026-12-29

**Scope:** `main` @ `0.1.0-alpha.4` (`234b35186`).

## Verdict

Already done — PASS. `docs/THREAT_MODEL.md` exists with all nine inventories and §9 must-hold properties; re-measured on this tree, no rewrite needed.

## Inventory

Measured by shell on this tree; inventories live only in `docs/THREAT_MODEL.md` per single-copy discipline.

- Origins: source `https://` scan shows the §4 programmatic origins plus reference/fixture hosts; synthetic placeholders (`example.com/org/test`, `workspace.local`, `app.test`, etc.) excluded.
- HTML sinks: 5 `innerHTML`/`dangerouslySetInnerHTML` matches in 3 non-test `src/` files (`PrintPreviewModal.tsx`, `MarkdownLite.tsx`, `suggestionsBacklog.ts`), plus `public/desktop-print.js` per §5 budget of 6 across 4 files.
- `eval(`/`new Function(`: none in non-test `src/`.
- ZIP readers: `zipSync`/`unzipSync` in backup archive/vault/bundle modules, routed through `safeUnzipArchive` per §6.
- Importers: `src/domain/importers/` present including `csvPedigreeImporter.ts`, `herdBossImporter.ts`, `kindlingCsvImport.ts`, `evans/`, `pedigreeOcrParser.ts`, `pdfScanExtractor.ts`, `conflictResolver.ts`.
- Sections present in `docs/THREAT_MODEL.md`: 1 Assets, 2 Adversaries, 3 Trust boundaries, 4 Egress allowlist, 5 HTML sinks, 6 Untrusted parsers, 7 Accepted advisories pointer, 8 CSP posture, 9 Must-hold properties, 10 Owner settings.
- Last reviewed in file: 2026-12-27.

## Unresolved

None.

## Files Changed

`prompts/preflight/uni/reports/hardening-setup.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
