<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Check, half 2 | 2026-12-12T22:50:00Z | freebuff | 0.1.0-alpha.3@a28ca094

## Verdict
FLAG (flagged=2 unresolved=2) — the build is sound, but the full gate is red on a product bug and the
sweep is too old to certify.

## Inventory
- Sweep freshness: **BLOCKED**. `preflight-state.mjs --require-sweep` answers `ok: false`,
  `elapsed_hours: 224.2` against `stale_hours: 24`, and `phase_a_scope_delta` lists the tree that moved
  since 2026-12-03. The run scope also names `freebuff/c6d4b256055330dd8245c665` while this tree is the
  merged tip. A fresh full sweep is the only honest way to clear it, and it is not this half's work.
- Full gate: `npm run verify` exits **1**. `verify:gates` half PASSES; the red is in the coverage run's
  suite: `src/components/__tests__/backupExportSurfaces.render.test.tsx` fails 2 of 17 tests —
  `removes the whole exporters workspace once no export format module is active` and
  `keeps every native JSON, ZIP and SQLite door with all format modules off`, both
  `AssertionError: expected <button type="button" …> to be null`. Reproduced on its own, twice, so it is
  a product finding and not a slow machine.
- Gates outside `verify`: `verify:chunks` PASS (no new circular chunk import, every budget held);
  `verify:hidden-omission` exit 0 with its standing warning that `youth-ffa-books` is hidden with no
  route and still ships; `verify:reflow-browser` NOT RUN in this half.
- Version unification: `PASS — 9 checks: 0.1.0-alpha.3 (alpha), schema 6 (min direct 4), Android
  versionCode 2, changelogs/2.txt 223-char release notes`.
- Build and chunk graph: `npm run build` exit 0, `dist/` 7.2 MB, `verify:chunks` PASS.
- Pages subpath build: NOT RUN in this half.
- Bundle sanity: precache **4490 KiB** over 146 entries, matching `scripts/chunk-budget.json` exactly; no
  jump on this tree.
- Tag mechanics: the tag would be `v0.1.0-alpha.3` (equals `package.json`), created by the dispatch's
  `publish_github_release`, never typed by hand; `versionCode` 2 is the same as the last shipped APK, so
  an Android release would need 3.
- Post-merge smoke: not this half's rows; they live in `src/domain/humanAttentionRegister.ts`.

## Unresolved
| Finding | Owner action |
| --- | --- |
| `backupExportSurfaces.render.test.tsx` fails 2 tests on a merged tip: a native export door renders while every export format module is off | A code fix — gated door must hide with its module. Not a decision. |
| Sweep 224 hours old with a full-tree scope delta, so P2 cannot certify freshness | Re-run the sweep on the release branch, then re-run this half |

## Files Changed
- `prompts/preflight/uni/reports/release-check-p2.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=1
