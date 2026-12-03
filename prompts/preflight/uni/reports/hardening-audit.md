# Hardening Audit | 2026-12-03T13:02:28Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 114da462

DELTA: was 1 → now 1 | resolved none | new none | still open §5 budget bookkeeping

## Verdict

FLAG (flagged=1 unresolved=1)

## Inventory

[LOW] `docs/THREAT_MODEL.md` §5 — records "6 occurrences across 4 non-test files" while naming only
three (`PrintPreviewModal.tsx` ×2, `MarkdownLite.tsx`, `suggestionsBacklog.ts`); measured on this tree:
4 occurrences across those same 3 files, and only one is a live DOM write
(`src/components/PrintPreviewModal.tsx:614`, `stageEl.innerHTML = sanitizePrintStageHtml(bodyHtml)`) —
the others are one read and two comments. The budget is not exceeded (4 < 6), so this is bookkeeping,
not risk → correct both numbers (6 → 4, 4 → 3) in the next baseline edit.

[INFO] `public/ocr/worker.min.js` — the vendored tesseract worker still carries its upstream
`cdn.jsdelivr.net` defaults. `src/storage/ocrEngineAssets.ts` passes explicit same-origin
`workerPath`/`corePath`/`langPath` (IMP-387), so no request reaches that host; every other match for a
forbidden host is a guard record in the improvement registry or its prose. Kept as declared
known-intentional.

[INFO] Archive path rule — the ZIP readers (`backupArchive.ts`, `backupVault.ts`, `supportBundle.ts`)
unpack in memory (`Object.entries(unzipped)`) and read known entries by suffix; no extracted entry name
is written to disk, so §6's traversal rule has no surface to attack here. The share-target body is
bounded before buffering (`src/domain/shareTargetIntake.ts`: 150 MB per file, 300 MB total, plus a
declared `content-length` guard), and `workspaceBackupParsing.ts` still imports `MAX_JSON_BACKUP_BYTES`.

PASS: every property in `docs/THREAT_MODEL.md` §9 still holds — 85 distinct hosts found, all §4
origins, reference links, namespaces (`w3.org`, `schema.org`), fixtures or placeholders; no font,
script, style or analytics CDN in source; 4 sink occurrences against a budget of 6, no new sink, and
the one live write is sanitised; 13/13 §6 parsers still listed and bounded; archive rule holds; no
control weakened (`scripts/vite-plugin-csp.ts` still emits `script-src 'self'` + inline hashes +
`'wasm-unsafe-eval'`, both allowlists hold 0 entries, no skipped test, coverage floors untouched);
advisory register still owned by the security step per §7.

SCOPE: census over `src/`, `public/`, `index.html` plus 9 report/comparison files read | origins 12
named + the §4 reference-link class declared / 85 found | sinks 4 / budget 6 | parsers 13 / listed 13.
Not inspected: `dist/` (deferred to `ci-guide`), dependency advisories (security step).

## Unresolved

| Finding | Owner action |
| --- | --- |
| §5 says 6 occurrences across 4 files; measured 4 across 3 | correct both numbers when `docs/THREAT_MODEL.md` is next edited |

## Files Changed

`prompts/preflight/uni/reports/hardening-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=1 info=2
