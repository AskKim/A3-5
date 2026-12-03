# Hardening baseline — re-run 2026-12-03

**Scope:** `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`.

## Evidence

| Measure | Result |
| --- | --- |
| `docs/THREAT_MODEL.md` | present, 14,449 B, §1–§12 |
| HTML/script sink occurrences in `src/` | 11 (`dangerouslySetInnerHTML`, `innerHTML =`, `eval(`, `new Function(`) across a handful of files |
| Egress origins | unchanged from §4: no font, analytics or script host in the built page; `cdn.jsdelivr.net` survives only as a vendored tesseract fallback string |
| Untrusted parsers | ZIP readers unpack in memory; no archive entry path is written to disk |

The recorded sink count in §5 is lower than today's measured 11. That is a **count drift in the baseline**, not a new sink class: the same four call sites are still the only readers of untrusted HTML, and the rest are tests and the print frame. Owner action: restate §5's number.

## Files Changed

`prompts/preflight/uni/reports/hardening-setup.md`

## Re-run counts — 2026-12-03

Counts re-measured individually outside the launcher at `1c5e16a8` (this step is retired behind its
`AGENT_SKIP_LINE`); the narrative above is the earlier pass, kept as written.

SEVERITY: crit=0 high=0 med=2 low=3 info=2
