# Attribution & Licensing Audit — 2026-12-24T20:19:00Z — freebuff — preflight-alpha4-sweep-2026-12-24 @ 6344e6f86

**Base:** `6344e6f865fde7bcca049154734b336d575f09d1` (fresh `origin/main`, 2026-12-24T19:40Z).
**Fix merge (round 2):** `7e208e24fa48981c48e7696dfe83f04214ec88cc` (merge commit for `5ebf53225` onto `main`; the Merge Train later reported its run tip as `515b6a8`).
**Mode:** full sweep step `attribution-audit`, sweep re-check at the alpha.4 tip. No notices, licence, source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file or live-repo change this run; only this report was refreshed. The engine bump to `0.1.0-alpha.4` (`cecbfaa78`) kept the production set at 25 packages and updated the notices row.

## Verdict

SCORE: 100/100 — PASS (flagged=0 unresolved=0)

The tree is repaired and consistent with the actual build. Every shipped production package has one accurate row, including `@askkim/offline-pwa-engine` `0.1.0-alpha.4`; the shipped runtime files have a named source and version, the app exposes its source and notices, the font licence matches the shipped font metadata, and the old MPL-2.0 flag is resolved by evidence that it is dev-only and not redistributed. `public/THIRD_PARTY_NOTICES.txt` now ships in `dist/` and carries the alpha.4 row. No licence conflict needs a library swap or a decision from Kim.

Score rule: start at 100, minus 10 per open HIGH finding, minus 6 per open MED finding, minus 2 per open LOW finding. All six findings are fixed on `main`, so the final score is 100/100.

## Inventory

- **Production inventory:** 25 packages reachable from the root `dependencies` in `package-lock.json` (lockfileVersion 3). Licence classes: AGPL-3.0-or-later 1 (`@askkim/offline-pwa-engine`), Apache-2.0 5, MIT 17, ISC 1, BSD-2-Clause 1. All are on the compatible list.
- **Notices drift repaired (round 2) and re-checked (this run):** old table 101 rows → new table 25 rows. Added 1 row (`@askkim/offline-pwa-engine`, AGPL-3.0-or-later, lock `package-lock.json:66`), now at `0.1.0-alpha.4` after the engine bump. Refreshed 2 rows (`fflate` `0.8.3→0.8.4`, lock line 5515; `lucide-react` `1.83.0→1.89.0`, lock line 6924). Removed 77 stale dev-only rows. Re-check this run: the lockfile and the table match exactly (25 production packages, 25 rows, 0 extra, 0 missing); `public/THIRD_PARTY_NOTICES.txt` and `dist/THIRD_PARTY_NOTICES.txt` both carry `0.1.0-alpha.4`.
- **Runtime assets checked:** `assets/sql-wasm-Bu87Kycj.wasm` (built from `node_modules/sql.js/dist/sql-wasm.wasm`, sql.js 1.17.0 MIT, SHA-256 `6918fd54c1192011b85af0365a819411285bb5579b9ae6a7308778a1750a2765`); `assets/sqlite3-1OfyVWLO.wasm` from `public/sqlite-wasm/sqlite3.wasm` (`@sqlite.org/sqlite-wasm` 3.55.0-build1 Apache-2.0, SHA-256 `179b9ead9276152427a51ff88a9e670fb35a13ff432713f9fdf0a4788ecdb3b5`); `public/ocr/worker.min.js`, `public/ocr/tesseract-core-simd-lstm.wasm.js`, `public/ocr/eng.traineddata.gz` (hashes match `scripts/hidden-payload-manifest.json`; tesseract.js 7.0.0 / tesseract.js-core 7.0.0 / `@tesseract.js-data/eng` 4.0.0_best_int); the bundled Lucide icon set (lucide-react 1.89.0 ISC); the three self-hosted brand faces with `public/fonts/OFL.txt`; and project-owned icons/splash screenshots/Admin Quick Add sample pack (no third-party origin).
- **Public notices file:** created `public/THIRD_PARTY_NOTICES.txt` (92 lines, plain-text copy of `THIRD_PARTY_NOTICES.md` with the same wording and no Markdown markup); `dist/THIRD_PARTY_NOTICES.txt` is emitted by the build and linked from About and the privacy page.
- **PWA precache:** `public/THIRD_PARTY_NOTICES.txt` is outside the `.txt` precache glob; dev preview measured 131 entries / 4975 KiB against 132 / 4976, keeper 123 entries / 4643 KiB. No new entry or ceiling change.

### What was checked, with evidence

