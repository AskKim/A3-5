# Attribution & Licensing Audit — 2026-12-30 — freebuff — main @ be91a4c9d

## Verdict

FLAG (flagged=1 unresolved=1). Licence files and runtime assets agree; the third-party component table is stale against `package-lock.json`.

## Inventory

| Check | Result |
| --- | --- |
| `LICENSE` | GNU AGPL-3.0 text present (34,523 B); `package.json` license `AGPL-3.0-or-later` |
| Source disclosure | About/notices point at `https://github.com/AskKim/Pedigree`; `README.md` carries the AGPL-3.0-or-later statement |
| `THIRD_PARTY_NOTICES.md` | Present (4,968 B); 25 rows dated 2026-12-27; `public/THIRD_PARTY_NOTICES.txt` present (4,611 B) and mirrors the Markdown copy |
| `package-lock.json` production closure | 50 non-dev, non-link packages; 25 table rows match, 25 `@askkim/*` plugin packages are missing (the set wired by commit `34b82aba0` after the 2026-12-27 table date) |
| Missing rows | `@askkim/binder`, `cages`, `care-log`, `health-reference`, `pedigree-admin`, `pedigree-calendar`, `pedigree-charts`, `pedigree-crm`, `pedigree-economics`, `pedigree-elegs`, `pedigree-evans`, `pedigree-feed`, `pedigree-genetics`, `pedigree-growth`, `pedigree-host`, `pedigree-journal`, `pedigree-judge`, `pedigree-reports`, `pedigree-shows`, `pwa-diagnostics`, `pwa-import-export`, `qr-codes`, `wool`, `youth-4h-books`, `youth-ffa-books` |
| Licence compatibility | All 50 production packages are AGPL-3.0-or-later, MIT, Apache-2.0, ISC or BSD-2-Clause; none outside the compatible list |
| Runtime assets | 3 self-hosted fonts + `public/fonts/OFL.txt`; vendored OCR assets and `@askkim/offline-pwa-engine` row present; no font CDN reference found |
| `verify:modules` / `verify:versions` | exit 0 / exit 0 (quoted from `engine-hygiene`) |

Rows added: 0; refreshed: 0; removed: 0 (read-only sweep; no notices edited).

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| 25 production `@askkim/*` packages absent from `THIRD_PARTY_NOTICES.md` and the shipped plain-text copy | Notices were last generated 2026-12-27; this freshness sweep must not change shipped copy | Regenerate `THIRD_PARTY_NOTICES.md` and `public/THIRD_PARTY_NOTICES.txt` from `package-lock.json` in a dedicated landing (and add the row to `## Flagged For Review` until then) |

## Files Changed

`prompts/preflight/uni/reports/attribution-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0
