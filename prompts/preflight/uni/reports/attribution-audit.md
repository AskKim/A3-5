# Attribution & Licensing Audit — 2026-12-29 — freebuff — main @ 234b35186

## Verdict

PASS. Licence files and compiled notices agree with the current lockfile.

## Inventory

| Check | Result |
| --- | --- |
| `LICENSE` | GNU AGPL-3.0 text present (34,523 B); `package.json` license `AGPL-3.0-or-later` |
| `THIRD_PARTY_NOTICES.md` | Present (4,968 B); includes `@askkim/offline-pwa-engine` row at pinned `0.1.0-alpha.5` |
| `public/THIRD_PARTY_NOTICES.txt` | Present; carries the same engine row |
| `npm run verify:modules` | exit 0 — modules verified and synced |
| `npm run verify:versions` | exit 0 — version alignment includes the notices tree |
| Lockfile production closure | 25 production packages, all compatible licences (MIT/Apache-2.0/ISC/BSD-2-Clause/AGPL-3.0-or-later) per prior closure check on the same lockfile; no dependency change this run |

## Unresolved

None.

## Files Changed

`prompts/preflight/uni/reports/attribution-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
