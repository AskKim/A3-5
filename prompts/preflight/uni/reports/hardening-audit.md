# Hardening Audit | 2026-12-03T00:00:00Z | freebuff

DELTA: no previous hardening run recorded in this workspace; this is the first entry.

## Verdict

FLAG (flagged=1 unresolved=1)

## Inventory

[LOW] `docs/THREAT_MODEL.md` §5 — records "6 occurrences across 4 non-test files"; measured 4
occurrences across the same 4 files. The budget itself is unchanged and not exceeded (measured is
lower), so this is bookkeeping, not risk → update the count to the measured 4 in the next baseline
edit.

[INFO] `public/ocr/worker.min.js` — the vendored tesseract worker still contains its upstream
`cdn.jsdelivr.net` default strings. The app passes explicit `workerPath`/`corePath`/`langPath`
(IMP-387), so no request reaches that origin; the string is a fallback default in third-party code,
not a load. Kept as declared known-intentional.

[INFO] Archive path rule — the ZIP readers (`backupArchive`, `backupVault`, `supportBundle`) unpack in
memory and read known entries by suffix; no extracted entry name is written to disk, so §6's
traversal rule has no surface to attack here. Every parser in §6 is still listed and bounded.

PASS: every property in `docs/THREAT_MODEL.md` §9 still holds — origins all in §4 or fixtures, no
font/analytics/script CDN in source, sinks under budget with no new sink, parsers listed and
bounded, archive rule holds, no control weakened (CSP still shipped by `vite-plugin-csp.ts`, no
allowlist entry added, no sanitizer disabled), advisory register still owned by the security step.

SCOPE: origin census over `src/`, `public/`, `index.html` | origins 46 distinct hosts found, all
§4-listed, declared links, or fixtures | sinks 4 / budget 6 | parsers 13 / listed 13. Not inspected:
`dist/` (deferred to `ci-guide`), dependency advisories (security step).

## Unresolved

| Finding | Owner action |
| --- | --- |
| §5 count says 6, measured 4 | correct the count when `docs/THREAT_MODEL.md` is next edited |

## Files Changed

`prompts/preflight/uni/reports/hardening-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=1 info=2
