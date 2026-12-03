<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Attribution & Licensing Audit | 2026-12-03T13:20:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 0.1.0-alpha.3

## Verdict
FLAG (flagged=1 unresolved=1) — the tree is repaired and consistent; one licence call is not this step's to make.

## Inventory
- Project licence: `LICENSE` carries the full AGPL-3.0-or-later text; `package.json` `license` is `AGPL-3.0-or-later`; the About/footer links the public source repository.
- Production inventory: 23 packages parsed from `package-lock.json` (bmp-js, fflate, idb-keyval, is-url, lucide-react, node-fetch, opencollective-postinstall, react, react-dom, regenerator-runtime, scheduler, sql.js, tesseract.js, tesseract.js-core, tr46, wasm-feature-detect, webidl-conversions, whatwg-url, workbox-core, workbox-precaching, workbox-routing, workbox-strategies, zlibjs).
- Notices drift: 0 production packages missing from `THIRD_PARTY_NOTICES.md`; rows added 0, refreshed 0, removed 0 (the table already matched the lockfile, so nothing was rewritten).
- Licence classes: all 23 are on the compatible list (MIT/Apache-2.0/ISC/0BSD family) except the `lightningcss` build-tool family, which stays under `## Flagged For Review` as 12 MPL-2.0 packages at 1.33.0.
- Runtime assets: `sql.js` WASM, Tesseract worker assets, bundled icon set and the three self-hosted brand faces (Fraunces, Plus Jakarta Sans, JetBrains Mono; SIL OFL 1.1) are named; `public/fonts/OFL.txt` ships beside them; no `fonts.googleapis.com` / `fonts.gstatic.com` reference exists in the tracked tree.
- `public/THIRD_PARTY_NOTICES.txt`: present and consistent with the Markdown copy.

## Unresolved
| Item | Why this step cannot close it | Owner action |
| --- | --- | --- |
| `lightningcss` / `lightningcss-*` 1.33.0 — 12 MPL-2.0 packages (file-level copyleft, build-time only) | A licence-compatibility decision, not a notice edit; the row is already under `## Flagged For Review` | Decide: accept MPL-2.0 for build tooling on the record, or replace the minifier |

## Files Changed
`prompts/preflight/uni/reports/attribution-audit.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0
