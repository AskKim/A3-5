# Hardening Audit — 2026-12-29 — freebuff — main @ 234b35186

## Verdict

PASS. `docs/THREAT_MODEL.md` §9 must-hold properties re-verified on current main.

## Inventory

| Property | Result |
| --- | --- |
| 1. Origins in §4 | Source `https://` scan shows the allowlisted origins plus synthetic fixtures; navigation/reference hosts documented in §4; `msedge.sf.dl.delivery.mp.microsoft.com` appears only in test fixtures for the Windows WebView2 installer workflow |
| 2. No font CDN / analytics / third-party script | PASS — self-hosted fonts, no CDN reference in `src/`, `public/` or `index.html` |
| 3. Sink budget | PASS — 5 `innerHTML`/`dangerouslySetInnerHTML` matches across 3 non-test `src/` files plus `public/desktop-print.js`, matching §5 budget of 6 across 4 files; no `eval`/`new Function` in non-test source |
| 4. Parser inventory | PASS — listed importers, backup JSON parser, ZIP readers and share-target body present; no new unlisted untrusted parser |
| 5. Archive path rule | PASS — ZIP readers route through `safeUnzipArchive` per §6 |
| 6. Controls intact | PASS — CSP plugin present, no `unsafe-inline`/`unsafe-eval` in `script-src`, no new allowlist entries |
| 7. Advisory register | PASS — owned by security step; `npm audit --omit=dev` reports 0 vulnerabilities in production dependencies |

## Unresolved

None.

## Files Changed

`prompts/preflight/uni/reports/hardening-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
