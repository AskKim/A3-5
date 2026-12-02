# Hardening Audit | 2026-12-02T17:12:00Z | freebuff

## Verdict

FLAG (flagged=3 unresolved=3)

No security control is weakened. Every must-hold property in `docs/THREAT_MODEL.md` §9 holds on this
tree; the three open rows are two documentation gaps in §4's table and one defensive-hardening note
about the ZIP helper. `SCOPE` below says what was read.

DELTA: no previous `hardening-audit.md` existed, so no delta is computable — this is the first
recorded §9 re-verification. `resolved none | new none | still open none`.

## Inventory

§9 re-verified, one line per property:

1. **Origins** — origin census over `src/`, `public/` and `index.html` (ts/tsx/css/html/json/webmanifest): 50 distinct non-fixture hosts. 12 are named in §4 (`www.googleapis.com`, `oauth2.googleapis.com`, `graph.microsoft.com`, `outlook.live.com`, `calendar.google.com`, `geocoding-api.open-meteo.com`, `api.open-meteo.com`, `www.fda.gov`, `www.aphis.usda.gov`, `www.merckvetmanual.com`, `rabbit.org`, `askkim.github.io`); the rest are reference, government, university, manufacturer or retailer links, which §4 allows as link-kind egress. `[WARN]` two rows below.
2. **No third-party resource load** — no `fonts.googleapis.com`, `fonts.gstatic.com`, analytics, tag manager, CDN script or stylesheet in tracked source. Brand faces resolve from `public/fonts/`. PASS.
3. **Sink budget** — 6 `innerHTML` / `dangerouslySetInnerHTML` occurrences across the 4 non-test files §5 records (`PrintPreviewModal.tsx` x2, `MarkdownLite.tsx`, `suggestionsBacklog.ts`, plus 2 prose strings in improvement entries that are data, not sinks). Budget 6 → 6. PASS.
4. **Parsers** — `src/domain/importers/` holds the 8 §6 parsers plus `importerTypes.ts` (types only); `parseWorkspaceBackupJson`, the ZIP readers and the share-target POST body are all listed. No unlisted parser. Bounds re-read in `safeUnzipArchive` (entry count, per-entry size, declared total) and `validateUploadFileSize`. PASS, with the `[WARN]` below.
5. **Archive path rule** — no filesystem extraction exists: `safeUnzipArchive` returns an in-memory `Record<string, Uint8Array>` keyed by entry name, and archive photo paths are built with `sanitizePathSegment`. PASS for reachability; the helper itself has no `..`/absolute-name rejection, recorded below.
6. **Control integrity** — CSP intact: `script-src 'self'` + per-script `sha256-` hashes + `'wasm-unsafe-eval'`, no `unsafe-inline`/`unsafe-eval`; `connect-src` is exactly `self` + the six declared hosts (verified in `dist/index.html`). `scripts/layer-allowlist.json` 0 entries, `scripts/chunk-cycle-allowlist.json` 0 entries, 0 skipped tests (`it.skip`/`describe.skip`/`test.skip`), coverage floors present. PASS.
7. **Advisory register** — §7 still points at the security step and holds no list of its own. PASS.

`[WARN]` `docs/THREAT_MODEL.md` §4 — the table names neither `accounts.google.com` (OAuth authorize navigation) nor `login.microsoftonline.com` (authorize navigation plus the token fetch that `connect-src` does allow), nor `github.com` (release links) and `myrabbitry.github.io` / `tauri.app` / `www.gnu.org` (docs and sibling-site links) → 1-line fix: add the two OAuth hosts and one "reference/link-kind: github.com, sister sites, licences" row so property 1 can be checked against a complete table.
`[WARN]` `src/engine/primitives/sanitization.ts:140` `safeUnzipArchive` — bounds entry count and uncompressed size but never rejects `..` or absolute entry names; unreachable today because nothing writes the extracted keys to a path → 1-line fix: reject entries whose normalized name starts with `../` or `/` inside the helper, before it becomes reachable.

SCOPE: 14 files read (threat model, CSP plugin, sanitization, archive readers, bridge, allowlists, vitest config, origin census) | origins 12 declared / 50 found | sinks 6 / budget 6 | parsers 9 / 8 listed (+types). `dist/` egress (external URLs in the built output, manifest/icon/service-worker integrity, gzip budget) is deferred to `ci-guide` (`--deferred-gates hardening-dist-egress,pwa-audit`) and is not reported as a pass.

## Unresolved

- [WARN→LOW] `docs/THREAT_MODEL.md` §4 table is incomplete for the OAuth login hosts and for the link-kind reference hosts → owner action: add the rows named above; no code change.
- [WARN→LOW] `safeUnzipArchive` has no `..`/absolute entry-name rejection → owner action: add the rejection in the helper and a test; currently unreachable (in-memory keys only).

## Files Changed

`prompts/preflight/uni/reports/hardening-audit.md` (this report). The `_triage.md` line is appended by the sweep driver, which owns that shared file.

SEVERITY: crit=0 high=0 med=0 low=2 info=0
