<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Per-Release Plan, Cut And Sign-Off | 2026-12-12T23:00:00Z | freebuff | 0.1.0-alpha.3@a28ca094

## Verdict
FLAG (flagged=1 unresolved=1) — a cut plan exists, but it cannot be signed off today: the full gate is
red and the sweep is stale.

## Inventory
- Cut target: `v0.1.0-alpha.3`, equal to `package.json` `version`; created by the release dispatch
  (`publish_github_release: true`), never typed by hand.
- Ordered cut: (1) fix the two failing `backupExportSurfaces.render.test.tsx` cases; (2) re-run the
  sweep on the release branch and `release-check-p2`; (3) Actions → Release PWA & Android Bundle on
  `main` with `release_version v0.1.0-alpha.3`, `publish_github_release true`, `mark_prerelease true`,
  `allow_warts false`; (4) read the run summary, the archive and its SHA-256, the pre-release flag and
  the APK artifact; (5) press Deploy Pages in `AskKim/Pedigree`; (6) smoke the live site, once in
  airplane mode.
- Evidence read: `release-check-p1` PASS, `release-check-p2` FLAG (full gate red, sweep stale),
  `release-recovery` rollback-ready yes, `ver-update` PASS, `click-through` 2 of 3 journeys.
- Irreversible parts handed to the owner: the dispatch press, the live-site deploy, the Android signing
  certificate and the Search Console/Bing verification.
- Sign-off: **not given** — this step records the plan, never signs it.

## Unresolved
| Item | Who |
| --- | --- |
| Two failing native-export door tests on a merged tip | A code fix, no decision needed |
| Sweep 224 hours old | A fresh sweep on the release branch |
| Final go/no-go | The owner (`release-final-go-no-go`) |

## Files Changed
- `prompts/preflight/uni/reports/release-plan.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=1
