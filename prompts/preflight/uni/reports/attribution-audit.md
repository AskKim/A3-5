# Attribution And Licensing Audit | 2026-12-02 | freebuff

**Step:** `attribution-audit` · **Branch:** `freebuff/c6d4b256055330dd8245c665` · **Version:** `0.1.0-alpha.3` · **HEAD:** `b935c9c0`
**Depth:** full tree + `package-lock.json`. Report-only sweep: nothing in the tree needed repair, so no tree file was edited.

## Verdict

FLAG (flagged=1, unresolved=1) — the notices already match `package-lock.json` exactly (100 production packages, 100 rows), the AGPL source offer is in place and no font is fetched from a CDN; one licence family stays outside the compatible list and needs a person. This is not a pass and not a release sign-off.

## Inventory

- **Lockfile parse** — `node` over `package-lock.json`, `dev: true` entries excluded: **100 production packages**. `THIRD_PARTY_NOTICES.md` carries **102 matched table rows = 2 header rows + 100 data rows**, so the set matches; rows added 0, refreshed 0, removed 0, and a re-parse after the check produced no diff (nothing was written).
- **Path form (INFO, not a gap)** — six packages are nested in the lockfile as `@tailwindcss/oxide-wasm32-wasi/node_modules/<name>` and listed by bare name in the notices: `@emnapi/core` 1.11.3, `@emnapi/runtime` 1.11.3, `@emnapi/wasi-threads` 1.2.3, `@napi-rs/wasm-runtime` 1.2.2, `@tybys/wasm-util` 0.10.3, `tslib` 2.8.1. Same package, one row each.
- **Licences seen (100)** — MIT 76, MPL-2.0 12, Apache-2.0 5, ISC 3, 0BSD 1, BlueOak-1.0.0 1, BSD-3-Clause 1, BSD-2-Clause 1. All but MPL-2.0 are on the compatible list in `audit.md` §2.
- **MPL-2.0 set** — `lightningcss` plus its 11 platform packages, all 1.33.0, the build-time CSS transformer the Tailwind Vite plugin pulls in.
- **`## Flagged For Review`** — `THIRD_PARTY_NOTICES.md` already carries one entry, `lightningcss / lightningcss-*` (MPL-2.0, licence text must travel with distributed files), which is the same item as the row below. Report and notices agree.
- **Runtime assets** — `public/ocr/` (tesseract worker, SIMD LSTM core, eng data), `public/fonts/` (`fraunces-latin.woff2`, `plus-jakarta-sans-latin.woff2`, `jetbrains-mono-latin.woff2`, `OFL.txt` beside them, three families named in the notices), sql.js WASM. `fonts.googleapis.com` / `fonts.gstatic.com` appear only in ledger prose recording their removal (IMP-394), never in a load path.
- **Project licence** — `LICENSE` is the full AGPL-3.0 text (661 lines); `package.json` `license` is `AGPL-3.0-or-later`; `README.md` names `AskKim/Pedigree` as the permanent home and states the network-use source offer.
- **`public/THIRD_PARTY_NOTICES.txt`** — absent, so there is no second copy to keep byte-identical: N/A.

## Unresolved

| Item | Why this step cannot close it | Owner action |
| --- | --- | --- |
| `lightningcss` / `lightningcss-*` 1.33.0 — MPL-2.0 (12 packages) | File-level copyleft pulled in by the Tailwind Vite plugin; whether the distributed CSS carries the obligation is a legal call, and this step may not widen its own compatible list to silence it | HUM-5: confirm the MPL-2.0 text travels with the distributed files, or drop the plugin |

## Files Changed

None. The notices, `LICENSE` and `README.md` needed no edit; this report is the only file this run wrote, and its re-parse confirmed no diff.

SEVERITY: crit=0 high=1 med=0 low=0 info=1
