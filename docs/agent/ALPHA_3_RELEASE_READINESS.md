SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness

## PART 1 — FOR HUMANS

Every release step has now run at least once; none is "never run" any more. The tag is still refused,
because 11 high findings are open. 5 of them are yours to decide or do, 3 are real code refactors nobody
has started, 1 is a false row now corrected, 1 is a failing test found today, and the last is the sweep
being three days old.

## PART 2 — FOR AI / DEVELOPERS

Read of `main` and a full pass over the release checklist on 2026-12-12. No version, tag, workflow or
setting changed; the precache ceiling on `main` is **4490 KiB** and was not touched.

### The gate, before and after this turn

```
before: WART_TOTAL crit=0 high=10 med=33 low=20 info=30  WARTS_NOT_RUN=3  WART_GATE: FAIL
after:  WART_TOTAL crit=0 high=11 med=28 low=20 info=38  WARTS_NOT_RUN=0  WART_GATE: FAIL
```

`WARTS_NOT_RUN` reaching 0 is the real gain: `release-check-p1`, `release-check-p2` and `release-plan`
all have reports and records now. The high count rose by one because `release-check-p2` ran the full
gate for the first time and found a failing test nobody had seen.

### The 11 open high findings

| # | Finding | Label | Who closes it |
| --- | --- | --- | --- |
| 1 | Search Console and Bing verification plus sitemap submission is unevidenced (crawl audit, `crawl-setup`) | OWNER | You |
| 2 | The same row, counted again by `crawl-guide` | OWNER | You |
| 3 | 13 files over 2,000 lines | open refactor | nobody yet |
| 4 | 90 top-level functions over 250 lines | open refactor | nobody yet |
| 5 | `useWorkspaceStore` body is 1,375 lines | open refactor | nobody yet |
| 6 | Installed-client upgrade unverified — no tagged build in this tree | OWNER | You |
| 7 | `lightningcss` family, 12 MPL-2.0 build-time packages | OWNER | You |
| 8 | `ci.yml` failing step never read; no completed `main` run seen since the fix | OWNER | You |
| 9 | A new user lands on All Species after setup, the journey expects the Dashboard | OWNER | You |
| 10 | **New:** `backupExportSurfaces.render.test.tsx` fails 2 of 17 — a native JSON/ZIP/SQLite export door renders while every export format module is off | FIX | a code fix, no decision |
| 11 | Sweep is 224 hours old against a 24-hour limit, with a full-tree scope delta | FIX | a fresh sweep on the release branch |

One row was closed as false, with the finding's own note as the evidence:
`agent-optimization-audit` was carried at `high=1, med=7` in the ledger while its own report has said
`high=0, med=2, info=5` since run 12. The record was corrected to the report, and a dated note says so in
that report. Nothing was deleted and no threshold moved.

### What this turn ran

- `release-check-p1`: PASS. Six version sites agree; `verify:versions` passes its 9 checks; release notes
  are 244 characters and describe Alpha 3; `preflight:lint` and `verify:contract` pass.
- `release-check-p2`: FLAG. Build exit 0, `dist/` 7.2 MB, `verify:chunks` PASS, `verify:hidden-omission`
  exit 0, precache 4490 KiB over 146 entries. `npm run verify` exits 1 on the two failing tests above.
  Sweep freshness BLOCKED.
- `release-plan`: FLAG. An ordered cut plan exists; sign-off is not given, and cannot be, while p2 is red.

### What is left, in order

1. Fix the export-door tests (finding 10). One file, no decision needed.
2. Run a fresh sweep on the release branch so p2 can certify (finding 11).
3. Your five decisions and actions (findings 1, 2, 6, 7, 8, 9 — 1 and 2 are the same row).
4. Then dispatch: Actions → **Release PWA & Android Bundle** on `main`, `release_version
   v0.1.0-alpha.3`, `publish_github_release` true, `mark_prerelease` true, `allow_warts` false. Check the
   summary, the archive and its SHA-256, the pre-release flag, the APK artifact, then Deploy Pages in
   `AskKim/Pedigree` and smoke the live site once in airplane mode.
