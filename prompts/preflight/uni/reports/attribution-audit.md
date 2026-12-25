# Attribution & Licensing Audit — 2026-12-25T08:50:11Z — freebuff — scorecard-job4-sweep-2026-12-25 @ 8565af041

**Base:** `8565af041` (current `origin/main`, 2026-12-25). Latest main adds 46 Phase-A scope files since `10e732051`; `package.json` and `package-lock.json` change only to pin exact versions, with no change to dependency versions, the notices, licence files or runtime assets, and the closure/notices checks were re-run at this tip.
**Mode:** full sweep step `attribution-audit`, sweep re-check at the alpha.4 tip. No notices, licence, source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file or live-repo change this run; only this report was refreshed. The engine bump to `0.1.0-alpha.5` (`5ac602eab`) kept the production closure at 25 packages and updated the notices row.

## Verdict

SCORE: 100/100 — PASS (flagged=0 unresolved=0)

The tree is repaired and consistent with the current lockfile. Every shipped production package in the 25-package closure has one accurate row, including `@askkim/offline-pwa-engine` `0.1.0-alpha.5`; the shipped runtime files have a named source and version, the app exposes its source and notices, the font licence matches the shipped font metadata, and the old MPL-2.0 flag is resolved by evidence that it is dev-only and not redistributed. `public/THIRD_PARTY_NOTICES.txt` and `THIRD_PARTY_NOTICES.md` both carry the alpha.5 row. No licence conflict needs a library swap or a decision from Kim.

Score rule: start at 100, minus 10 per open HIGH finding, minus 6 per open MED finding, minus 2 per open LOW finding. All six findings stay fixed on `main`, so the final score is 100/100.

## Inventory

- **Production inventory (re-checked 2026-12-25):** 25 packages in the production dependency closure reachable from root `dependencies` in `package-lock.json` (lockfileVersion 3). Licence classes: AGPL-3.0-or-later 1 (`@askkim/offline-pwa-engine`), Apache-2.0 5, MIT 17, ISC 1, BSD-2-Clause 1. All are on the compatible list.
- **Notices drift re-check:** lockfile closure vs the notices table = 25 production packages, 25 rows, 0 missing, 0 extra. The engine row is `@askkim/offline-pwa-engine` `0.1.0-alpha.5` (AGPL-3.0-or-later) in both `THIRD_PARTY_NOTICES.md:16` and `public/THIRD_PARTY_NOTICES.txt:15`; no stale `0.1.0-alpha.4` row remains. `## Flagged For Review` still says `None.`
- **Project licence and source offer:** `package.json` `license` is `AGPL-3.0-or-later`; `LICENSE` starts with the GNU Affero General Public License text; `README.md` and `public/privacy.html` link the public source `AskKim/Pedigree`; `NOTICE` and `LICENSE-APACHE` are present.
- **Runtime assets checked:** sql.js WASM, `public/sqlite-wasm/sqlite3.wasm`, OCR worker/core/traineddata assets, the bundled Lucide icon set, the three self-hosted brand faces with `public/fonts/OFL.txt` (Fraunces, Plus Jakarta Sans, JetBrains Mono, SIL OFL 1.1), and project-owned icons/splash screenshots/Admin Quick Add sample pack. No live font CDN reference exists in `src/`, `public/` or `index.html`.

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| Lockfile-vs-notices check (Node parser over `package-lock.json` and the table) | 0 | 25 rows match production closure at `8565af041`; 0 missing, 0 extra; engine row `0.1.0-alpha.5` |
| `npm run verify:module-hidability` | 0 | PASS — 48 registered modules; 3 vendored files hashed and traced to an upstream package/version; notices agree |
| `npm run verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes and 144 decisions rendered and synced |
| `npm run preflight:lint` | 0 | `PREFLIGHT_LINT_OK` |
| Forbidden font CDN grep in `src/`, `public/`, `index.html` | 0 files | No live CDN reference |
| `git status --short` | 0 | Report-only run after writing this report |

The earlier round-2 focused tests and full `verify:gates` run are carried from the 2026-12-24 report; they were not re-run here.

## Unresolved

None.

## Files Changed

This sweep run: `prompts/preflight/uni/reports/attribution-audit.md` only (report refreshed; no notices, licence, source or config file changed).

Round-2 fix landings (all on `main`): `THIRD_PARTY_NOTICES.md` (25-package production table, runtime asset hashes, resolved lightningcss review), `public/THIRD_PARTY_NOTICES.txt` (plain-text copy that ships), `public/fonts/OFL.txt` (Fraunces copyright year 2020), `public/privacy.html` (source links point at `AskKim/Pedigree`; notices link), `src/components/AboutModal.tsx` (Source code, Third-party notices and Privacy links), `KNOWLEDGE_BASE.md` (regenerated).

SEVERITY: crit=0 high=0 med=0 low=0 info=0