| Surface | Evidence |
| --- | --- |
| Project licence and source offer | `LICENSE` carries AGPL-3.0-or-later, `LICENSE-APACHE` carries Apache-2.0, `NOTICE` names AskKim and contributors, `package.json` licence is `AGPL-3.0-or-later`. The About window has `Source code` → `https://github.com/AskKim/Pedigree` at `src/components/AboutModal.tsx:280`, plus `Third-party notices` at `:286` and `Privacy and data map` at `:292`. `public/privacy.html:77` points source and threat model at `AskKim/Pedigree` and links `THIRD_PARTY_NOTICES.txt`. |
| Production dependency set vs notices | `THIRD_PARTY_NOTICES.md:14-39` lists the 25 production packages with the versions and licences in `package-lock.json`. The AGPL engine row is at line 16 with `0.1.0-alpha.4`; the two corrected production versions are `fflate` 0.8.4 and `lucide-react` 1.89.0. |
| Copyleft in the shipped bundle | The only production AGPL component is the project's own `@askkim/offline-pwa-engine` 0.1.0-alpha.4 row; no other copyleft package is in the 25-package production tree. `lightningcss` 1.33.0 (MPL-2.0) and its platform packages have `"dev": true` in `package-lock.json:6634`; no lightningcss library code or platform binary is in `dist/` or the bundle (only compiled CSS output remains), so it is recorded and resolved under `THIRD_PARTY_NOTICES.md:72-87`, not distributed. |
| WASM provenance | `THIRD_PARTY_NOTICES.md:44-51` names `assets/sql-wasm-*.wasm`, its `node_modules/sql.js/dist/sql-wasm.wasm` source, version 1.17.0 and SHA-256, and the `public/sqlite-wasm/sqlite3.wasm` version and SHA-256. The hashes equal the files in `node_modules/sql.js/dist/` and `public/sqlite-wasm/`; `dist/assets/sql-wasm-Bu87Kycj.wasm` and `dist/assets/sqlite3-1OfyVWLO.wasm` are the shipped copies. |
| Fonts and OFL | The WOFF2 name tables say Fraunces copyright 2020, Plus Jakarta Sans 2020 and JetBrains Mono 2020. `public/fonts/OFL.txt:10,13` now say Copyright 2020 for Fraunces (was 2018); Plus Jakarta Sans at lines 108,111 and JetBrains Mono at lines 206,209 match their embedded metadata. All three families have full SIL OFL 1.1 text beside the `woff2` files, which are precached; no font CDN reference exists. |
| Icon set and vendored OCR assets | `lucide-react` 1.89.0 ISC is in the table (line 22) and non-NPM notes (line 53). The three OCR files are named with path, package and version in `THIRD_PARTY_NOTICES.md:60-64`; `npm run verify:module-hidability` passed its manifest/notices provenance audit. |
| Stale old report claims corrected | The previous report claimed 23 production packages, a present `public/THIRD_PARTY_NOTICES.txt`, an About source link and 0 notices drift. Current main contradicted all four; this report and the fix commit replace those claims with the measured 25-package tree and the new files/links. |

## Findings

