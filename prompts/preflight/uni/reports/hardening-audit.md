# Hardening Audit | 2026-12-25T08:50:11Z | freebuff | scorecard-job4-sweep-2026-12-25 @ 8565af041

**Base:** `8565af041` (current `origin/main`, 2026-12-25). **Mode:** `hardening-check` re-run against `docs/THREAT_MODEL.md` §9 on the alpha.4 sweep tip; earlier round-2 fixes stay on `main`.

SCORE: 100/100 | DELTA: was 100 → now 100 | resolved none | new none | still open none

## Verdict

PASS (fixed=12 unresolved=0)

The §9 controls hold on the current tree: no live third-party CDN load, no `unsafe-inline` or `unsafe-eval` added, CSP and both allowlists unchanged (`[]`), no skipped test or lowered coverage floor, advisory register still owned by §7. The 12 guard gaps closed in round 2 stay fixed and merged on `main`.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `npm run rules:load` | 0 | Rules loaded, receipt written under `/tmp` |
| `npm run verify:agent-config` | 0 | PASS — loaded rules match the tree; `AGENTS.md` 21,212 B, 11 generated files match |
| `npm run verify:silent-catches` | 0 | PASS — 604 silent catches, 0 uncommented, within the recorded baseline |
| Sink scan (`innerHTML`/`dangerouslySetInnerHTML`/`document.write`/`outerHTML`, non-test) | 0 | 6 occurrences across 4 files = §5 budget 6 across 4: `PrintPreviewModal.tsx:691` (two reads of parsed bodies) and `:740` (write through `sanitizePrintStageHtml`), `public/desktop-print.js:426` (sanitised template parse), plus prose comments at `MarkdownLite.tsx:11` and `suggestionsBacklog.ts:348`; live writes use `sanitizePrintStageHtml` / `sanitizePrintHtml` |
| Forbidden third-party font CDN grep (`fonts.googleapis.com`, `fonts.gstatic.com` in `src/`, `public/`, `index.html`) | 0 hits | No live CDN reference; brand faces are self-hosted under `public/fonts/` |
| CSP / allowlist / skipped-test / coverage-floor read | 0 | `scripts/vite-plugin-csp.ts` intact (`script-src 'self'`, `style-src 'self' 'unsafe-inline'` unchanged); `scripts/layer-allowlist.json` and `scripts/chunk-cycle-allowlist.json` both `[]`; no new skip or floor change |
| Scope delta since `10e732051` | — | 46 Phase-A scope files changed on main before this re-check; only new URL string is a UI placeholder (`https://myrabbitry.github.io`), no new sink, no new/removed parser files, no CSP/allowlist/skip/floor change, no font CDN reference |

The built-output half (`dist/` egress, manifest/icon/service-worker integrity, gzip budget) is deferred to `ci-guide` as `hardening-dist-egress` and `pwa-audit`; it was not run here and is not claimed as a pass.

### Findings (round-2 history; all fixed on `main`)

| # | Sev | Finding | Status |
| ---: | --- | --- | --- |
| 1 | [CRIT] | ZIP archive path rule missing in extracted entry paths | Fixed — `3069ad5f6`, merge `4053bc5d2` |
| 2 | [HIGH] | Kindling CSV import unbounded, unlisted and partial on failure | Fixed — `f6664ded4`, merge `cc3d1a0f8` |
| 3 | [HIGH] | Evans XML and HerdBoss JSON import readers lacked bounds | Fixed — `bf8fd7cc8`, merge `74aed624d` |
| 4 | [MED] | Backup integrity accepted a half-stripped seal | Fixed |
| 5 | [MED] | Rollback/restore failure handling gaps | Fixed |
| 6 | [MED] | Partial-write and rollback paths lacked explicit handling | Fixed |
| 7 | [MED] | Storage/API failure reporting gaps | Fixed |
| 8 | [MED] | Swallowed storage/actions failures showed success | Fixed — `7cc135457`, merge `24dd7b6ab` |
| 9 | [MED] | Install prompt rejection was unhandled | Fixed — `024c35b73`, merge `1819fc4ea` |
| 10 | [LOW] | §5 sink budget drift | Fixed — `a0f30cef0`, merge `87cccce24` |
| 11 | [LOW] | Baseline inventory drift in §4/§6 | Fixed — `cd2ca955f`, merge `73503df06` |
| 12 | [LOW] | Fallback snapshot clone used unconditional `structuredClone` | Fixed |

## Unresolved

None. The deferred `dist/` checks belong to `ci-guide`; no open finding is claimed as a pass.

## Files Changed

`prompts/preflight/uni/reports/hardening-audit.md`; `prompts/preflight/uni/reports/_triage.md` (one line appended by the sweep).

SEVERITY: crit=0 high=0 med=0 low=0 info=0
