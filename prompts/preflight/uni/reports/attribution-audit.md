# Attribution Audit — Run Record

**Last Updated:** December 2, 2026
**Step:** `attribution-audit` · **Runner:** freebuff · **Branch:** `main` · **Version:** `0.1.0-alpha.3` · **Commit:** `8eb7bf2`
**Logged run:** 2026-11-28T12:09:04Z — backfilled 2026-12-02, because that run predates this report requirement and wrote none.

## Verdict

FLAG (flagged=1, unresolved=1) — the notices tree now matches `package-lock.json`; one licence remains outside the compatible list and needs a person. This is not a pass and not a release sign-off.

SEVERITY: crit=0 high=1 med=0 low=0 info=0

## Inventory

- **Production packages:** 100 in `package-lock.json` (dev tree excluded); `THIRD_PARTY_NOTICES.md` listed 94 before this run and lists the same 100 after it.
- **Added (7):** `idb` 7.1.1 (ISC), `lucide-react` 1.83.0 (ISC), `workbox-core` 7.4.1 (MIT), `workbox-expiration` 7.4.1 (MIT), `workbox-precaching` 7.4.1 (MIT), `workbox-routing` 7.4.1 (MIT), `workbox-strategies` 7.4.1 (MIT).
- **Refreshed (1):** `lucide-react` 1.82.0 → 1.83.0, which was the only stale row.
- **Removed (0):** every row the notices carried still exists in the lockfile.
- **Licences seen:** MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, MPL-2.0 — all but MPL-2.0 on the compatible list.
- **Runtime assets:** sql.js WASM (MIT), the three Tesseract OCR files in `public/ocr/` (Apache-2.0), and three self-hosted latin faces in `public/fonts/` with `public/fonts/OFL.txt` beside them; no `fonts.googleapis.com` or `fonts.gstatic.com` reference in `src/`, `public/` or `index.html`.
- **Licence and disclosure:** full AGPL-3.0-or-later text in `LICENSE`; public source linked from `README.md`.

## Unresolved

| Item | Why this step cannot close it | Owner action |
| --- | --- | --- |
| `lightningcss` / `lightningcss-*` 1.33.0 — MPL-2.0 | File-level copyleft pulled in by the Tailwind Vite plugin; whether it is compatible is a legal call, and this step may not widen its own compatible list to silence it | HUM-5 legal sign-off: confirm the MPL-2.0 text travels with the distributed files, or drop the plugin |

## Files Changed

- `THIRD_PARTY_NOTICES.md`
- `prompts/preflight/uni/reports/attribution-audit.md`
- `prompts/preflight/uni/reports/_triage.md`

The logged 2026-11-28 entry records `touched_files: []` — that run wrote nothing, which is the gap the new `touched_files` rule closes. The list above is this backfill's; the next completed run records its own.
