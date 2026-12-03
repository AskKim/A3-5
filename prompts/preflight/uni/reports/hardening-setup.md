# One-Time Hardening Baseline — completion record

## Verdict

PASS

## Inventory

`docs/THREAT_MODEL.md` already exists (10 sections plus the two audience parts). It was verified in
place, not regenerated: §4 allowlist, §5 sink budget, §6 parser inventory and §9 must-hold list match
the tree, and §8 records the shipped build-time CSP (IMP-400). Nothing was rewritten.

Measured this run (shell available, so commands rather than search):

- Origins: census over `src/`, `public/` and `index.html`. Every host resolves to a §4 row
  (Google/Microsoft/calendar/Open-Meteo, `askkim.github.io`), the declared reference and retailer set
  (fda, aphis, merckvetmanual, rabbit.org, tractorsupply, nutrenaworld, mannapro,
  veterinarypartner.vin), or a synthetic fixture (example.org/com/test, workspace.local,
  app.example, evil.example, oakridge-example.test, meadowbrook.example). No font, analytics or
  third-party script host in source.
- HTML sinks: 4 occurrences across 4 non-test files (`PrintPreviewModal.tsx` x2,
  `MarkdownLite.tsx`, `suggestionsBacklog.ts`), matching §5's four-file list; §5 records 6
  occurrences, so the recorded count is two higher than measured.
- Parsers: 8 importers (`universalPedigreeImporter`, `herdBossImporter`, `csvColumnMapper`,
  `csvStarterTemplate`, `pedigreeOcrParser`, `pdfScanExtractor`, `conflictResolver`, `registry`),
  `parseWorkspaceBackupJson`, the ZIP readers in `backupArchive`/`backupVault`/`supportBundle`, and
  the share-target POST body in `sw.ts` — all listed in §6.
- ZIP rule: the archive readers unzip in memory and select known entries (`binder/`,
  `photos/manifest.json`); no reader writes an entry path to the filesystem, so there is no
  traversal target. `DANGEROUS_KEYS` (`__proto__`/`constructor`/`prototype`) is enforced in
  `src/features/csv-importer/csvParser.ts` and `src/engine/primitives/sanitization.ts`.

## Unresolved

None. The §5 count mismatch is a baseline bookkeeping item, reported by `hardening-check`.

## Files Changed

`prompts/preflight/uni/reports/hardening-setup.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=1