| # | Severity | Status | Finding, fix and evidence |
| --- | --- | --- | --- |
| 1 | HIGH | FIXED | **About/footer had no public source link and the privacy page named the dev copy.** Per the audit step, a missing AGPL source link is a blocker. Fixed in `5ebf53225` (merge `7e208e24`): `AboutModal.tsx:55-56,272-294` adds `Source code` → `https://github.com/AskKim/Pedigree`, `Third-party notices`, and keeps `Privacy and data map`; `public/privacy.html:77` now points source and threat model at `AskKim/Pedigree`. |
| 2 | HIGH | FIXED | **No public attribution file shipped and the app showed none.** `public/THIRD_PARTY_NOTICES.txt` did not exist and `dist/` had no notices file, while the old report said it was present. Fixed in `5ebf53225` (merge `7e208e24`): created the 92-line plain-text file, linked it from About (`AboutModal.tsx:56,282-287`) and the privacy page (`public/privacy.html:77`), and confirmed `dist/THIRD_PARTY_NOTICES.txt` is emitted. |
| 3 | HIGH | FIXED | **Notices table was stale, missed the AGPL engine and named wrong versions.** It had 101 rows including 77 dev-only packages, no `@askkim/offline-pwa-engine`, `fflate` 0.8.3 vs lock 0.8.4 and `lucide-react` 1.83.0 vs lock 1.89.0. Fixed in `5ebf53225` (merge `7e208e24`): rewrote `THIRD_PARTY_NOTICES.md:12-38` from `package-lock.json` to the exact 25-package production tree; custom lock check passes with 0 missing and 0 extra rows. |
| 4 | MED | FIXED | **Font licence named the wrong copyright year.** `public/fonts/OFL.txt` said Fraunces Copyright 2018 while the shipped `fraunces-latin.woff2` name table embeds `Copyright 2020 The Fraunces Project Authors`. Fixed in `5ebf53225` (merge `7e208e24`): `public/fonts/OFL.txt:10,13` now say 2020; the other two families already matched. |
| 5 | MED | FIXED | **`sql-wasm.wasm` and the served SQLite WASM had no recorded file/version/hash provenance.** The old text only named `sql.js`. Fixed in `5ebf53225` (merge `7e208e24`): `THIRD_PARTY_NOTICES.md:43-51` records both source paths, versions and SHA-256 hashes, and the shipped `dist/assets/sql-wasm-Bu87Kycj.wasm` / `sqlite3-1OfyVWLO.wasm` match them. |
| 6 | MED | FIXED | **The existing MPL-2.0 `lightningcss` flag was carried as an unresolved owner decision without evidence.** Fixed in `5ebf53225` (merge `7e208e24`): `THIRD_PARTY_NOTICES.md:72-87` keeps the original flag wording under `Resolved Reviews` and adds the evidence that `lightningcss` 1.33.0 is `dev: true` in `package-lock.json:6634` and no library or platform binary is in `dist/`; `## Flagged For Review` is `None.` and no licence text or owner decision is required for the shipped app. |

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `npm run lint` | 0 | `tsc --noEmit` passed |
| `npx vitest run src/components/__tests__/privacyLinks.render.test.tsx src/components/__tests__/aboutModal.render.test.tsx src/app/__tests__/hiddenPayloadManifest.test.ts src/app/__tests__/rescuePrecache.test.ts src/components/__tests__/coldStoreKeeperWords.test.ts` | 0 | 5 files, 34 tests passed |
| `npm run verify:module-hidability` | 0 | PASS — 48 modules; 3 vendored files hashed and traced to upstream package/version; notices agree |
| `npm run verify:gates` | 0 | PASS — every gate green |
| `npm run verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run verify:landing-tree` | 0 | PASS — no test-made file in tree or branch commits |
| `npm run preflight:lint` | 0 | `PREFLIGHT_LINT_OK` |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | manifest valid (31 steps); generated files in sync |
| `npm run verify:bundle-budget` | 0 | PASS — dev preview 131/4975 of 132/4976 entries/KiB; keeper 123/4643; no ceiling raised |
| `git diff --check` | 0 | Clean |
| Lockfile-vs-notices check (Node parser over `package-lock.json` and the table) | 0 | 25 rows match production lock exactly at 6344e6f86; 0 missing, 0 extra; engine row `0.1.0-alpha.4` |
| `npm run -s verify:module-hidability` | 0 | PASS — 48 registered modules; 3 vendored files hashed and traced to upstream package/version; notices agree |
| `npm run -s verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run -s verify:landing-tree` | 0 | PASS — no test-made file in tree or branch commits |
| Main CI on the merged tree | RUNNING | `ci.yml` run `51567805463` on `515b6a8` (includes `5ebf53225`) was pending at round-2 write; at this sweep tip the remote `CI` workflow on `6344e6f86` is completed success |

## Fix landing log

| Finding | Commit | Merge onto main | Landed |
| --- | --- | --- | --- |
| 1–6 | `5ebf532251a782685e4e2808cb956006c91e39b1` | `7e208e24fa48981c48e7696dfe83f04214ec88cc` | 2026-12-24T10:40Z |

`KNOWLEDGE_BASE.md` was regenerated in the fix commit; no budget file was edited. The fix branch `queue-1798107847450-5ebf532` was consumed by the Merge Train. This report and its triage line are a separate landing.

## Unresolved

None.

## Files Changed

This sweep run: `prompts/preflight/uni/reports/attribution-audit.md` only (report refreshed; no notices, licence, source or config file changed).

Round-2 fix landings (all on `main`): `THIRD_PARTY_NOTICES.md` (25-package production table, runtime asset hashes, resolved lightningcss review), `public/THIRD_PARTY_NOTICES.txt` (plain-text copy that ships), `public/fonts/OFL.txt` (Fraunces copyright year 2020), `public/privacy.html` (source links point at `AskKim/Pedigree`; notices link), `src/components/AboutModal.tsx` (Source code, Third-party notices and Privacy links), `KNOWLEDGE_BASE.md` (regenerated).

SEVERITY: crit=0 high=0 med=0 low=0 info=0
